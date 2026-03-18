import { Pool } from 'pg';

const hasPgConfig = Boolean(
  process.env.POSTGRES_HOST &&
  process.env.POSTGRES_PORT &&
  process.env.POSTGRES_DB &&
  process.env.POSTGRES_USER &&
  process.env.POSTGRES_PASSWORD
);

let pool = null;

if (hasPgConfig) {
  pool = new Pool({
    host: process.env.POSTGRES_HOST,
    port: Number(process.env.POSTGRES_PORT),
    database: process.env.POSTGRES_DB,
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    ssl: (process.env.POSTGRES_SSL || 'false').toLowerCase() === 'true'
      ? { rejectUnauthorized: false }
      : false,
    max: Number(process.env.POSTGRES_POOL_MAX || 10),
    idleTimeoutMillis: Number(process.env.POSTGRES_IDLE_TIMEOUT_MS || 30000)
  });
}

export function isPostgresConfigured() {
  return hasPgConfig;
}

export async function getPostgresHealth() {
  if (!pool) {
    return {
      configured: false,
      ok: false,
      error: 'PostgreSQL non configuré dans les variables d\'environnement'
    };
  }

  try {
    const result = await pool.query('SELECT NOW() AS now, current_database() AS db, current_user AS usr');
    return {
      configured: true,
      ok: true,
      now: result.rows[0]?.now,
      database: result.rows[0]?.db,
      user: result.rows[0]?.usr
    };
  } catch (error) {
    return {
      configured: true,
      ok: false,
      error: error.message
    };
  }
}

export { pool as pgPool };
