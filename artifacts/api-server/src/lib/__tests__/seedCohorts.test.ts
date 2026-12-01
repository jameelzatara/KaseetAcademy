/**
 * Integration coverage for the legacy roster migration.
 * Runs against the development database, deliberately without mocks, so the
 * public schedule and checkout validation share the same seeded records.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { pool } from "@workspace/db";
import { ensureAdminSchema } from "../ensureSchema.js";
import { validateCohort } from "../pricing.js";
import { seedCohortsIfEmpty } from "../seedCohorts.js";

const SHORT_COURSE_COHORTS = [
  { id: 201, courseSlug: "public-speaking", mode: "onsite" as const },
  { id: 202, courseSlug: "presenter", mode: "onsite" as const },
  { id: 203, courseSlug: "arabic-language", mode: "live" as const },
];

beforeAll(async () => {
  await ensureAdminSchema();
  await seedCohortsIfEmpty();
});

describe("legacy short-course cohort backfill", () => {
  it("synchronizes the 20-row operational voiceover roster and retires superseded rows", async () => {
    const { rows } = await pool.query<{
      id: number;
      level: "beginner" | "advanced";
      is_open: boolean;
      capacity: number;
      enrolled: number;
      time_ar: string | null;
       start_date: Date;
       end_date: Date;
    }>(
       `SELECT c.id, c.level, s.is_open, s.capacity, s.enrolled, c.time_ar, c.start_date, c.end_date
       FROM cohorts c
       JOIN cohort_seats s ON s.cohort_id = c.id
       WHERE c.course_slug = 'voiceover' AND c.is_active = true
       ORDER BY c.id`,
    );

    expect(rows).toHaveLength(20);
    expect(rows.map((row) => row.id)).toEqual([
      135, 136, 137, 138, 143, 401, 402, 403, 404, 405, 406, 407, 408, 500, 501, 502, 503, 504, 505, 506,
    ]);

    const byId = new Map(rows.map((row) => [row.id, row]));
    expect(byId.get(500)).toMatchObject({ is_open: false, capacity: 12, enrolled: 12 });
    expect(byId.get(501)?.is_open).toBe(false);
    expect(byId.get(143)?.is_open).toBe(false);
    expect(byId.get(402)?.start_date.toISOString().slice(0, 10)).toBe("2026-09-07");
    expect(byId.get(402)?.end_date.toISOString().slice(0, 10)).toBe("2026-09-23");
    expect(byId.get(403)?.level).toBe("advanced");
    expect(byId.get(407)).toMatchObject({ level: "advanced", capacity: 4, enrolled: 4, time_ar: "4:00 مساءً – 6:00 مساءً" });
    expect(byId.get(504)?.time_ar).toBe("4:00 مساءً – 6:00 مساءً");
  });

  it("adds every static short-course cohort to the real schedule and seats tables", async () => {
    const { rows } = await pool.query<{
      id: number;
      course_slug: string;
      mode: "onsite" | "live";
      capacity: number;
      enrolled: number;
    }>(
      `SELECT c.id, c.course_slug, c.mode, s.capacity, s.enrolled
       FROM cohorts c
       JOIN cohort_seats s ON s.cohort_id = c.id
       WHERE c.id = ANY($1::int[])
       ORDER BY c.id`,
      [SHORT_COURSE_COHORTS.map((cohort) => cohort.id)],
    );

    expect(rows.map(({ id, course_slug, mode }) => ({ id, course_slug, mode }))).toEqual(
      SHORT_COURSE_COHORTS.map((cohort) => ({
        id: cohort.id,
        course_slug: cohort.courseSlug,
        mode: cohort.mode,
      })),
    );
    expect(rows.every((row) => row.capacity >= row.enrolled && row.enrolled >= 0)).toBe(true);
  });

  it("remains idempotent and accepts each seeded course/mode/cohort checkout combination", async () => {
    const before = await pool.query(
      `SELECT c.id, c.course_slug, c.mode, s.capacity, s.enrolled
       FROM cohorts c
       JOIN cohort_seats s ON s.cohort_id = c.id
       WHERE c.id = ANY($1::int[])
       ORDER BY c.id`,
      [SHORT_COURSE_COHORTS.map((cohort) => cohort.id)],
    );
    await seedCohortsIfEmpty();
    const after = await pool.query(
      `SELECT c.id, c.course_slug, c.mode, s.capacity, s.enrolled
       FROM cohorts c
       JOIN cohort_seats s ON s.cohort_id = c.id
       WHERE c.id = ANY($1::int[])
       ORDER BY c.id`,
      [SHORT_COURSE_COHORTS.map((cohort) => cohort.id)],
    );

    expect(after.rows).toEqual(before.rows);
    await Promise.all(
      SHORT_COURSE_COHORTS.map((cohort) =>
        expect(validateCohort(cohort.courseSlug, cohort.mode, cohort.id)).resolves.toBe(cohort.id),
      ),
    );
    await expect(validateCohort("presenter", "onsite", 201)).rejects.toThrow("COHORT_MISMATCH");
  });
});