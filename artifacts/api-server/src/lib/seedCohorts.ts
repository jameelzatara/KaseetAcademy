/**
 * Backfills the initial published roster without overwriting later changes
 * made from the admin dashboard. After the first insert, the database is the
 * source of truth for schedule, capacity, enrolment, and visibility.
 */
import { pool } from "@workspace/db";
import { logger } from "./logger.js";

const LEGACY_COHORTS = [
  { id: 135, courseSlug: "voiceover", level: "beginner", mode: "onsite", trainerName: "يسار عبده", startDate: "2026-08-05", endDate: "2026-08-31", daysAr: "الاثنين والأربعاء", time24: "12:00-14:00", timeAr: "12:00 ظهراً – 2:00 بعد الظهر", platform: "استوديو كاسيت", capacity: 8, enrolled: 8 },
  { id: 136, courseSlug: "voiceover", level: "beginner", mode: "live", trainerName: "رنا العزام", startDate: "2026-08-07", endDate: "2026-09-11", daysAr: "الجمعة", time24: "17:00-19:00", timeAr: "5:00 عصراً – 7:00 مساءً", platform: "Google Meet", capacity: 12, enrolled: 11 },
  { id: 138, courseSlug: "voiceover", level: "beginner", mode: "live", trainerName: "عمر الدرابكة", startDate: "2026-08-17", endDate: "2026-09-02", daysAr: "الاثنين والأربعاء", time24: "18:00-20:00", timeAr: "6:00 مساءً – 8:00 مساءً", platform: "Google Meet", capacity: 13, enrolled: 13 },
  { id: 401, courseSlug: "voiceover", level: "beginner", mode: "live", trainerName: "عمر الدرابكة", startDate: "2026-08-18", endDate: "2026-09-03", daysAr: "الثلاثاء والخميس", time24: "17:00-19:00", timeAr: "5:00 عصراً – 7:00 مساءً", platform: "Google Meet", capacity: 13, enrolled: 13 },
  { id: 143, courseSlug: "voiceover", level: "beginner", mode: "live", trainerName: "عمر الدرابكة", startDate: "2026-08-29", endDate: "2026-10-03", daysAr: "السبت", time24: "12:00-14:00", timeAr: "12:00 ظهراً – 2:00 بعد الظهر", platform: "Google Meet", capacity: 12, enrolled: 1 },
  { id: 402, courseSlug: "voiceover", level: "beginner", mode: "live", trainerName: "عمر الدرابكة", startDate: "2026-09-07", endDate: "2026-09-23", daysAr: "الاثنين والأربعاء", time24: "18:00-20:00", timeAr: "6:00 مساءً – 8:00 مساءً", platform: "Google Meet", capacity: 13, enrolled: 0 },
  { id: 403, courseSlug: "voiceover", level: "advanced", mode: "live", trainerName: "عمر الدرابكة", startDate: "2026-09-01", endDate: "2026-10-06", daysAr: "الثلاثاء", time24: "18:00-20:00", timeAr: "6:00 مساءً – 8:00 مساءً", platform: "Google Meet", capacity: 7, enrolled: 0 },
  { id: 404, courseSlug: "voiceover", level: "beginner", mode: "live", trainerName: "رنا العزام", startDate: "2026-09-19", endDate: "2026-10-24", daysAr: "السبت", time24: "18:00-20:00", timeAr: "6:00 مساءً – 8:00 مساءً", platform: "Google Meet", capacity: 13, enrolled: 0 },
  { id: 405, courseSlug: "voiceover", level: "beginner", mode: "live", trainerName: "يسار عبده", startDate: "2026-09-15", endDate: "2026-10-12", daysAr: "السبت", time24: "12:00-14:00", timeAr: "12:00 ظهراً – 2:00 بعد الظهر", platform: "Google Meet", capacity: 13, enrolled: 5 },
  { id: 137, courseSlug: "voiceover", level: "beginner", mode: "onsite", trainerName: "رنا العزام", startDate: "2026-08-10", endDate: "2026-09-02", daysAr: "الاثنين والأربعاء", time24: "12:00-14:00", timeAr: "12:00 ظهراً – 2:00 بعد الظهر", platform: "استوديو كاسيت", capacity: 10, enrolled: 10 },
  { id: 406, courseSlug: "voiceover", level: "beginner", mode: "onsite", trainerName: "رنا العزام", startDate: "2026-08-27", endDate: "2026-09-13", daysAr: "الأحد والثلاثاء والخميس", time24: "12:00-14:00", timeAr: "12:00 ظهراً – 2:00 بعد الظهر", platform: "استوديو كاسيت", capacity: 10, enrolled: 2 },
  { id: 407, courseSlug: "voiceover", level: "advanced", mode: "onsite", trainerName: "رنا العزام", startDate: "2026-08-30", endDate: "2026-09-23", daysAr: "الاثنين والأربعاء", time24: "16:00-18:00", timeAr: "4:00 عصراً – 6:00 مساءً", platform: "استوديو كاسيت", capacity: 10, enrolled: 4 },
  { id: 408, courseSlug: "voiceover", level: "beginner", mode: "onsite", trainerName: "عمر الدرابكة", startDate: "2026-08-31", endDate: "2026-09-17", daysAr: "الأحد والثلاثاء والخميس", time24: "18:00-20:00", timeAr: "6:00 مساءً – 8:00 مساءً", platform: "استوديو كاسيت", capacity: 10, enrolled: 3 },
  { id: 201, courseSlug: "public-speaking", level: "beginner", mode: "onsite", trainerName: "د. صهيب الخوالدة", startDate: "2026-09-06", endDate: "2026-09-22", daysAr: "الأحد والثلاثاء والخميس", time24: "18:00-20:00", timeAr: "6:00 مساءً – 8:00 مساءً", platform: "استوديو كاسيت", capacity: 15, enrolled: 6 },
  { id: 202, courseSlug: "presenter", level: "beginner", mode: "onsite", trainerName: "رنا العزام", startDate: "2026-09-08", endDate: "2026-09-24", daysAr: "الأحد والثلاثاء والخميس", time24: "18:00-20:00", timeAr: "6:00 مساءً – 8:00 مساءً", platform: "استوديو كاسيت", capacity: 10, enrolled: 3 },
  { id: 203, courseSlug: "arabic-language", level: "beginner", mode: "live", trainerName: "رنا العزام", startDate: "2026-08-31", endDate: "2026-09-16", daysAr: "الاثنين والأربعاء", time24: "18:00-20:00", timeAr: "6:00 مساءً – 8:00 مساءً", platform: "Google Meet", capacity: 10, enrolled: 4 },
];

