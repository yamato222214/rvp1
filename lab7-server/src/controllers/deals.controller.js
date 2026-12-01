import pool from '../config/db.js';
import { calculateEscrowFee } from '../config/escrow.js';

// GET /api/deals - Список сделок авторизованного пользователя
export async function getDeals(req, res) {
  const userId = req.user.id;

  try {
    const { rows } = await pool.query(`
      SELECT
        d.id,
        d.amount,
        d.status,
        d.delivery_contact  AS "deliveryContact",
        d.created_at        AS "createdAt",
        d.escrow_released_at AS "completedAt",
        o.title             AS "offerTitle",
        g.slug              AS game,
        buyer.username      AS buyer,
        seller.username     AS seller,
        d.offer_id          AS "offerId",
        d.buyer_id          AS "buyerId",
        d.seller_id         AS "sellerId"
      FROM deals d
      JOIN offers o   ON d.offer_id = o.id
      JOIN games g    ON o.game_id = g.id
      JOIN users buyer  ON d.buyer_id = buyer.id
      JOIN users seller ON d.seller_id = seller.id
      WHERE d.buyer_id = $1 OR d.seller_id = $1
      ORDER BY d.created_at DESC
    `, [userId]);

    res.json({
      success: true,
      total: rows.length,
      data: rows.map(r => ({ ...r, amount: parseFloat(r.amount) }))
    });
  } catch (err) {
    console.error('[deals] getDeals error:', err.message);
    res.status(500).json({ success: false, error: { message: 'Ошибка базы данных при получении сделок' } });
  }
}

// POST /api/deals - Создать сделку через гаранта (эскроу)
export async function createDeal(req, res, next) {
  const { offerId, deliveryContact } = req.body;
  const buyerId = req.user.id;
  const id = Number(offerId);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647 ||
      typeof deliveryContact !== 'string' || !deliveryContact.trim() || deliveryContact.trim().length > 255) {
    return res.status(400).json({
      success: false, error: { message: 'Укажите корректный лот и контакт для передачи (до 255 символов).' }
    });
  }

  let client;
  try {
    client = await pool.connect();
  } catch (error) {
    return next(error);
  }
  try {
    await client.query('BEGIN');

    // 1. Лот существует и активен
    const offerRes = await client.query(
      `SELECT o.*, g.slug AS game_slug, u.username AS seller_username
       FROM offers o
       JOIN games g ON o.game_id = g.id
       JOIN users u ON o.seller_id = u.id
       WHERE o.id = $1 FOR UPDATE OF o`,
      [id]
    );

    if (offerRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        error: { message: `Лот с ID ${offerId} не найден` }
      });
    }

    const offer = offerRes.rows[0];

    if (offer.status !== 'active' || offer.seller_id === buyerId) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        error: { message: 'Лот недоступен для покупки или принадлежит вам' }
      });
    }

    // 2. Проверяем баланс покупателя (тоже с блокировкой строки)
    const buyerRes = await client.query(
      `SELECT id, username, balance FROM users WHERE id = $1 FOR UPDATE`,
      [buyerId]
    );
    const buyer = buyerRes.rows[0];

    if (parseFloat(buyer.balance) < parseFloat(offer.price_rub)) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        error: {
          message: `Недостаточно средств на балансе. Требуется: ${offer.price_rub} ₽, на балансе: ${buyer.balance} ₽`
        }
      });
    }

    // 3. Списываем средства у покупателя
    const updatedBuyer = await client.query(
      `UPDATE users SET balance = balance - $1 WHERE id = $2 RETURNING balance`,
      [offer.price_rub, buyerId]
    );

    // 4. Переводим лот в reserved
    await client.query(
      `UPDATE offers SET status = 'reserved', updated_at = NOW() WHERE id = $1`,
      [offer.id]
    );

    // 5. Создаём сделку
    const dealRes = await client.query(`
      INSERT INTO deals (offer_id, buyer_id, seller_id, amount, status, delivery_contact)
      VALUES ($1, $2, $3, $4, 'escrow_locked', $5)
      RETURNING id, offer_id AS "offerId", amount, status, created_at AS "createdAt"
    `, [offer.id, buyerId, offer.seller_id, offer.price_rub, deliveryContact.trim()]);

    await client.query('COMMIT');

    const deal = dealRes.rows[0];
    const remainingBalance = Number(updatedBuyer.rows[0].balance);

    res.status(201).json({
      success: true,
      message: 'Средства успешно депонированы на счете Гаранта. Сделка доступна в личном кабинете.',
      deal: {
        ...deal,
        offerTitle: offer.title,
        game: offer.game_slug,
        buyer: buyer.username,
        seller: offer.seller_username,
        sellerId: offer.seller_id,
        amount: parseFloat(deal.amount)
      },
      remainingBalance
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[deals] createDeal error:', err.message);
    res.status(500).json({ success: false, error: { message: 'Ошибка при создании сделки' } });
  } finally {
    client.release();
  }
}

// PATCH /api/deals/:id/confirm - Подтвердить получение и завершить сделку
export async function confirmDeal(req, res, next) {
  const dealId = Number(req.params.id);
  if (!Number.isInteger(dealId) || dealId < 1 || dealId > 2147483647) {
    return res.status(400).json({ success: false, error: { message: 'Некорректный ID сделки.' } });
  }

  let client;
  try {
    client = await pool.connect();
  } catch (error) {
    return next(error);
  }
  try {
    await client.query('BEGIN');

    const dealRes = await client.query(
      `SELECT * FROM deals WHERE id = $1 AND buyer_id = $2 FOR UPDATE`,
      [dealId, req.user.id]
    );

    if (dealRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        error: { message: `Сделка #${dealId} не найдена` }
      });
    }

    const deal = dealRes.rows[0];

    if (deal.status !== 'escrow_locked') {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        error: { message: `Сделка уже в статусе: ${deal.status}` }
      });
    }

    const { commission, sellerPayout } = calculateEscrowFee(Number(deal.amount));

    // Зачисляем продавцу сумму за вычетом комиссии.
    await client.query(
      `UPDATE users SET balance = balance + $1 WHERE id = $2`,
      [sellerPayout, deal.seller_id]
    );

    // Завершаем сделку
    const updatedDeal = await client.query(`
      UPDATE deals
      SET status = 'completed', escrow_released_at = NOW()
      WHERE id = $1
      RETURNING id, status, escrow_released_at AS "completedAt", amount
    `, [dealId]);

    // Лот отмечаем как проданный
    await client.query(
      `UPDATE offers SET status = 'sold', updated_at = NOW() WHERE id = $1`,
      [deal.offer_id]
    );

    await client.query('COMMIT');

    res.json({
      success: true,
      message: 'Сделка успешно завершена! Средства переведены продавцу.',
      deal: { ...updatedDeal.rows[0], amount: Number(deal.amount), commission, sellerPayout }
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[deals] confirmDeal error:', err.message);
    res.status(500).json({ success: false, error: { message: 'Ошибка при подтверждении сделки' } });
  } finally {
    client.release();
  }
}
