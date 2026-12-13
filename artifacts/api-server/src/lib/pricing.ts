/**
 * Course pricing config — single source of truth for charge amounts.
 * The frontend never dictates amounts; the server computes from this config.
 */
import { pool, type InstallmentRecord } from "@workspace/db";

/**
 * Voice masterclass ("masar-soti") payment plan — the same USD plan for in-person
 * and live, driven by the course's live price in the admin panel:
 *   deposit → one third now, two more thirds later (3 Stripe instalments)
 *   full    → the list price minus a fixed early-payment saving
 */
export const VOICE_MASTERCLASS_FULL_SAVING_USD = 50;

export function voiceMasterclassPlan(listUSD: number, plan: "full" | "deposit"): { totalUSD: number; chargeUSD: number } {
  if (plan === "deposit") return { totalUSD: listUSD, chargeUSD: Math.round(listUSD / 3) };
  const full = Math.max(0, listUSD - VOICE_MASTERCLASS_FULL_SAVING_USD);
  return { totalUSD: full, chargeUSD: full };
}

/** Instalment records for a paid voice-masterclass order (first one paid now). */
export function voiceMasterclassInstallments(totalUSD: number, plan: "full" | "deposit", paidAt: string): InstallmentRecord[] {
  if (plan !== "deposit") return [{ seq: 1, amountJOD: 0, amountUSD: totalUSD, method: "stripe", paidAt }];
  const third = Math.round(totalUSD / 3);
  return [
    { seq: 1, amountJOD: 0, amountUSD: third, method: "stripe", paidAt },
    { seq: 2, amountJOD: 0, amountUSD: third, method: "stripe", paidAt: null },
    { seq: 3, amountJOD: 0, amountUSD: totalUSD - 2 * third, method: "stripe", paidAt: null },
  ];
}

/**
 * Online masterclass booked with a deposit: $250 today, the rest in two
 * instalments the team collects later (shown in Dues).
 */
/**
 * Other online courses (not masterclasses) can be paid in two halves:
 * half today on the site, the other half later (shown in Dues).
 */
export const liveFirstHalfUSD = (totalUSD: number) => Math.ceil(totalUSD / 2);

export function liveTwoPaymentInstallments(totalUSD: number, paidUSD: number, paidAt: string): InstallmentRecord[] {
  return [
    { seq: 1, amountJOD: 0, amountUSD: paidUSD, method: "stripe", paidAt },
    { seq: 2, amountJOD: 0, amountUSD: Math.max(0, Math.round(totalUSD - paidUSD)), method: "stripe", paidAt: null },
  ];
}

export function liveDepositInstallments(totalUSD: number, depositUSD: number, paidAt: string): InstallmentRecord[] {
  const rest = Math.max(0, Math.round(totalUSD - depositUSD));
  const half = Math.round(rest / 2);
  return [
    { seq: 1, amountJOD: 0, amountUSD: depositUSD, method: "stripe", paidAt },
    { seq: 2, amountJOD: 0, amountUSD: half, method: "stripe", paidAt: null },
    { seq: 3, amountJOD: 0, amountUSD: rest - half, method: "stripe", paidAt: null },
  ];
}

export interface OnsitePricing {
  totalJOD: number;
}
export interface LivePricing {
  totalUSD: number;
}
export interface CoursePricing {
  onsite?: OnsitePricing;
  live?: LivePricing;
}

export const COURSE_PRICING: Record<string, CoursePricing> = {
  voiceover:          { onsite: { totalJOD: 218 }, live: { totalUSD: 150 } },
  "voiceover-basics": { onsite: { totalJOD: 218 }, live: { totalUSD: 150 } },
  "voiceover-advanced": { onsite: { totalJOD: 250 }, live: { totalUSD: 350 } },
  presenter:          { onsite: { totalJOD: 250 } },
  "public-speaking":  { onsite: { totalJOD: 180 }, live: { totalUSD: 150 } },
  "arabic-language":  { live: { totalUSD: 150 } },
  // ── Masterclasses ─────────────────────────────────────────
  "masar-soti":       { onsite: { totalJOD: 550 }, live: { totalUSD: 750 } },
  "masar-khataba":    { onsite: { totalJOD: 500 }, live: { totalUSD: 700 } },
  "masar-elami":      { onsite: { totalJOD: 700 }, live: { totalUSD: 1000 } },
};

