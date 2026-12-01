import pool from '../config/db.js';

// GET /api/games - Каталог дисциплин со счётчиком активных лотов
export async function getGames(req, res) {
  try {
    const { rows } = await pool.query(`
      SELECT
        g.id,
        g.slug,
        g.title,
        g.genre,
        g.icon_url   AS image,
        COUNT(o.id)  AS "activeLots"
      FROM games g
      LEFT JOIN offers o
        ON o.game_id = g.id AND o.status = 'active'
      WHERE g.is_active = TRUE
      GROUP BY g.id
      ORDER BY g.id
    `);

    res.json({
      success: true,
      total: rows.length,
      data: rows.map(r => ({
        ...r,
        activeLots: parseInt(r.activeLots, 10),
        currentLotsCount: parseInt(r.activeLots, 10)
      }))
    });
  } catch (err) {
    console.error('[games] getGames error:', err.message);
    res.status(500).json({ success: false, error: { message: 'Ошибка базы данных при получении каталога игр' } });
  }
}

// GET /api/games/:slug - Карточка игры + её предложения
export async function getGameBySlug(req, res) {
  const { slug } = req.params;

  try {
    const { rows: gameRows } = await pool.query(
      `SELECT id, slug, title, genre, icon_url AS image FROM games WHERE slug = $1`,
      [slug.toLowerCase()]
    );

    if (gameRows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: `Игра ${slug} не найдена в каталоге` }
      });
    }

    const game = gameRows[0];

    const { rows: offers } = await pool.query(`
      SELECT
        o.id,
        o.title,
        o.description,
        o.price_rub        AS "priceRub",
        o.status,
        g.slug             AS game,
        g.title            AS "gameTitle",
        c.slug             AS category,
        c.name             AS "categoryName",
        u.username         AS seller,
        u.id               AS "sellerId",
        u.rating           AS "sellerRating",
        u.reviews_count    AS "reviewsCount",
        o.created_at       AS "createdAt"
      FROM offers o
      JOIN users u ON o.seller_id = u.id
      JOIN categories c ON o.category_id = c.id
      JOIN games g ON o.game_id = g.id
      WHERE g.slug = $1
      ORDER BY o.created_at DESC
    `, [slug.toLowerCase()]);

    res.json({
      success: true,
      data: {
        ...game,
        offers: offers.map(o => ({ ...o, priceRub: parseFloat(o.priceRub) }))
      }
    });
  } catch (err) {
    console.error('[games] getGameBySlug error:', err.message);
    res.status(500).json({ success: false, error: { message: 'Ошибка базы данных' } });
  }
}