const OPERATIONAL_VOICEOVER_COHORTS = [
  { id: 500, level: "beginner", mode: "live", trainerName: "رنا العزام", startDate: "2026-08-22", endDate: "2026-09-26", daysAr: "السبت", time24: null, timeAr: "6:00 مساءً – 8:00 مساءً", platform: "Google Meet", capacity: 12, enrolled: 12, isOpen: false },
  { id: 501, level: "beginner", mode: "live", trainerName: "رنا العزام", startDate: "2026-07-14", endDate: "2026-08-18", daysAr: "الثلاثاء", time24: "17:00-19:00", timeAr: "5 عصراً – 7 مساءً", platform: "Google Meet", capacity: 12, enrolled: 12, isOpen: false },
  { id: 502, level: "beginner", mode: "live", trainerName: "عمر الدرابكة", startDate: "2026-07-12", endDate: "2026-10-17", daysAr: "السبت", time24: "18:00-20:00", timeAr: "6:00 مساءً – 8:00 مساءً", platform: "Google Meet", capacity: 12, enrolled: 12, isOpen: false },
  { id: 503, level: "beginner", mode: "live", trainerName: "رنا العزام", startDate: "2026-07-25", endDate: "2026-08-30", daysAr: "الأحد", time24: "18:00-20:00", timeAr: "6:00 مساءً – 8:00 مساءً", platform: "Google Meet", capacity: 12, enrolled: 12, isOpen: false },
  { id: 136, level: "beginner", mode: "live", trainerName: "رنا العزام", startDate: "2026-08-07", endDate: "2026-09-11", daysAr: "جمعة", time24: "17:00-19:00", timeAr: "5 عصراً – 7 مساءً", platform: "Google Meet", capacity: 12, enrolled: 11, isOpen: false },
  { id: 138, level: "beginner", mode: "live", trainerName: "عمر الدرابكة", startDate: "2026-08-17", endDate: "2026-09-02", daysAr: "الاثنين والأربعاء", time24: "18:00-20:00", timeAr: "6 مساءً – 8 مساءً", platform: "Google Meet", capacity: 13, enrolled: 13, isOpen: false },
  { id: 401, level: "beginner", mode: "live", trainerName: "عمر الدرابكة", startDate: "2026-08-18", endDate: "2026-09-03", daysAr: "الثلاثاء والخميس", time24: "17:00-19:00", timeAr: "5 عصراً – 7 مساءً", platform: "Google Meet", capacity: 13, enrolled: 13, isOpen: false },
  { id: 143, level: "beginner", mode: "live", trainerName: "عمر الدرابكة", startDate: "2026-08-29", endDate: "2026-10-03", daysAr: "السبت", time24: "12:00-14:00", timeAr: "12:00 ظهراً – 2:00 بعد الظهر", platform: "Google Meet", capacity: 12, enrolled: 1, isOpen: false },
  { id: 402, level: "beginner", mode: "live", trainerName: "عمر الدرابكة", startDate: "2026-09-07", endDate: "2026-09-23", daysAr: "الاثنين والأربعاء", time24: "18:00-20:00", timeAr: "6:00 مساءً – 8:00 مساءً", platform: "Google Meet", capacity: 13, enrolled: 0, isOpen: true },
  { id: 403, level: "advanced", trackSlug: "documentary", mode: "live", trainerName: "عمر الدرابكة", startDate: "2026-09-01", endDate: "2026-10-06", daysAr: "الثلاثاء", time24: "18:00-20:00", timeAr: "6:00 مساءً – 8:00 مساءً", platform: "Google Meet", capacity: 7, enrolled: 2, isOpen: true },
  { id: 404, level: "beginner", mode: "live", trainerName: "رنا العزام", startDate: "2026-09-19", endDate: "2026-10-24", daysAr: "السبت", time24: null, timeAr: "6:00 مساءً – 8:00 مساءً", platform: "Google Meet", capacity: 13, enrolled: 0, isOpen: true },
  { id: 405, level: "beginner", mode: "live", trainerName: "يسار عبده", startDate: "2026-09-15", endDate: "2026-10-12", daysAr: "السبت", time24: "12:00-14:00", timeAr: "12:00 ظهراً – 2:00 بعد الظهر", platform: "Google Meet", capacity: 13, enrolled: 5, isOpen: true },
  { id: 135, level: "beginner", mode: "onsite", trainerName: "يسار عبده", startDate: "2026-08-05", endDate: "2026-08-31", daysAr: "الاثنين والأربعاء", time24: "12:00-14:00", timeAr: "12:00 ظهراً – 2:00 بعد الظهر", platform: "استوديو كاسيت", capacity: 8, enrolled: 8, isOpen: false },
  { id: 504, level: "advanced", trackSlug: "ivr-ads", mode: "onsite", trainerName: "يسار عبده", startDate: "2026-07-12", endDate: "2026-12-30", daysAr: "الأحد والأربعاء", time24: "16:00-18:00", timeAr: "4:00 مساءً – 6:00 مساءً", platform: "استوديو كاسيت", capacity: 4, enrolled: 4, isOpen: false },
  { id: 137, level: "beginner", mode: "onsite", trainerName: "رنا العزام", startDate: "2026-08-10", endDate: "2026-09-06", daysAr: "الاثنين والأربعاء", time24: null, timeAr: "12:00 ظهراً – 2:00 بعد الظهر", platform: "استوديو كاسيت", capacity: 10, enrolled: 10, isOpen: false },
  { id: 406, level: "beginner", mode: "onsite", trainerName: "رنا العزام", startDate: "2026-08-27", endDate: "2026-09-13", daysAr: "الأحد والثلاثاء والخميس", time24: null, timeAr: "12:00 ظهراً – 2:00 بعد الظهر", platform: "استوديو كاسيت", capacity: 10, enrolled: 2, isOpen: true },
  { id: 407, level: "advanced", trackSlug: "documentary", mode: "onsite", trainerName: "رنا العزام", startDate: "2026-08-30", endDate: "2026-09-23", daysAr: "الاثنين والأربعاء", time24: "16:00-18:00", timeAr: "4:00 مساءً – 6:00 مساءً", platform: "استوديو كاسيت", capacity: 4, enrolled: 4, isOpen: true },
  { id: 505, level: "advanced", trackSlug: "dubbing", mode: "onsite", trainerName: "عمر الدرابكة", startDate: "2026-09-15", endDate: "2026-10-20", daysAr: "الثلاثاء", time24: "16:00-18:00", timeAr: "4:00 مساءً – 6:00 مساءً", platform: "استوديو كاسيت", capacity: 7, enrolled: 2, isOpen: true },
  { id: 506, level: "advanced", trackSlug: "dubbing", mode: "live", trainerName: "عمر الدرابكة", startDate: "2026-09-20", endDate: "2026-10-25", daysAr: "الأحد", time24: "18:00-20:00", timeAr: "6:00 مساءً – 8:00 مساءً", platform: "Google Meet", capacity: 7, enrolled: 2, isOpen: true },
  { id: 408, level: "beginner", mode: "onsite", trainerName: "عمر الدرابكة", startDate: "2026-08-31", endDate: "2026-09-17", daysAr: "الأحد والثلاثاء والخميس", time24: null, timeAr: "6:00 مساءً – 8:00 مساءً", platform: "استوديو كاسيت", capacity: 10, enrolled: 3, isOpen: true },
] as const;

