import session, { type SessionData } from "express-session";
import { pool } from "@workspace/db";

const DEFAULT_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function sessionExpiry(data: SessionData): Date {
  const expires = data.cookie?.expires;
  if (expires) {
    const parsed = new Date(expires);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date(Date.now() + (data.cookie?.maxAge ?? DEFAULT_TTL_MS));
}

/**
 * PostgreSQL-backed session storage for Replit Autoscale.
 *
 * Autoscale requests may reach different server instances. Keeping sessions in
 * Express' in-memory store makes a successful login appear unauthorized on the
 * next request. This store gives every instance the same session state.
 */
export class PostgresSessionStore extends session.Store {
  private readonly ready: Promise<void>;

  constructor() {
    super();
    this.ready = pool.query(`
      CREATE TABLE IF NOT EXISTS app_sessions (
        sid TEXT PRIMARY KEY,
        sess JSONB NOT NULL,
        expire TIMESTAMPTZ NOT NULL
      );
      CREATE INDEX IF NOT EXISTS app_sessions_expire_idx
        ON app_sessions (expire);
    `).then(() => undefined);
  }

  get(sid: string, callback: (err: unknown, session?: SessionData | null) => void): void {
    this.ready
      .then(() => pool.query<{ sess: SessionData }>(
        `SELECT sess
         FROM app_sessions
         WHERE sid = $1 AND expire > NOW()`,
        [sid],
      ))
      .then((result) => callback(null, result.rows[0]?.sess ?? null))
      .catch((error) => callback(error));
  }

  set(sid: string, data: SessionData, callback?: (err?: unknown) => void): void {
    this.ready
      .then(() => pool.query(
        `INSERT INTO app_sessions (sid, sess, expire)
         VALUES ($1, $2::jsonb, $3)
         ON CONFLICT (sid) DO UPDATE
         SET sess = EXCLUDED.sess, expire = EXCLUDED.expire`,
        [sid, JSON.stringify(data), sessionExpiry(data)],
      ))
      .then(() => callback?.())
      .catch((error) => callback?.(error));
  }

  touch(sid: string, data: SessionData, callback?: (err?: unknown) => void): void {
    this.ready
      .then(() => pool.query(
        `UPDATE app_sessions SET expire = $2 WHERE sid = $1`,
        [sid, sessionExpiry(data)],
      ))
      .then(() => callback?.())
      .catch((error) => callback?.(error));
  }

  destroy(sid: string, callback?: (err?: unknown) => void): void {
    this.ready
      .then(() => pool.query(`DELETE FROM app_sessions WHERE sid = $1`, [sid]))
      .then(() => callback?.())
      .catch((error) => callback?.(error));
  }
}