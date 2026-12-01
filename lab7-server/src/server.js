import 'dotenv/config';
import express from 'express';
import pool from './config/db.js';
import { migrate } from './config/migrate.js';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';

import { requestLogger } from './middleware/logger.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

import offersRoutes from './routes/offers.routes.js';
import gamesRoutes from './routes/games.routes.js';
import authRoutes from './routes/auth.routes.js';
import dealsRoutes from './routes/deals.routes.js';

const app = express();
const PORT = process.env.PORT || 5000;
const publicDeployment = process.env.PUBLIC_DEPLOYMENT === '1';

app.disable('x-powered-by');
if (publicDeployment) {
  // Публичный трафик проходит через Caddy и Nginx. API не публикует порт.
  app.set('trust proxy', 2);
} else {
  app.use(cors());
}
app.use(express.json({ limit: '32kb' }));
app.use(express.urlencoded({ extended: true, limit: '32kb' }));
app.use(requestLogger);

function limitRequests(limit) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    validate: { xForwardedForHeader: publicDeployment },
    message: { success: false, error: { message: 'Слишком много запросов. Попробуйте позже.' } }
  });
}
app.use(['/api/auth', '/api/deals', '/api/db/deals'], (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
app.post('/api/auth/login', limitRequests(12));
app.post('/api/auth/register', limitRequests(8));

// хелсчек
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
  } catch {
    return res.status(503).json({ status: 'unavailable', database: 'PostgreSQL' });
  }
  res.json({
    status: 'online',
    database: 'PostgreSQL',
    service: 'GameDeal REST API Server',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

// импорты
app.use('/api/offers', offersRoutes);
app.use('/api/db/offers', offersRoutes);
app.use('/api/games', gamesRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/deals', dealsRoutes);
app.use('/api/db/deals', dealsRoutes);

// если что-то сломалось
app.use(notFoundHandler);
app.use(errorHandler);

// поехали
await migrate();
const server = app.listen(PORT, () => {
  console.log(`=================================================`);
  console.log(`  GameDeal REST API Server успешно запущен!`);
  console.log(`  Порт: http://localhost:${PORT}`);
  console.log(`  Эндпоинт лотов: http://localhost:${PORT}/api/offers`);
  console.log(`  Эндпоинт игр: http://localhost:${PORT}/api/games`);
  console.log(`=================================================`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => server.close(() => pool.end()));
}
