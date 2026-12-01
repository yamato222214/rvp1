import pool from '../config/db.js';
import { isValidOfferPrice } from '../config/validation.js';

// GET /api/offers - Список лотов с фильтрами, поиском и сортировкой
export async function getOffers(req, res) {
  const { game, category, search, sort = 'default', limit = 20, page = 1 } = req.query;

  const numLimit = Number(limit);
  const numPage = Number(page);
  const offset   = (numPage - 1) * numLimit;

  if (![game, category, search, sort].every(value => value === undefined || typeof value === 'string') ||
      !Number.isInteger(numLimit) || numLimit < 1 || numLimit > 100 ||
      !Number.isSafeInteger(numPage) || numPage < 1 || !Number.isSafeInteger(offset)) {
    return res.status(400).json({ success: false, error: { message: 'Некорректные фильтры или параметры страницы.' } });
  }

  // Строим WHERE динамически — все условия в одном месте
  const conditions = [`o.status = 'active'`];
  const params = [];
  let idx = 1;

  if (game && game !== 'all') {
    conditions.push(`g.slug = $${idx++}`);
    params.push(game.toLowerCase());
  }

  if (category && category !== 'all') {
    conditions.push(`c.slug = $${idx++}`);
    params.push(category.toLowerCase());
  }

  if (search) {
    const q = search.trim();
    conditions.push(`(
      o.title       ILIKE $${idx}   OR
      o.description ILIKE $${idx}   OR
      u.username    ILIKE $${idx}   OR
      g.title       ILIKE $${idx}
    )`);
    params.push(`%${q}%`);
    idx++;
  }

  const where = conditions.join(' AND ');

  const orderMap = {
    'price-asc':  'o.price_rub ASC',
    'price-desc': 'o.price_rub DESC',
    'rating':     'u.rating DESC',
    'default':    'o.created_at DESC'
  };
  const orderBy = Object.hasOwn(orderMap, sort) ? orderMap[sort] : orderMap.default;

  const baseSelect = `
    FROM offers o
    JOIN games g      ON o.game_id = g.id
    JOIN categories c ON o.category_id = c.id
    JOIN users u      ON o.seller_id = u.id
    WHERE ${where}
  `;

  try {
    // Всего совпадений (для пагинации)
    const countRes = await pool.query(`SELECT COUNT(*) AS total ${baseSelect}`, params);
    const total = parseInt(countRes.rows[0].total, 10);

    // Страница данных
    const dataParams = [...params, numLimit, offset];
    const { rows } = await pool.query(`
      SELECT
        o.id,
        o.title,
        o.description,
        o.price_rub       AS "priceRub",
        o.status,
        o.created_at      AS "createdAt",
        g.slug            AS game,
        g.title           AS "gameTitle",
        c.slug            AS category,
        c.name            AS "categoryName",
        u.id              AS "sellerId",
        u.username        AS seller,
        u.rating          AS "sellerRating",
        u.reviews_count   AS "reviewsCount"
      ${baseSelect}
      ORDER BY ${orderBy}, o.id DESC
      LIMIT $${idx} OFFSET $${idx + 1}
    `, dataParams);

    res.json({
      success: true,
      total,
      page: numPage,
      pages: Math.ceil(total / numLimit) || 1,
      data: rows.map(r => ({
        ...r,
        priceRub: parseFloat(r.priceRub),
        sellerRating: parseFloat(r.sellerRating)
      }))
    });
  } catch (err) {
    console.error('[offers] getOffers error:', err.message);
    res.status(500).json({ success: false, error: { message: 'Ошибка базы данных при получении лотов' } });
  }
}

