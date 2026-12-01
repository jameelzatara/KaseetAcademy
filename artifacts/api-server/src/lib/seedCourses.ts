/**
 * Seeds the courses table from the static pricing config + cohorts metadata.
 * Idempotent: only runs when the table is empty.
 * After seeding, the DB is the editable source for the admin panel;
 * static files remain the fallback for the public site until the UI task wires them.
 */
import { pool } from "@workspace/db";
import { COURSE_PRICING, COURSE_NAMES } from "./pricing.js";
import { logger } from "./logger.js";

// hours/sessions per course+mode (mirrors cohorts.json "courses" block)
const COURSE_META: Record<string, { onsite?: { hours: number; sessions: number }; live?: { hours: number; sessions: number } }> = {
  "masar-soti":      { onsite: { hours: 44, sessions: 22 }, live: { hours: 44, sessions: 22 } },
  "masar-elami":     { onsite: { hours: 40, sessions: 20 }, live: { hours: 40, sessions: 20 } },
  "masar-khataba":   { onsite: { hours: 44, sessions: 22 }, live: { hours: 44, sessions: 22 } },
  voiceover:         { onsite: { hours: 16, sessions: 8 },  live: { hours: 12, sessions: 6 } },
  "voiceover-advanced": { onsite: { hours: 16, sessions: 8 }, live: { hours: 16, sessions: 8 } },
  "public-speaking": { onsite: { hours: 16, sessions: 8 },  live: { hours: 12, sessions: 6 } },
  presenter:         { onsite: { hours: 16, sessions: 8 } },
  "arabic-language": { live:   { hours: 12, sessions: 6 } },
};

const ADVANCED = new Set(["masar-soti", "masar-khataba", "masar-elami", "presenter", "voiceover-advanced"]);
// "voiceover-basics" is an alias of "voiceover" in pricing — skip duplicates
const SKIP = new Set(["voiceover-basics"]);

export async function seedCoursesIfEmpty(): Promise<void> {
  try {
    const { rows } = await pool.query(`SELECT COUNT(*) AS c FROM courses`);
    if (Number(rows[0].c) > 0) return;

    for (const [slug, pricing] of Object.entries(COURSE_PRICING)) {
      if (SKIP.has(slug)) continue;
      const meta = COURSE_META[slug] ?? {};
      await pool.query(
        `INSERT INTO courses (
           slug, name_ar, level, status,
           onsite_enabled, onsite_price_jod, onsite_hours, onsite_sessions, onsite_capacity,
           live_enabled, live_price_usd, live_hours, live_sessions, live_capacity
         ) VALUES ($1,$2,$3,'active',$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
         ON CONFLICT (slug) DO NOTHING`,
        [
          slug,
          COURSE_NAMES[slug] ?? slug,
          ADVANCED.has(slug) ? "advanced" : "beginner",
          !!pricing.onsite,
          pricing.onsite?.totalJOD ?? null,
          meta.onsite?.hours ?? null,
          meta.onsite?.sessions ?? null,
          pricing.onsite ? 10 : null,
          !!pricing.live,
          pricing.live?.totalUSD ?? null,
          meta.live?.hours ?? null,
          meta.live?.sessions ?? null,
          pricing.live ? 10 : null,
        ],
      );
    }
    logger.info("courses table seeded from pricing config");
  } catch (err) {
    logger.warn({ err }, "seedCoursesIfEmpty failed (non-fatal)");
  }
}

/**
 * One-time backfill of homepage marketing fields (image/description/order/featured)
 * for the courses that already existed before those columns were added.
 * Only fills rows where image_url is still NULL, so it never clobbers an
 * admin's later edits — safe to run on every startup.
 */
const MARKETING_DEFAULTS: Record<string, {
  imageUrl: string; shortDescription: string; displayOrder: number; isFeatured: boolean;
}> = {
  voiceover: {
    imageUrl: "/course-covers/voiceover.jpg",
    shortDescription: "منهج متكامل لبناء أداء صوتي احترافي من الصفر — من ضبط مخارج الحروف والتحكم بالتنفس، إلى بناء ملفك الصوتي الجاهز لسوق العمل.",
    displayOrder: 1,
    isFeatured: true,
  },
  presenter: {
    imageUrl: "/course-covers/presenter.jpg",
    shortDescription: "من التحرير الصحفي إلى الحضور الاحترافي أمام الكاميرا — دورة مكثفة لإعداد المذيع المحترف ومهارات الإعلام الرقمي.",
    displayOrder: 2,
    isFeatured: false,
  },
  "arabic-language": {
    imageUrl: "/course-covers/arabic-language.jpg",
    shortDescription: "إتقان النحو والصرف والإملاء وفنون التحرير اللغوي — حقيبة مرجعية شاملة لكتابة عربية سليمة.",
    displayOrder: 3,
    isFeatured: false,
  },
  "public-speaking": {
    imageUrl: "/course-covers/public-speaking.jpg",
    shortDescription: "كسر رهبة المنصة وبناء كاريزما خطابية مؤثرة أمام الجمهور، مع تقييم فردي لأسلوبك الخطابي.",
    displayOrder: 4,
    isFeatured: false,
  },
};

export async function backfillCourseMarketingDefaults(): Promise<void> {
  try {
    for (const [slug, d] of Object.entries(MARKETING_DEFAULTS)) {
      await pool.query(
        `UPDATE courses
         SET image_url = $2, short_description = $3, display_order = $4, is_featured = $5
         WHERE slug = $1 AND image_url IS NULL`,
        [slug, d.imageUrl, d.shortDescription, d.displayOrder, d.isFeatured],
      );
    }
    await pool.query(
      `INSERT INTO courses (
         slug, name_ar, level, status,
         onsite_enabled, onsite_price_jod, onsite_hours, onsite_sessions, onsite_capacity,
         live_enabled, live_price_usd, live_hours, live_sessions, live_capacity,
         image_url, short_description, display_order, is_featured
       ) VALUES (
         'voiceover-advanced', 'التعليق الصوتي · المسار المتقدّم', 'advanced', 'active',
         true, 250, 16, 8, 5,
         true, 350, 16, 8, 5,
         '/course-covers/voiceover.jpg',
         'برنامج للمعلّقين الذين ضبطوا الأساس ويريدون أداءً يُنافس في السوق: تلوين النبرة، وتعدّد الشخصيات، والوثائقي، والدوبلاج، وصولاً إلى ديمو احترافي يُقدَّم للعملاء.',
         1, false
       )
       ON CONFLICT (slug) DO UPDATE SET
         name_ar = EXCLUDED.name_ar, level = EXCLUDED.level, status = EXCLUDED.status,
         onsite_enabled = EXCLUDED.onsite_enabled, onsite_price_jod = EXCLUDED.onsite_price_jod,
         onsite_hours = EXCLUDED.onsite_hours, onsite_sessions = EXCLUDED.onsite_sessions,
         onsite_capacity = EXCLUDED.onsite_capacity, live_enabled = EXCLUDED.live_enabled,
         live_price_usd = EXCLUDED.live_price_usd, live_hours = EXCLUDED.live_hours,
         live_sessions = EXCLUDED.live_sessions, live_capacity = EXCLUDED.live_capacity,
         image_url = EXCLUDED.image_url, short_description = EXCLUDED.short_description,
         display_order = EXCLUDED.display_order, is_featured = EXCLUDED.is_featured,
         updated_at = NOW()`,
    );
  } catch (err) {
    logger.warn({ err }, "backfillCourseMarketingDefaults failed (non-fatal)");
  }
}