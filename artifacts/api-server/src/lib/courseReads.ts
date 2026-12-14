/**
 * Anonymous course look-ups by slug, shared by GET /api/courses/:slug and the
 * /courses/<slug> page check. Anyone can send any slug, so these reads:
 * - run on their own small pool (publicReadPool, 3 connections), never the
 *   main pool used by checkout, student sign-in and the admin dashboard;
 * - share one database query between identical requests already in flight;
 * - refuse at once (CourseReadBusy) when too many are already waiting,
 *   instead of queueing without limit.
 */
import { publicReadPool } from "@workspace/db";

/** Thrown when the course look-up cannot be done right now (answer 503). */
export class CourseReadBusy extends Error {
  constructor(message = "course look-up unavailable") {
    super(message);
    this.name = "CourseReadBusy";
  }
}

/** Requests already waiting for one of the 3 connections; more are refused. */
export const MAX_WAITING = 20;

/** Runs `load` once per key at a time; callers asking meanwhile share its result. */
export function singleFlight<T>(load: (key: string) => Promise<T>): (key: string) => Promise<T> {
  const inFlight = new Map<string, Promise<T>>();
  return (key) => {
    const running = inFlight.get(key);
    if (running) return running;
    const p = load(key).finally(() => inFlight.delete(key));
    inFlight.set(key, p);
    return p;
  };
}

type Queryable = Pick<typeof publicReadPool, "query" | "waitingCount">;

async function read<R extends object>(pool: Queryable, text: string, slug: string): Promise<R[]> {
  if (pool.waitingCount >= MAX_WAITING) throw new CourseReadBusy("too many course look-ups waiting");
  try {
    const { rows } = await pool.query<R>(text, [slug]);
    return rows;
  } catch (err) {
    // A real SQL error (bad column, syntax…) stays a 500 so it gets noticed.
    const code = (err as { code?: unknown }).code;
    if (typeof code === "string" && /^[0-9A-Z]{5}$/.test(code) && !UNAVAILABLE_SQLSTATES.has(code)) throw err;
    // Connection wait, statement or read timed out, or the database is unreachable.
    throw new CourseReadBusy(err instanceof Error ? err.message : String(err));
  }
}

/** Server answers that mean "cannot serve now", not "the query is wrong". */
const UNAVAILABLE_SQLSTATES = new Set([
  "57014", // query_canceled (statement_timeout)
  "57P01", "57P02", "57P03", // admin/crash shutdown, cannot connect now
  "53300", // too_many_connections
  "08000", "08001", "08003", "08004", "08006", // connection exceptions
]);

export interface ActiveCourseRow {
  slug: string;
  name_ar: string;
  level: string;
  image_url: string | null;
  short_description: string | null;
  onsite_enabled: boolean;
  onsite_price_jod: number | null;
  onsite_hours: number | null;
  onsite_sessions: number | null;
  onsite_capacity: number | null;
  live_enabled: boolean;
  live_price_usd: number | null;
  live_hours: number | null;
  live_sessions: number | null;
  live_capacity: number | null;
}

/** Slugs that exist in the table but must stay hidden from the public. */
export const HIDDEN_SLUGS = new Set(["masar-khataba", "public-speaking"]);

export function createCourseReads(pool: Queryable = publicReadPool) {
  return {
    /** Full public row of an active course, or null. Same query as before. */
    getActiveCourse: singleFlight(async (slug): Promise<ActiveCourseRow | null> => {
      const rows = await read<ActiveCourseRow>(
        pool,
        `SELECT slug, name_ar, level, image_url, short_description,
                onsite_enabled, onsite_price_jod, onsite_hours, onsite_sessions, onsite_capacity,
                live_enabled, live_price_usd, live_hours, live_sessions, live_capacity
         FROM courses
         WHERE slug = $1 AND status = 'active'`,
        slug,
      );
      return rows[0] ?? null;
    }),
    /** Is this an active, public course? (the /courses/<slug> page check) */
    courseExists: async (slug: string): Promise<boolean> => {
      if (HIDDEN_SLUGS.has(slug)) return false;
      const rows = await read<{ one: number }>(
        pool,
        `SELECT 1 AS one FROM courses
          WHERE slug = $1 AND status = 'active' AND slug NOT IN ('masar-khataba', 'public-speaking')
          LIMIT 1`,
        slug,
      );
      return rows.length > 0;
    },
  };
}

let shared: ReturnType<typeof createCourseReads> | undefined;
/** The app-wide instance (created on first use, so tests can mock the db first). */
export function courseReads() {
  return (shared ??= createCourseReads());
}
