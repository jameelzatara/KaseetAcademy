import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

/**
 * Main pool: checkout, student sign-in, admin dashboard and everything else.
 * Timeouts so a stuck database fails requests instead of hanging them forever:
 * - connectionTimeoutMillis: give up waiting for a free/new connection after 10 s.
 * - statement_timeout: the database itself cancels any statement after 60 s.
 * - query_timeout: client-side safety net just above it (drops the connection).
 */
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  connectionTimeoutMillis: 10_000,
  statement_timeout: 60_000,
  query_timeout: 65_000,
});
export const db = drizzle(pool, { schema });

/**
 * Small separate pool for anonymous course look-ups (GET /api/courses/:slug and
 * the /courses/<slug> page check). Anyone on the internet can trigger these, so
 * they never borrow the main pool's connections: at most 3 connections, and
 * every step is short. When a request gives up, nothing keeps running —
 * a queued request is dropped before it starts, and a running statement is
 * cancelled by the database (statement_timeout).
 */
export const publicReadPool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 3,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 1_500,
  statement_timeout: 1_500,
  query_timeout: 2_000,
});
// An idle connection dropped by the server (restart, network blip) is removed
// from the pool by pg; without a listener Node would crash the whole process.
for (const p of [pool, publicReadPool]) {
  p.on("error", (err) => console.error("[db] idle connection error:", err.message));
}

export * from "./schema";