export async function seedCohortsIfEmpty(): Promise<void> {
  try {
    for (const c of LEGACY_COHORTS) {
      await pool.query(
        `INSERT INTO cohorts (
           id, course_slug, level, mode, trainer_name,
           start_date, end_date, days_ar, time_24, time_ar, platform
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         ON CONFLICT (id) DO NOTHING`,
        [c.id, c.courseSlug, c.level, c.mode, c.trainerName, c.startDate, c.endDate, c.daysAr, c.time24, c.timeAr, c.platform],
      );
      await pool.query(
        `INSERT INTO cohort_seats (cohort_id, capacity, enrolled, is_open)
         VALUES ($1, $2, $3, true)
         ON CONFLICT (cohort_id) DO NOTHING`,
        [c.id, c.capacity, c.enrolled],
      );
    }

    for (const c of OPERATIONAL_VOICEOVER_COHORTS) {
      await pool.query(
        `INSERT INTO cohorts (
           id, course_slug, is_active, level, mode, trainer_name,
            start_date, end_date, days_ar, time_24, time_ar, platform, track_slug
          ) VALUES ($1, 'voiceover', true, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         ON CONFLICT (id) DO NOTHING`,
         [c.id, c.level, c.mode, c.trainerName, c.startDate, c.endDate, c.daysAr, c.time24, c.timeAr, c.platform, "trackSlug" in c ? c.trackSlug : null],
      );
      await pool.query(
        `INSERT INTO cohort_seats (cohort_id, capacity, enrolled, is_open)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (cohort_id) DO NOTHING`,
        [c.id, c.capacity, c.enrolled, c.isOpen],
      );
    }
    await pool.query(
      `SELECT setval(
        'cohorts_id_seq',
        GREATEST(
          (SELECT last_value FROM cohorts_id_seq),
          (SELECT COALESCE(MAX(id), 499) FROM cohorts)
        )
      )`,
    );
    logger.info({ cohorts: OPERATIONAL_VOICEOVER_COHORTS.length }, "operational cohort defaults ensured");
  } catch (err) {
    logger.error({ err }, "seedCohortsIfEmpty failed");
    throw err;
  }
}
