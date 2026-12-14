/**
 * courses.ts — public (no-auth) course pricing endpoint.
 * Masterclass pages call GET /api/courses/:slug to read live prices
 * from the DB so admin edits reflect immediately without redeploy.
 */
import { Router } from "express";
import { pool } from "@workspace/db";
import { rateLimit } from "../lib/rateLimit.js";
import { courseReads, CourseReadBusy, HIDDEN_SLUGS, type ActiveCourseRow } from "../lib/courseReads.js";

const router = Router();

// GET /api/courses — public list for the homepage course cards.
// Only 'active' courses are returned (drafts and archived courses stay hidden),
// ordered by display_order so admins control card sequence.
router.get("/courses", async (_req, res) => {
  try {
    res.setHeader("Cache-Control", "no-store");
    const { rows } = await pool.query<{
      slug: string;
      name_ar: string;
      level: string;
      image_url: string | null;
      short_description: string | null;
      is_featured: boolean;
      display_order: number;
      onsite_enabled: boolean;
      onsite_price_jod: number | null;
      onsite_hours: number | null;
      onsite_sessions: number | null;
      live_enabled: boolean;
      live_price_usd: number | null;
      live_hours: number | null;
      live_sessions: number | null;
    }>(
      `SELECT slug, name_ar, level, image_url, short_description, is_featured, display_order,
              onsite_enabled, onsite_price_jod, onsite_hours, onsite_sessions,
              live_enabled, live_price_usd, live_hours, live_sessions
       FROM courses
       WHERE status = 'active' AND slug NOT IN ('masar-khataba', 'public-speaking')
       ORDER BY display_order ASC, id ASC`
    );
    res.json({
      courses: rows.map((r) => ({
        slug: r.slug,
        nameAr: r.name_ar,
        level: r.level,
        imageUrl: r.image_url,
        shortDescription: r.short_description,
        isFeatured: r.is_featured,
        displayOrder: r.display_order,
        onsiteEnabled: r.onsite_enabled,
        onsitePriceJOD: r.onsite_price_jod,
        onsiteHours: r.onsite_hours,
        onsiteSessions: r.onsite_sessions,
        liveEnabled: r.live_enabled,
        livePriceUSD: r.live_price_usd,
        liveHours: r.live_hours,
        liveSessions: r.live_sessions,
      })),
    });
  } catch (err) {
    console.error("[courses] DB error:", err);
    res.status(500).json({ error: "server error" });
  }
});

// Anyone can ask for any slug, so this read is rate-limited per visitor and runs
// on the small public pool with identical requests sharing one query
// (lib/courseReads.ts). Busy or unreachable database → 503 + Retry-After.
const courseDetailLimit = rateLimit({ name: "course-detail", windowMs: 60_000, max: 120 });

router.get("/courses/:slug", courseDetailLimit, async (req, res) => {
  const slug = String(req.params.slug);
  if (HIDDEN_SLUGS.has(slug)) {
    res.status(404).json({ error: "الدورة غير متاحة" });
    return;
  }
  res.setHeader("Cache-Control", "no-store");
  let r: ActiveCourseRow | null;
  try {
    r = await courseReads().getActiveCourse(slug);
  } catch (err) {
    if (err instanceof CourseReadBusy) {
      console.warn("[courses] look-up unavailable:", err.message);
      res.setHeader("Retry-After", "30");
      res.status(503).json({ error: "service busy" });
      return;
    }
    console.error("[courses] DB error:", err);
    res.status(500).json({ error: "server error" });
    return;
  }
  if (!r) {
    res.status(404).json({ error: "not found" });
    return;
  }
  res.json({
    slug: r.slug,
    nameAr: r.name_ar,
    level: r.level,
    imageUrl: r.image_url,
    shortDescription: r.short_description,
    onsiteEnabled: r.onsite_enabled,
    onsitePriceJOD: r.onsite_price_jod,
    onsiteHours: r.onsite_hours,
    onsiteSessions: r.onsite_sessions,
    onsiteCapacity: r.onsite_capacity,
    liveEnabled: r.live_enabled,
    livePriceUSD: r.live_price_usd,
    liveHours: r.live_hours,
    liveSessions: r.live_sessions,
    liveCapacity: r.live_capacity,
  });
});

export default router;
