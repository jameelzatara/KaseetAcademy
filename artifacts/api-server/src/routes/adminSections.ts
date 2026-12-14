/**
 * Admin sections API — consultant auth, discount codes, courses,
 * voice evaluations, instagram leads, subscribers, dues, performance.
 *
 * Role model:
 *  - Admin (owner)      → session.isAdmin = true (password login in admin.ts)
 *  - Consultant         → session.consultantId set via /consultants/login
 * Guards:
 *  - requireAdmin       → admin only
 *  - requireStaff       → admin OR active consultant
 */
import { Router } from "express";
import { isValidImageUrl } from "../lib/imageUrl.js";
import { clientIp } from "../lib/clientIp.js";
import { logAdminChange } from "../lib/audit.js";
import bcrypt from "bcryptjs";
import { activateVoiceDiscount, signVoiceAudio, readVoiceAudio, uploadVoiceToDrive, voiceFileName } from "../lib/voiceEvaluations.js";
import { db, pool, consultantAccountsTable, discountCodesTable, coursesTable, ordersTable, voiceEvaluationsTable, instagramLeadsTable } from "@workspace/db";
import { eq, desc, asc } from "drizzle-orm";
import { logger } from "../lib/logger.js";
import { normPhone } from "../lib/phone.js";
import { requireAdmin, requireStaff, requireAuthenticatedStaff } from "../middlewares/adminAuth.js";
import { isLoginLocked, recordLoginFailure, clearLoginFailures, LOCKED_MESSAGE } from "../middlewares/loginLimiter.js";

