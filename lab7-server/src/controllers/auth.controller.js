import pool from '../config/db.js';
import { isValidUsername, isValidEmail } from '../config/validation.js';
import { hashPassword, issueToken, verifyPassword } from '../config/credentials.js';

function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    balance: Number(user.balance),
    rating: Number(user.rating),
    reviewsCount: user.reviews_count
  };
}

function getCredentials(body) {
  return {
    email: typeof body.email === 'string' ? body.email.trim().toLowerCase() : '',
    password: typeof body.password === 'string' ? body.password : ''
  };
}

export async function register(req, res, next) {
  const { email, password } = getCredentials(req.body);
  const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';
  const { role = 'buyer' } = req.body;

  if (!['buyer', 'seller'].includes(role)) {
    return res.status(400).json({ success: false, error: { message: 'Выберите покупателя или продавца.' } });
  }

  if (!isValidUsername(username) || req.body.acceptRules !== 'on' ||
      !isValidEmail(email) || password.length < 8 || password.length > 128) {
    return res.status(400).json({
      success: false,
      error: { message: 'Укажите имя (3–16 латинских букв, цифр или знаков подчёркивания), email, пароль (8–128 символов) и примите правила.' }
    });
  }

  try {
    const { rows: [user] } = await pool.query(`
      INSERT INTO users (username, email, password_hash, role, balance)
      VALUES ($1, $2, $3, $4, 5000.00)
      RETURNING id, username, email, role, balance, rating, reviews_count
    `, [username, email, await hashPassword(password), role]);
    res.status(201).json({ success: true, token: issueToken(user.id), user: publicUser(user) });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        success: false, error: { message: 'Такой email или логин уже зарегистрирован.' }
      });
    }
    next(error);
  }
}

export async function login(req, res, next) {
  const { email, password } = getCredentials(req.body);
  if (!email || !password || email.length > 120 || password.length > 128) {
    return res.status(400).json({ success: false, error: { message: 'Укажите email и пароль.' } });
  }

  try {
    const { rows: [user] } = await pool.query('SELECT * FROM users WHERE LOWER(email) = $1', [email]);
    if (!user || !await verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ success: false, error: { message: 'Неверный email или пароль.' } });
    }
    res.json({ success: true, token: issueToken(user.id), user: publicUser(user) });
  } catch (error) {
    next(error);
  }
}

export function getMe(req, res) {
  res.json({ success: true, user: publicUser(req.user) });
}
