import pg from 'pg';
import 'dotenv/config';

const { DATABASE_URL, DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD } = process.env;
if (process.env.PUBLIC_DEPLOYMENT === '1' && (DB_PASSWORD || '').length < 32) {
  throw new Error('Public deployment requires a database password of at least 32 characters');
}
const options = DATABASE_URL
  ? { connectionString: DATABASE_URL }
  : {
      host: DB_HOST || '127.0.0.1',
      port: Number(DB_PORT || 5432),
      database: DB_NAME || 'gamedeal',
      user: DB_USER || 'gamedeal',
      password: DB_PASSWORD || 'gamedeal_local'
    };

const pool = new pg.Pool({ ...options, connectionTimeoutMillis: 5000 });
pool.on('error', (err) => console.error('[DB]', err.message));

export default pool;