/** A date-only expiry (YYYY-MM-DD) means the whole day in Amman (UTC+3), not UTC midnight. */
function parseExpiry(v: string | null | undefined): Date | null {
  if (!v) return null;
  const d = /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T23:59:59+03:00`) : new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Who is acting, for the staff change log. */
const actorName = (req: any): string => req.session?.consultantName ? `${req.session.consultantName} (#${req.session.consultantId})` : "المدير";
async function logStaffChange(req: any, accountId: number, action: string, details: Record<string, unknown> = {}) {
  try {
    await pool.query(`INSERT INTO staff_audit (account_id, actor, action, details) VALUES ($1, $2, $3, $4)`,
      [accountId, actorName(req), action, JSON.stringify(details)]);
  } catch (err) { logger.error({ err }, "staff_audit insert failed"); }
}

const router = Router();

declare module "express-session" {
  interface SessionData {
    isAdmin?: boolean;
    consultantId?: number;
    consultantRole?: string;
    consultantName?: string;
  }
}

const isAdmin = (req: any) => !!req.session?.isAdmin;

// ══════════════════════════════════════════════════════════
// Consultant auth
// ══════════════════════════════════════════════════════════

// ── POST /admin/consultants/login ──────────────────────────
router.post("/consultants/login", async (req, res) => {
  try {
    const { email, password } = req.body as { email?: string; password?: string };
    if (typeof email !== "string" || typeof password !== "string" || !email || !password || password.length > 1024) {
      res.status(400).json({ error: "البريد وكلمة المرور مطلوبان" }); return;
    }
    const normEmail = email.trim().toLowerCase();
    const keys = [`staff-ip:${clientIp(req)}`, `staff-email:${normEmail}`];
    if (isLoginLocked(keys)) { res.status(429).json({ error: LOCKED_MESSAGE }); return; }

    const [acct] = await db.select().from(consultantAccountsTable)
      .where(eq(consultantAccountsTable.email, normEmail)).limit(1);

    const ok = acct && acct.isActive ? await bcrypt.compare(password, acct.passwordHash) : false;
    if (!acct || !acct.isActive || !ok) { recordLoginFailure(keys); res.status(401).json({ error: "بيانات الدخول غير صحيحة" }); return; }
    clearLoginFailures(keys);
    const { rows: verRows } = await pool.query(`SELECT session_version FROM consultant_accounts WHERE id = $1`, [acct.id]);

    // Regenerate the session: drops any prior identity (e.g. a lingering
    // owner-admin session) and prevents session fixation.
    await new Promise<void>((resolve, reject) =>
      req.session.regenerate((err) => (err ? reject(err) : resolve())));

    req.session.consultantId = acct.id;
    req.session.consultantRole = acct.role;
    req.session.consultantName = acct.name;
    req.session.consultantSessionVersion = verRows[0]?.session_version ?? 1;
    req.session.isAdmin = acct.role === "admin";

    await db.update(consultantAccountsTable)
      .set({ lastLoginAt: new Date() })
      .where(eq(consultantAccountsTable.id, acct.id));

    res.json({ ok: true, consultant: { id: acct.id, name: acct.name, email: acct.email, role: acct.role } });
  } catch (err) {
    logger.error({ err }, "consultants/login error");
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ── POST /admin/consultants/logout ─────────────────────────
router.post("/consultants/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("kaseet.sid");
    res.json({ ok: true });
  });
});

// ── GET /admin/consultants/me ──────────────────────────────
router.get("/consultants/me", requireAuthenticatedStaff, async (req, res) => {
  if (req.session.consultantId) {
    const [acct] = await db.select().from(consultantAccountsTable)
      .where(eq(consultantAccountsTable.id, req.session.consultantId)).limit(1);
    if (!acct) { res.status(404).json({ error: "الحساب غير موجود" }); return; }
    res.json({ role: acct.role, id: acct.id, name: acct.name, email: acct.email });
    return;
  }
  res.json({ role: "admin", id: null, name: "المدير", email: null });
});

// ── GET /admin/consultants/performance ─────────────────────
// Admin sees all consultants; a consultant sees only their own row.
router.get("/consultants/performance", requireStaff, async (req, res) => {
  try {
    const onlyId = isAdmin(req) ? null : req.session.consultantId;
    const { rows } = await pool.query(
      `
      SELECT ca.id, ca.name, ca.is_active,
        COUNT(o.id) FILTER (WHERE o.status NOT IN ('pending','cancelled','refunded')) AS orders_all,
        COUNT(o.id) FILTER (WHERE o.status NOT IN ('pending','cancelled','refunded')
                            AND o.created_at >= NOW() - INTERVAL '30 days') AS orders_30d,
        COUNT(o.id) AS attempts_all,
        COALESCE(SUM(o.paid_jod) FILTER (WHERE o.status NOT IN ('pending','cancelled','refunded') AND o.is_test = false), 0) AS revenue_jod,
        COALESCE(SUM(o.charged_usd) FILTER (WHERE o.status NOT IN ('pending','cancelled','refunded') AND o.is_test = false AND o.total_jod = 0), 0) AS revenue_usd,
        MODE() WITHIN GROUP (ORDER BY o.course_slug) AS top_course
      FROM consultant_accounts ca
      LEFT JOIN orders o ON o.consultant_id = ca.id
      WHERE ($1::int IS NULL OR ca.id = $1)
      GROUP BY ca.id, ca.name, ca.is_active
      ORDER BY orders_all DESC
      `,
      [onlyId],
    );
    const performance = rows.map((r: any) => ({
      id: r.id,
      name: r.name,
      isActive: r.is_active,
      ordersAll: Number(r.orders_all),
      orders30d: Number(r.orders_30d),
      revenueJOD: parseFloat(r.revenue_jod),
      revenueUSD: parseFloat(r.revenue_usd),
      conversionRate: Number(r.attempts_all) > 0
        ? Math.round((Number(r.orders_all) / Number(r.attempts_all)) * 100)
        : null,
      topCourse: r.top_course,
    }));
    res.json({ performance });
  } catch (err) {
    logger.error({ err }, "consultants/performance error");
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ── Consultant CRUD (admin only) ───────────────────────────
router.get("/consultants", requireAdmin, async (_req, res) => {
  try {
    const list = await db.select({
      id: consultantAccountsTable.id,
      name: consultantAccountsTable.name,
      email: consultantAccountsTable.email,
      role: consultantAccountsTable.role,
      isActive: consultantAccountsTable.isActive,
      lastLoginAt: consultantAccountsTable.lastLoginAt,
      createdAt: consultantAccountsTable.createdAt,
    }).from(consultantAccountsTable).orderBy(asc(consultantAccountsTable.id));
    res.json({ consultants: list });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

router.post("/consultants", requireAdmin, async (req, res) => {
  try {
    const { name, email, password, role = "consultant" } = req.body as {
      name?: string; email?: string; password?: string; role?: string;
    };
    if (!name || !email || !password) { res.status(400).json({ error: "الاسم والبريد وكلمة المرور مطلوبة" }); return; }
    if (password.length < 8) { res.status(400).json({ error: "كلمة المرور يجب أن تكون 8 أحرف على الأقل" }); return; }
    if (!["admin", "consultant", "sound_engineer"].includes(role)) { res.status(400).json({ error: "دور غير صالح" }); return; }

    const passwordHash = await bcrypt.hash(password, 10);
    const [created] = await db.insert(consultantAccountsTable).values({
      name, email: email.trim().toLowerCase(), passwordHash, role,
    }).returning({ id: consultantAccountsTable.id });
    await logStaffChange(req, created.id, "created", { name, email: email.trim().toLowerCase(), role });
    res.json({ ok: true, id: created.id });
  } catch (err: any) {
    if (err?.code === "23505") { res.status(409).json({ error: "البريد الإلكتروني مستخدم مسبقاً" }); return; }
    logger.error({ err }, "consultants create error");
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

router.put("/consultants/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (!Number.isInteger(id)) { res.status(400).json({ error: "رقم الحساب غير صالح" }); return; }
    const { name, email, password, role, isActive } = req.body as {
      name?: string; email?: string; password?: string; role?: string; isActive?: boolean;
    };
    const [before] = await db.select().from(consultantAccountsTable).where(eq(consultantAccountsTable.id, id)).limit(1);
    if (!before) { res.status(404).json({ error: "الحساب غير موجود" }); return; }
    // Nobody can lock themselves out: no disabling or demoting your own account.
    if (req.session.consultantId === id) {
      if (isActive === false) { res.status(400).json({ error: "لا يمكنك تعطيل حسابك بنفسك" }); return; }
      if (role != null && role !== before.role) { res.status(400).json({ error: "لا يمكنك تغيير دور حسابك بنفسك" }); return; }
    }
    if (name != null && !String(name).trim()) { res.status(400).json({ error: "الاسم مطلوب" }); return; }
    if (email != null && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) { res.status(400).json({ error: "البريد الإلكتروني غير صالح" }); return; }
    const updates: Record<string, any> = { updatedAt: new Date() };
    if (name != null) updates.name = name;
    if (email != null) updates.email = email.trim().toLowerCase();
    if (role != null) {
      if (!["admin", "consultant", "sound_engineer"].includes(role)) { res.status(400).json({ error: "دور غير صالح" }); return; }
      updates.role = role;
    }
    if (isActive != null) updates.isActive = isActive;
    if (password) {
      if (password.length < 8) { res.status(400).json({ error: "كلمة المرور يجب أن تكون 8 أحرف على الأقل" }); return; }
      updates.passwordHash = await bcrypt.hash(password, 10);
    }
    await db.update(consultantAccountsTable).set(updates).where(eq(consultantAccountsTable.id, id));

    const changes: Record<string, unknown> = {};
    if (updates.name != null && updates.name !== before.name) changes.name = { from: before.name, to: updates.name };
    if (updates.email != null && updates.email !== before.email) changes.email = { from: before.email, to: updates.email };
    if (updates.role != null && updates.role !== before.role) changes.role = { from: before.role, to: updates.role };
    if (updates.isActive != null && updates.isActive !== before.isActive) changes.isActive = { from: before.isActive, to: updates.isActive };
    if (updates.passwordHash) changes.password = "changed";
    // A new password or a deactivation signs the account out everywhere.
    if (updates.passwordHash || changes.isActive) {
      await pool.query(`UPDATE consultant_accounts SET session_version = session_version + 1 WHERE id = $1`, [id]);
    }
    if (Object.keys(changes).length) {
      const action = changes.isActive ? (updates.isActive ? "activated" : "deactivated") : changes.role ? "role_changed" : changes.password && Object.keys(changes).length === 1 ? "password_changed" : "updated";
      await logStaffChange(req, id, action, changes);
    }
    res.json({ ok: true });
  } catch (err: any) {
    if (err?.code === "23505") { res.status(409).json({ error: "البريد الإلكتروني مستخدم مسبقاً" }); return; }
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// Staff accounts are never deleted (the DB refuses too) — deactivate instead.
router.delete("/consultants/:id", requireAdmin, (_req, res) => {
  res.status(405).json({ error: "لا يمكن حذف حسابات الفريق. عطّل الحساب بدلاً من ذلك." });
});

// ── GET /admin/consultants/audit — latest staff account changes ──
router.get("/consultants/audit", requireAdmin, async (_req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT a.id, a.account_id AS "accountId", c.name AS "accountName", a.actor, a.action, a.details, a.created_at AS "createdAt"
      FROM staff_audit a LEFT JOIN consultant_accounts c ON c.id = a.account_id
      ORDER BY a.created_at DESC LIMIT 50`);
    res.json({ audit: rows });
  } catch (err) {
    logger.error({ err }, "consultants/audit error");
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ══════════════════════════════════════════════════════════
// Discount codes
// ══════════════════════════════════════════════════════════

router.get("/discount-codes", requireStaff, async (req, res) => {
  try {
    const all = await db.select().from(discountCodesTable).orderBy(desc(discountCodesTable.createdAt));
    // Consultants see their own codes plus the codes customers can use right now — not the admin's old or private ones.
    const now = Date.now();
    const codes = isAdmin(req) ? all : all.filter((c) =>
      c.createdById === req.session.consultantId ||
      (c.isActive && (!c.expiresAt || new Date(c.expiresAt).getTime() > now) && c.createdBy !== "voice-evaluation"));
    res.json({ codes: codes.map((c) => ({ ...c, passwordHash: undefined })) });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

router.post("/discount-codes", requireStaff, async (req, res) => {
  try {
    const { code, type, value, appliesTo = "all", maxUses, expiresAt } = req.body as {
      code?: string; type?: string; value?: number; appliesTo?: string;
      maxUses?: number | null; expiresAt?: string | null;
    };
    if (!code || !type || value == null) { res.status(400).json({ error: "الكود والنوع والقيمة مطلوبة" }); return; }
    if (!["percent", "fixed"].includes(type)) { res.status(400).json({ error: "نوع غير صالح" }); return; }
    const numValue = Number(value);
    if (!Number.isFinite(numValue) || numValue <= 0 || (type === "percent" && numValue > 100)) {
      res.status(400).json({ error: "قيمة غير صالحة" }); return;
    }
    if (maxUses != null && (!Number.isInteger(Number(maxUses)) || Number(maxUses) <= 0)) {
      res.status(400).json({ error: "عدد الاستخدامات غير صالح" }); return;
    }

    // ── Consultant policy: bounded codes only ────────────────
    // Consultants (non-admin) may only create percent codes ≤ 20%,
    // with a required usage cap ≤ 100. Value/type beyond that is admin-only.
    if (!isAdmin(req)) {
      if (type !== "percent" || numValue > 20) {
        res.status(403).json({ error: "المستشار يمكنه إنشاء خصم نسبة مئوية حتى 20% فقط" }); return;
      }
      if (maxUses == null || Number(maxUses) > 100) {
        res.status(403).json({ error: "يجب تحديد عدد استخدامات (حتى 100) لكود المستشار" }); return;
      }
    }

    const createdById = req.session.consultantId ?? null;
    const createdBy = req.session.consultantName ?? "admin";

    const [created] = await db.insert(discountCodesTable).values({
      code: code.trim().toUpperCase(),
      type,
      value: String(numValue),
      appliesTo,
      maxUses: maxUses ?? null,
      expiresAt: parseExpiry(expiresAt),
      createdById,
      createdBy,
    }).returning({ id: discountCodesTable.id });
    await logAdminChange(req, "discount", code.trim().toUpperCase(), "create",
      { type, value: numValue, appliesTo, maxUses: maxUses ?? null, expiresAt: expiresAt ?? null });
    res.json({ ok: true, id: created.id });
  } catch (err: any) {
    if (err?.code === "23505") { res.status(409).json({ error: "هذا الكود موجود مسبقاً" }); return; }
    logger.error({ err }, "discount-codes create error");
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// Update / toggle. Consultants may only toggle codes they created; admin can edit all.
router.put("/discount-codes/:id", requireStaff, async (req, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const [existing] = await db.select().from(discountCodesTable).where(eq(discountCodesTable.id, id)).limit(1);
    if (!existing) { res.status(404).json({ error: "الكود غير موجود" }); return; }

    if (!isAdmin(req) && existing.createdById !== req.session.consultantId) {
      res.status(403).json({ error: "لا يمكنك تعديل كود لم تنشئيه" }); return;
    }

    const { isActive, maxUses, expiresAt, value, type, appliesTo } = req.body as {
      isActive?: boolean; maxUses?: number | null; expiresAt?: string | null;
      value?: number; type?: string; appliesTo?: string;
    };
    const updates: Record<string, any> = { updatedAt: new Date() };
    if (isActive != null) updates.isActive = isActive;
    if (maxUses !== undefined) {
      if (!isAdmin(req) && (maxUses == null || Number(maxUses) > 100)) {
        res.status(403).json({ error: "يجب أن يبقى عدد الاستخدامات محدوداً (حتى 100)" }); return;
      }
      if (maxUses != null && (!Number.isInteger(Number(maxUses)) || Number(maxUses) < 1)) {
        res.status(400).json({ error: "عدد الاستخدامات يجب أن يكون رقماً صحيحاً (1 أو أكثر)، أو فارغاً لغير محدود" }); return;
      }
      updates.maxUses = maxUses == null ? null : Number(maxUses);
    }
    if (expiresAt !== undefined) updates.expiresAt = parseExpiry(expiresAt);
    // Value/type/appliesTo edits are admin-only (base pricing control)
    if (value !== undefined || type !== undefined || appliesTo !== undefined) {
      if (!isAdmin(req)) { res.status(403).json({ error: "تعديل قيمة الكود للمدير فقط" }); return; }
      if (value !== undefined) {
        const numValue = Number(value);
        const effType = type ?? existing.type;
        if (!Number.isFinite(numValue) || numValue <= 0 || (effType === "percent" && numValue > 100)) {
          res.status(400).json({ error: "قيمة غير صالحة" }); return;
        }
        updates.value = String(numValue);
      }
      if (type !== undefined) {
        if (!["percent", "fixed"].includes(type)) { res.status(400).json({ error: "نوع غير صالح" }); return; }
        updates.type = type;
      }
      if (appliesTo !== undefined) updates.appliesTo = appliesTo;
    }
    await db.update(discountCodesTable).set(updates).where(eq(discountCodesTable.id, id));
    const { updatedAt: _u, ...changed } = updates;
    await logAdminChange(req, "discount", existing.code, "update", changed);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// Delete — admin only, and only unused codes
router.delete("/discount-codes/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const [existing] = await db.select().from(discountCodesTable).where(eq(discountCodesTable.id, id)).limit(1);
    if (!existing) { res.status(404).json({ error: "الكود غير موجود" }); return; }
    if (existing.usedCount > 0) {
      res.status(409).json({ error: "لا يمكن حذف كود مستخدَم — عطّليه بدلاً من ذلك" }); return;
    }
    await db.delete(discountCodesTable).where(eq(discountCodesTable.id, id));
    await logAdminChange(req, "discount", existing.code, "delete",
      { type: existing.type, value: existing.value, appliesTo: existing.appliesTo });
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ══════════════════════════════════════════════════════════
// Courses
// ══════════════════════════════════════════════════════════

router.get("/courses", requireStaff, async (_req, res) => {
  try {
    const courses = await db.select().from(coursesTable).orderBy(asc(coursesTable.id));
    res.json({ courses });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

function courseUpdatesFromBody(body: any, adminOnly = false): Record<string, any> {
  const updates: Record<string, any> = {};
  const fields = [
    "nameAr", "level", "status",
    "onsiteEnabled", "onsitePriceJOD", "onsiteHours", "onsiteSessions", "onsiteCapacity",
    "liveEnabled", "livePriceUSD", "liveHours", "liveSessions", "liveCapacity",
    "imageUrl", "shortDescription", "displayOrder", "isFeatured",
  ] as const;
  for (const f of fields) if (body[f] !== undefined) updates[f] = body[f];
  // priceLocked toggle is admin-only
  if (adminOnly && body.priceLocked !== undefined) updates.priceLocked = body.priceLocked;
  return updates;
}

/** Validates the homepage-marketing fields on a course update. Returns an Arabic error message, or null if valid. */
function validateMarketingFields(updates: Record<string, any>): string | null {
  if (updates.imageUrl !== undefined && updates.imageUrl !== null) {
    if (typeof updates.imageUrl !== "string" || !isValidImageUrl(updates.imageUrl)) {
      return "رابط الصورة يجب أن يبدأ بـ https:// أو بـ / لصورة من الموقع";
    }
  }
  if (updates.shortDescription !== undefined && updates.shortDescription !== null) {
    if (typeof updates.shortDescription !== "string" || updates.shortDescription.length > 300) {
      return "الوصف القصير يجب ألّا يتجاوز 300 حرف";
    }
  }
  if (updates.displayOrder !== undefined) {
    if (!Number.isInteger(updates.displayOrder)) return "ترتيب الظهور يجب أن يكون رقماً صحيحاً";
  }
  if (updates.isFeatured !== undefined && typeof updates.isFeatured !== "boolean") {
    return "قيمة الشارة المميّزة غير صالحة";
  }
  return null;
}

router.post("/courses", requireAdmin, async (req, res) => {
  try {
    const { slug, nameAr } = req.body as { slug?: string; nameAr?: string };
    if (!slug || !nameAr) { res.status(400).json({ error: "المعرّف والاسم مطلوبان" }); return; }
    if (!/^[a-z0-9-]+$/.test(slug)) { res.status(400).json({ error: "المعرّف يجب أن يكون أحرفاً إنجليزية صغيرة وأرقاماً وشرطات فقط" }); return; }

    const updates = courseUpdatesFromBody(req.body, isAdmin(req));
    const marketingErr = validateMarketingFields(updates);
    if (marketingErr) { res.status(400).json({ error: marketingErr }); return; }
    // priceLocked defaults to false for new courses; admin can override on create
    const [created] = await db.insert(coursesTable).values({
      slug, nameAr,
      ...updates,
    }).returning({ id: coursesTable.id });
    res.json({ ok: true, id: created.id });
  } catch (err: any) {
    if (err?.code === "23505") { res.status(409).json({ error: "دورة بهذا المعرّف موجودة مسبقاً" }); return; }
    logger.error({ err }, "courses create error");
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

router.put("/courses/:slug", requireAdmin, async (req, res) => {
  try {
    const [existing] = await db.select().from(coursesTable).where(eq(coursesTable.slug, String(req.params.slug))).limit(1);
    if (!existing) { res.status(404).json({ error: "الدورة غير موجودة" }); return; }

    const updates = courseUpdatesFromBody(req.body, isAdmin(req));
    const marketingErr = validateMarketingFields(updates);
    if (marketingErr) { res.status(400).json({ error: marketingErr }); return; }
    // Price edits blocked for consultants on courses with priceLocked=true
    const priceEdit = updates.onsitePriceJOD !== undefined || updates.livePriceUSD !== undefined;
    const priceLocked = (existing as typeof existing & { priceLocked?: boolean }).priceLocked;
    if (!isAdmin(req) && priceEdit && priceLocked) {
      res.status(403).json({ error: "سعر هذه الدورة مقفل — تعديل السعر للمدير فقط" }); return;
    }
    updates.updatedAt = new Date();
    await db.update(coursesTable).set(updates).where(eq(coursesTable.slug, String(req.params.slug)));
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

router.delete("/courses/:slug", requireAdmin, async (req, res) => {
  try {
    const slug = String(req.params.slug);

    const cohortResult = await pool.query(
      `SELECT COUNT(*)::int AS count
       FROM cohorts
       WHERE course_slug = $1 AND is_active = true`,
      [slug],
    );
    if (Number(cohortResult.rows[0]?.count ?? 0) > 0) {
      res.status(409).json({ error: "لا يمكن حذف الدورة — مرتبطة بدفعات فعّالة. احذف الدفعات أو استخدم الأرشفة." });
      return;
    }

    const [existingOrder] = await db
      .select({ id: ordersTable.id })
      .from(ordersTable)
      .where(eq(ordersTable.courseSlug, slug))
      .limit(1);
    if (existingOrder) {
      res.status(409).json({ error: "لا يمكن حذف الدورة — توجد طلبات تسجيل مرتبطة بها. استخدم الأرشفة بدلاً من الحذف." });
      return;
    }

    const holdResult = await pool.query(
      `SELECT COUNT(*)::int AS count
       FROM holds h
       JOIN cohorts c ON c.id = h.cohort_id
       WHERE c.course_slug = $1 AND h.status = 'active'`,
      [slug],
    );
    if (Number(holdResult.rows[0]?.count ?? 0) > 0) {
      res.status(409).json({ error: "لا يمكن حذف الدورة أثناء وجود حجوزات دفع نشطة." });
      return;
    }

    await pool.query(
      `DELETE FROM cohort_seats
       WHERE cohort_id IN (
         SELECT id FROM cohorts WHERE course_slug = $1 AND is_active = false
       )`,
      [slug],
    );
    await pool.query(
      `DELETE FROM cohorts WHERE course_slug = $1 AND is_active = false`,
      [slug],
    );
    await db.delete(coursesTable).where(eq(coursesTable.slug, slug));
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ══════════════════════════════════════════════════════════
// Voice evaluations ("سمّعنا صوتك")
// ══════════════════════════════════════════════════════════

router.get("/voice-evaluations", requireStaff, async (_req, res) => {
  try {
    const evals = await db.select().from(voiceEvaluationsTable).orderBy(desc(voiceEvaluationsTable.submittedAt));
    // Discount state for self-serve submissions (code is live / used / expired).
    const ids = evals.map((e) => e.discountCodeId).filter((x): x is number => x != null);
    const codes = ids.length
      ? (await pool.query(
          `SELECT id, is_active, expires_at, used_count FROM discount_codes WHERE id = ANY($1::int[])`, [ids],
        )).rows as { id: number; is_active: boolean; expires_at: string | null; used_count: number }[]
      : [];
    const byId = new Map(codes.map((c) => [c.id, c]));
    res.json({
      evaluations: evals.map((e) => {
        const d = e.discountCodeId != null ? byId.get(e.discountCodeId) : undefined;
        return {
          ...e,
          hasAudio: Boolean(e.audioKey),
          // Kept only in our storage because the Drive upload failed (or predates Drive).
          driveFailed: Boolean(e.audioKey) && !/drive\.google\.com/.test(e.audioRef ?? ""),
          discount: d ? { active: d.is_active, expiresAt: d.expires_at, used: d.used_count > 0 } : null,
        };
      }),
    });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

router.post("/voice-evaluations", requireStaff, async (req, res) => {
  try {
    const { name, phone, audioRef, reviewer, notes } = req.body as {
      name?: string; phone?: string; audioRef?: string; reviewer?: string; notes?: string;
    };
    if (!name || !phone) { res.status(400).json({ error: "الاسم ورقم الهاتف مطلوبان" }); return; }
    const cleanPhone = normPhone(phone);
    if (cleanPhone.length < 8) { res.status(400).json({ error: "رقم الهاتف غير صالح — اكتبه مع رمز الدولة" }); return; }
    const [created] = await db.insert(voiceEvaluationsTable).values({
      name, phone: cleanPhone, audioRef: audioRef ?? null, reviewer: reviewer ?? null, notes: notes ?? null,
    }).returning({ id: voiceEvaluationsTable.id });
    res.json({ ok: true, id: created.id });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// Short-lived link to the recording in R2 (the admin page sets it as <audio src>).
router.get("/voice-evaluations/:id/audio", requireStaff, async (req, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const [ev] = await db.select({ key: voiceEvaluationsTable.audioKey, mime: voiceEvaluationsTable.audioMime })
      .from(voiceEvaluationsTable).where(eq(voiceEvaluationsTable.id, id));
    if (!ev?.key) { res.status(404).json({ error: "لا يوجد تسجيل محفوظ لهذا الطلب" }); return; }
    res.set("Cache-Control", "no-store").json({ url: await signVoiceAudio(ev.key, ev.mime) });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ── POST /admin/voice-evaluations/:id/retry-drive ─────────
// Sends a recording that is only in our storage to the team's Drive folder.
const DRIVE_FALLBACK_NOTE = "التسجيل محفوظ احتياطياً (تعذّر رفعه إلى الدرايف)";
const AUDIO_EXT: Record<string, string> = {
  "audio/webm": "webm", "audio/ogg": "ogg", "audio/mp4": "m4a", "audio/x-m4a": "m4a",
  "audio/mpeg": "mp3", "audio/wav": "wav", "audio/x-wav": "wav", "audio/aac": "aac",
};
router.post("/voice-evaluations/:id/retry-drive", requireStaff, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) { res.status(400).json({ error: "معرّف غير صالح" }); return; }
  try {
    const { rows: [e] } = await pool.query(
      "SELECT code, name, phone, audio_key, audio_mime, audio_ref FROM voice_evaluations WHERE id = $1", [id]);
    if (!e) { res.status(404).json({ error: "الطلب غير موجود" }); return; }
    if (!e.audio_key) { res.status(400).json({ error: "لا يوجد تسجيل محفوظ لرفعه" }); return; }
    if (/drive\.google\.com/.test(e.audio_ref ?? "")) { res.json({ ok: true, url: e.audio_ref }); return; }
    const mime = String(e.audio_mime ?? "audio/webm").split(";")[0].trim();
    const ext = AUDIO_EXT[mime] ?? "webm";
    try {
      const buf = await readVoiceAudio(e.audio_key);
      const drive = await uploadVoiceToDrive(buf, mime, voiceFileName(e.code ?? `KS-VC-${id}`, { name: e.name, phone: e.phone }, ext));
      await pool.query(
        `UPDATE voice_evaluations
            SET audio_ref = $1,
                notes = NULLIF(btrim(replace(COALESCE(notes, ''), $3, ''), ' ·'), '')
          WHERE id = $2`, [drive.url, id, DRIVE_FALLBACK_NOTE]);
      res.json({ ok: true, url: drive.url });
    } catch (err) {
      logger.warn({ err, id }, "voice-evaluation: Drive retry failed");
      res.status(502).json({ error: "تعذّر الرفع إلى الدرايف الآن — التسجيل ما زال محفوظاً عندنا، جرّب لاحقاً" });
    }
  } catch (err) {
    logger.error({ err }, "retry-drive error");
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

router.put("/voice-evaluations/:id", requireStaff, async (req, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const { status, reviewer, notes, audioRef } = req.body as {
      status?: string; reviewer?: string; notes?: string; audioRef?: string;
    };
    const updates: Record<string, any> = { updatedAt: new Date() };
    if (status != null) {
      if (!["pending", "reviewed", "accepted", "rejected"].includes(status)) {
        res.status(400).json({ error: "حالة غير صالحة" }); return;
      }
      updates.status = status;
    }
    if (reviewer !== undefined) updates.reviewer = reviewer;
    if (notes !== undefined) updates.notes = notes;
    if (audioRef !== undefined) updates.audioRef = audioRef;
    await db.update(voiceEvaluationsTable).set(updates).where(eq(voiceEvaluationsTable.id, id));
    // Report sent → the submission's 20% Basics code goes live for 7 days (first time only).
    const activated = status === "reviewed" || status === "accepted"
      ? await activateVoiceDiscount(id)
      : null;
    res.json({ ok: true, ...(activated ? { discountActivated: { code: activated.code, expiresAt: activated.expiresAt } } : {}) });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ══════════════════════════════════════════════════════════
// Instagram leads (admin only)
// ══════════════════════════════════════════════════════════

router.get("/instagram-leads", requireAdmin, async (_req, res) => {
  try {
    const leads = await db.select().from(instagramLeadsTable).orderBy(desc(instagramLeadsTable.createdAt));
    res.json({ leads });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

router.post("/instagram-leads", requireAdmin, async (req, res) => {
  try {
    const { campaignName, carouselRef, keywords, leadCount, conversionCount, notes, campaignDate } = req.body as {
      campaignName?: string; carouselRef?: string; keywords?: string;
      leadCount?: number; conversionCount?: number; notes?: string; campaignDate?: string;
    };
    if (!campaignName) { res.status(400).json({ error: "اسم الحملة مطلوب" }); return; }
    const [created] = await db.insert(instagramLeadsTable).values({
      campaignName,
      carouselRef: carouselRef ?? null,
      keywords: keywords ?? null,
      leadCount: leadCount ?? 0,
      conversionCount: conversionCount ?? 0,
      notes: notes ?? null,
      campaignDate: campaignDate ?? null,
    }).returning({ id: instagramLeadsTable.id });
    res.json({ ok: true, id: created.id });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

router.put("/instagram-leads/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const { campaignName, carouselRef, keywords, leadCount, conversionCount, notes, campaignDate } = req.body as Record<string, any>;
    const updates: Record<string, any> = { updatedAt: new Date() };
    if (campaignName !== undefined) updates.campaignName = campaignName;
    if (carouselRef !== undefined) updates.carouselRef = carouselRef;
    if (keywords !== undefined) updates.keywords = keywords;
    if (leadCount !== undefined) updates.leadCount = leadCount;
    if (conversionCount !== undefined) updates.conversionCount = conversionCount;
    if (notes !== undefined) updates.notes = notes;
    if (campaignDate !== undefined) updates.campaignDate = campaignDate;
    await db.update(instagramLeadsTable).set(updates).where(eq(instagramLeadsTable.id, id));
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ══════════════════════════════════════════════════════════
// Subscribers (distinct persons derived from orders) — admin only
// ══════════════════════════════════════════════════════════

router.get("/subscribers", requireAdmin, async (_req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        COALESCE(NULLIF(email, ''), 'بدون بريد — ' || phone) AS person_key,
        MAX(email)      AS email,
        MAX(first_name) AS first_name,
        MAX(last_name)  AS last_name,
        MAX(phone)      AS phone,
        MAX(country)    AS country,
        ARRAY_AGG(DISTINCT course_slug) AS courses,
        COUNT(*)        AS order_count,
        COALESCE(SUM(paid_jod) FILTER (WHERE status <> 'refunded'), 0) AS total_paid_jod,
        COALESCE(SUM(charged_usd) FILTER (WHERE status <> 'refunded' AND total_jod = 0), 0) AS total_paid_usd,
        MAX(created_at) AS last_order_at
      FROM orders
      WHERE status NOT IN ('pending','cancelled') AND is_test = false
      GROUP BY person_key
      ORDER BY last_order_at DESC
    `);
    res.json({
      subscribers: rows.map((r: any) => ({
        email:        r.email,
        firstName:    r.first_name,
        lastName:     r.last_name,
        phone:        r.phone,
        country:      r.country,
        courses:      r.courses,
        orderCount:   Number(r.order_count),
        totalPaidJOD: parseFloat(r.total_paid_jod),
        totalPaidUSD: parseFloat(r.total_paid_usd),
        lastOrderAt:  r.last_order_at,
      })),
    });
  } catch (err) {
    logger.error({ err }, "subscribers error");
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ── GET /admin/subscribers/orders?email=… — order history for one person ──
router.get("/subscribers/orders", requireAdmin, async (req, res) => {
  try {
    const { email, phone } = req.query as { email?: string; phone?: string };
    if (!email && !phone) { res.status(400).json({ error: "email أو phone مطلوب" }); return; }
    const { rows } = await pool.query(
      `SELECT id, course_slug, mode, plan, total_jod, paid_jod, remaining_jod, status, created_at
       FROM orders
       WHERE ($1::text IS NOT NULL AND email = $1) OR ($2::text IS NOT NULL AND phone = $2)
       ORDER BY created_at DESC`,
      [email ?? null, phone ?? null],
    );
    res.json({ orders: rows });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ══════════════════════════════════════════════════════════
// Dues — admin only
// ══════════════════════════════════════════════════════════

router.get("/dues", requireAdmin, async (_req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT o.id, o.first_name, o.last_name, o.phone, o.email, o.course_slug, o.cohort_id,
             o.total_jod, o.paid_jod, o.remaining_jod, o.status, o.created_at,
             CASE WHEN o.total_jod = 0 AND o.total_usd > 0 THEN o.total_usd ELSE 0 END AS total_usd,
             CASE WHEN o.total_jod = 0 AND o.total_usd > 0 THEN o.charged_usd ELSE 0 END AS paid_usd,
             CASE WHEN o.total_jod = 0 AND o.total_usd > 0 THEN GREATEST(o.total_usd - o.charged_usd, 0) ELSE 0 END AS remaining_usd,
             (SELECT MIN(i.due_at) FROM installments i
               WHERE i.order_id = o.id AND i.paid_at IS NULL) AS next_due_at,
             (SELECT json_agg(json_build_object(
                 'seq', i.seq, 'amountJod', i.amount_jod, 'method', i.method,
                 'paidAt', i.paid_at, 'dueAt', i.due_at
               ) ORDER BY i.seq)
              FROM installments i WHERE i.order_id = o.id) AS installments
      FROM orders o
      WHERE (o.remaining_jod > 0 OR (o.total_jod = 0 AND o.total_usd > 0 AND o.total_usd > o.charged_usd))
        AND o.status IN ('deposit_paid','partially_paid') AND o.is_test = false
      ORDER BY next_due_at ASC NULLS LAST, o.created_at ASC
    `);
    res.json({ dues: rows });
  } catch (err) {
    logger.error({ err }, "dues error");
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

export default router;
