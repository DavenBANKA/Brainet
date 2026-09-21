import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

let pool = null;

/** Pool Postgres (DATABASE_URL) — contourne PostgREST pour INSERT avec NULL explicite. */
export function getPgPool() {
  if (!process.env.DATABASE_URL) return null;
  if (!pool) {
    const conn = process.env.DATABASE_URL;
    const needsSsl = /supabase\.co|neon\.tech|sslmode=require|amazonaws\.com/i.test(conn);
    pool = new pg.Pool({
      connectionString: conn,
      max: 6,
      idleTimeoutMillis: 30_000,
      ...(needsSsl ? { ssl: { rejectUnauthorized: false } } : {})
    });
  }
  return pool;
}