// GET /api/offers/:id - Один лот
export async function getOfferById(req, res) {
  const id = parseInt(req.params.id, 10);

  try {
    const { rows } = await pool.query(`
      SELECT
        o.id,
        o.title,
        o.description,
        o.price_rub       AS "priceRub",
        o.status,
        o.created_at      AS "createdAt",
        g.slug            AS game,
        g.title           AS "gameTitle",
        c.slug            AS category,
        c.name            AS "categoryName",
        u.id              AS "sellerId",
        u.username        AS seller,
        u.rating          AS "sellerRating",
        u.reviews_count   AS "reviewsCount"
      FROM offers o
      JOIN games g      ON o.game_id = g.id
      JOIN categories c ON o.category_id = c.id
      JOIN users u      ON o.seller_id = u.id
      WHERE o.id = $1
    `, [id]);

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: `Лот с ID ${id} не найден` }
      });
    }

    const offer = rows[0];
    res.json({
      success: true,
      data: { ...offer, priceRub: parseFloat(offer.priceRub) }
    });
  } catch (err) {
    console.error('[offers] getOfferById error:', err.message);
    res.status(500).json({ success: false, error: { message: 'Ошибка базы данных' } });
  }
}

// POST /api/offers - Создать лот (требуется авторизация)
export async function createOffer(req, res) {
  const { game, category, title, description, priceRub } = req.body;

  if (typeof game !== 'string' || typeof category !== 'string' ||
      typeof title !== 'string' || !title.trim() || title.trim().length > 150 ||
      (description != null && typeof description !== 'string')) {
    return res.status(400).json({
      success: false,
      error: { message: 'Все обязательные поля (game, category, title, priceRub) должны быть заполнены' }
    });
  }

  if (!isValidOfferPrice(priceRub)) {
    return res.status(400).json({
      success: false,
      error: { message: 'Укажите цену от 0,01 до 500 000 ₽ с точностью до копейки' }
    });
  }

  try {
    // Получаем id игры и категории по slug
    const gameRow = await pool.query(`SELECT id FROM games WHERE slug = $1`, [game.toLowerCase()]);
    const catRow  = await pool.query(`SELECT id FROM categories WHERE slug = $1`, [category.toLowerCase()]);

    if (gameRow.rows.length === 0) {
      return res.status(400).json({ success: false, error: { message: `Игра '${game}' не найдена` } });
    }
    if (catRow.rows.length === 0) {
      return res.status(400).json({ success: false, error: { message: `Категория '${category}' не найдена` } });
    }

    const gameId     = gameRow.rows[0].id;
    const categoryId = catRow.rows[0].id;
    const sellerId = req.user.id;

    const { rows } = await pool.query(`
      INSERT INTO offers (seller_id, game_id, category_id, title, description, price_rub, status)
      VALUES ($1, $2, $3, $4, $5, $6, 'active')
      RETURNING
        id,
        title,
        description,
        price_rub AS "priceRub",
        status,
        created_at AS "createdAt"
    `, [sellerId, gameId, categoryId, title.trim(), (description || '').trim(), Number(priceRub)]);

    // Возвращаем полный объект, совместимый с форматом фронтенда
    const newOffer = {
      ...rows[0],
      priceRub: parseFloat(rows[0].priceRub),
      game,
      gameTitle: req.user?.gameTitle || game,
      category,
      sellerId,
      seller: req.user?.username || 'Unknown',
      sellerRating: Number(req.user.rating),
      reviewsCount: req.user.reviews_count
    };

    res.status(201).json({
      success: true,
      message: 'Лот успешно опубликован на бирже',
      data: newOffer
    });
  } catch (err) {
    console.error('[offers] createOffer error:', err.message);
    res.status(500).json({ success: false, error: { message: 'Ошибка при создании лота' } });
  }
}

// DELETE /api/offers/:id - Снять лот с продажи
export async function deleteOffer(req, res) {
  const id = parseInt(req.params.id, 10);

  try {
    const { rows } = await pool.query(
      `UPDATE offers SET status = 'archived', updated_at = NOW()
       WHERE id = $1 AND status = 'active' AND (seller_id = $2 OR $3 = 'admin')
       RETURNING id, title, status`,
      [id, req.user.id, req.user.role]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: `Лот с ID ${id} не найден` }
      });
    }

    res.json({
      success: true,
      message: `Лот #${id} успешно снят с продажи`,
      data: rows[0]
    });
  } catch (err) {
    console.error('[offers] deleteOffer error:', err.message);
    res.status(500).json({ success: false, error: { message: 'Ошибка при удалении лота' } });
  }
}
