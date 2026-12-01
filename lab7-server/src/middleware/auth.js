// Authentication & Authorization Middleware
import pool from '../config/db.js';
import { readToken } from '../config/credentials.js';

export async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: { message: 'Доступ запрещен. Отсутствует токен авторизации (Bearer Token).' }
    });
  }

  const token = authHeader.slice(7);
  const userId = readToken(token);

  if (!userId) {
    return res.status(401).json({
      success: false,
      error: { message: 'Недействительный токен сессии' }
    });
  }

  try {
    const { rows } = await pool.query(
      `SELECT id, username, email, role, balance, rating, reviews_count
       FROM users WHERE id = $1`,
      [userId]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        error: { message: 'Пользователь не найден — токен устарел' }
      });
    }

    req.user = rows[0];
    next();
  } catch (err) {
    console.error('[auth middleware] DB error:', err.message);
    res.status(500).json({ success: false, error: { message: 'Ошибка аутентификации' } });
  }
}

// Проверка роли
export function authorizeRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: { message: 'Недостаточно прав для совершения этой операции' }
      });
    }
    next();
  };
}
