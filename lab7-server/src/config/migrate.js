import { readFile } from 'node:fs/promises';
import pool from './db.js';

const schema = new URL('../../../lab8-database/schema.sql', import.meta.url);
const catalog = new URL('../../../lab8-database/catalog.sql', import.meta.url);
const seed = new URL('../../../lab8-database/seed.sql', import.meta.url);

export async function migrate() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(3791308)');
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    const applied = await client.query('SELECT version FROM schema_migrations WHERE version = 1');
    if (!applied.rowCount) {
      await client.query(await readFile(schema, 'utf8'));
      await client.query(await readFile(catalog, 'utf8'));
      if (process.env.PUBLIC_DEPLOYMENT !== '1') await client.query(await readFile(seed, 'utf8'));
      await client.query('INSERT INTO schema_migrations (version) VALUES (1)');
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