export const COURSE_NAMES: Record<string, string> = {
  voiceover:           "أساسيات التعليق والأداء الصوتي",
  "voiceover-basics":  "أساسيات التعليق والأداء الصوتي",
  "voiceover-advanced": "التعليق الصوتي · المسار المتقدّم",
  presenter:           "الدورة المكثّفة: المذيع المحترف",
  "public-speaking":   "فن الخطابة والإلقاء الجماهيري المؤثّر",
  "arabic-language":   "إتقان اللغة العربية وفنون النطق والأداء الصوتي",
  // ── Masterclasses ─────────────────────────────────────────
  "masar-soti":        "ماستركلاس التعليق والأداء الصوتي",
  "masar-khataba":     "ماستركلاس فن الخطابة والتواصل القيادي",
  "masar-elami":       "ماستركلاس الإعلام المتكامل",
};

export function getPricing(
  courseSlug: string,
  mode: "onsite" | "live",
): OnsitePricing | LivePricing | null {
  const course = COURSE_PRICING[courseSlug];
  if (!course) return null;
  if (mode === "onsite") return course.onsite ?? null;
  return course.live ?? null;
}

/**
 * Server-owned catalog — which cohort IDs are valid for each masterclass
 * (courseSlug, mode) combination. Masterclasses (masterclasses.ts) aren't
 * backed by the `cohorts` table, so they stay on this static whitelist.
 *
 * ⚠️  Keep in sync with artifacts/kaseet-academy/src/data/masterclasses.ts
 *     (cohortIdOnsite/cohortIdLive).
 */
const MASTERCLASS_SLUGS = new Set(["masar-soti", "masar-khataba", "masar-elami"]);

async function hasCohortRows(courseSlug: string): Promise<boolean> {
  const { rows } = await pool.query(`SELECT 1 FROM cohorts WHERE course_slug = $1 LIMIT 1`, [courseSlug]);
  return rows.length > 0;
}

export const COHORT_CATALOG: Record<string, { onsite?: readonly number[]; live?: readonly number[] }> = {
  "masar-soti":    { onsite: [301], live: [302] },
  "masar-khataba": { onsite: [303], live: [304] },
  "masar-elami":   { onsite: [305], live: [306] },
};

/**
 * Validates that `cohortId` belongs to this course+mode before any hold or
 * PaymentIntent is created. Masterclasses check the static catalog above;
 * every other course (the short courses driven by the trainer's roster
 * spreadsheet, see lib/db/scripts/import-cohorts.ts) is validated live
 * against the `cohorts` table, so a re-import never needs a matching code
 * change here. Throws a typed error string if the combination isn't allowed.
 */
export async function validateCohort(
  courseSlug: string,
  mode: "onsite" | "live",
  cohortId: number,
  trackSlug?: string,
): Promise<number> {
  // Masterclasses now use real rows in the `cohorts` table (managed from the admin
  // panel), like every other course; the static whitelist only covers masterclasses
  // that have no cohort rows at all.
  const catalog = MASTERCLASS_SLUGS.has(courseSlug) && !(await hasCohortRows(courseSlug))
    ? COHORT_CATALOG[courseSlug]
    : undefined;
  if (catalog) {
    const allowed = mode === "onsite" ? catalog.onsite : catalog.live;
    if (!allowed) throw new Error("MODE_NOT_AVAILABLE");
    if (!allowed.includes(cohortId)) throw new Error("COHORT_MISMATCH");
    return cohortId;
  }

  const isVoiceoverTrack = ["voiceover", "voiceover-basics", "voiceover-advanced"].includes(courseSlug);
  const cohortCourseSlug = isVoiceoverTrack ? "voiceover" : courseSlug;
  const cohortLevel = courseSlug === "voiceover-advanced"
    ? "advanced"
    : isVoiceoverTrack
      ? "beginner"
      : null;
  if (courseSlug === "voiceover-advanced" && !trackSlug) throw new Error("TRACK_REQUIRED");
  const { rows } = await pool.query(
    `SELECT 1
     FROM cohorts
     WHERE id = $1 AND course_slug = $2 AND mode = $3 AND is_active = true
        AND ($4::text IS NULL OR level = $4)
        AND ($5::text IS NULL OR track_slug = $5)
     LIMIT 1`,
    [cohortId, cohortCourseSlug, mode, cohortLevel, trackSlug ?? null],
  );
  if (!rows.length) throw new Error("COHORT_MISMATCH");
  return cohortId;
}
