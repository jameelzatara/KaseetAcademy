import { Router } from "express";
import bcrypt from "bcryptjs";
import { createHash, timingSafeEqual } from "node:crypto";
import { db, pool, ordersTable, installmentsTable, cohortSeatsTable } from "@workspace/db";
import { eq, desc, sql, and, gt, lt, gte } from "drizzle-orm";
import { notifyOrderCompleted } from "../lib/whatsapp.js";
import { sendOrderConfirmation, sendOrderConfirmationForStoredOrder } from "../lib/email.js";
import { requireAdmin, requireStaff, ownerSessionKey } from "../middlewares/adminAuth.js";
import { isLoginLocked, recordLoginFailure, clearLoginFailures, LOCKED_MESSAGE } from "../middlewares/loginLimiter.js";
import { fetchAndStoreRates, getLatestRates } from "../lib/ratesFetcher.js";

const router = Router();

declare module "express-session" {
  interface SessionData { isAdmin?: boolean; }
}

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
if (!ADMIN_PASSWORD) {
  throw new Error("ADMIN_PASSWORD environment variable is required — set it in the hosting environment (Render).");
}

// ── POST /admin/login ──────────────────────────────────────
router.post("/login", async (req, res) => {
  const { password } = req.body as { password: string };
  if (typeof password !== "string" || !password || password.length > 1024) { res.status(400).json({ error: "كلمة المرور مطلوبة" }); return; }
  const keys = [`owner:${req.ip ?? "unknown"}`];
  if (isLoginLocked(keys)) { res.status(429).json({ error: LOCKED_MESSAGE }); return; }

  const valid = ADMIN_PASSWORD.startsWith("$2")
    ? await bcrypt.compare(password, ADMIN_PASSWORD)
    : timingSafeEqual(createHash("sha256").update(password).digest(), createHash("sha256").update(ADMIN_PASSWORD).digest());

  if (!valid) { recordLoginFailure(keys); res.status(401).json({ error: "كلمة المرور غير صحيحة" }); return; }
  clearLoginFailures(keys);
  await new Promise<void>((resolve, reject) =>
    req.session.regenerate(err => err ? reject(err) : resolve()));
  req.session.isAdmin = true;
  req.session.ownerKey = ownerSessionKey();
  res.json({ ok: true });
});

// ── POST /admin/logout ─────────────────────────────────────
router.post("/logout", (req, res) => {
  req.session.isAdmin = false;
  res.json({ ok: true });
});

// ── Middleware (shared with adminSections) ─────────────────
// requireStaff scopes consultants to their own referrals in the routes below.

// ── GET /admin/kpi ─────────────────────────────────────────
// 5 indicators per spec §09-1
router.get("/kpi", requireAdmin, async (req, res) => {
  try {
    // 1. Revenue collected this month (SUM of paid installments this month)
    const revThisMonth = await pool.query(`
      SELECT COALESCE(SUM(i.amount_jod), 0) AS total
      FROM installments i
      WHERE i.paid_at IS NOT NULL
        AND date_trunc('month', i.paid_at) = date_trunc('month', NOW())
    `);
    // Last month for delta
    const revLastMonth = await pool.query(`
      SELECT COALESCE(SUM(i.amount_jod), 0) AS total
      FROM installments i
      WHERE i.paid_at IS NOT NULL
        AND date_trunc('month', i.paid_at) = date_trunc('month', NOW() - INTERVAL '1 month')
    `);
    const revThis = parseFloat(revThisMonth.rows[0].total);
    const revLast = parseFloat(revLastMonth.rows[0].total);
    const revDelta = revLast > 0 ? Math.round(((revThis - revLast) / revLast) * 100) : null;

    // 2. Total outstanding dues (remaining_jod on active orders)
    const dues = await pool.query(`
      SELECT COALESCE(SUM(remaining_jod), 0) AS total, COUNT(*) AS count
      FROM orders
      WHERE status IN ('deposit_paid','partially_paid')
        AND remaining_jod > 0
    `);

    // 3. Seats available in cohorts starting within 14 days
    const upcomingSeats = await pool.query(`
      SELECT cs.cohort_id,
             cs.capacity - cs.enrolled AS available
      FROM cohort_seats cs
      WHERE cs.is_open = true
        AND cs.capacity > cs.enrolled
    `);
    // We'd need to cross-reference with cohorts.json for dates —
    // return raw seat rows and let frontend merge with static data
    const seatRows: { cohortId: number; available: number }[] =
      upcomingSeats.rows.map((r: any) => ({
        cohortId: Number(r.cohort_id),
        available: Number(r.available),
      }));

    // 4. New orders in last 7 days
    const newOrders7 = await pool.query(`
      SELECT COUNT(*) AS count FROM orders
      WHERE created_at >= NOW() - INTERVAL '7 days'
        AND status NOT IN ('pending','cancelled','refunded')
    `);
    const newOrders14 = await pool.query(`
      SELECT COUNT(*) AS count FROM orders
      WHERE created_at >= NOW() - INTERVAL '14 days'
        AND created_at < NOW() - INTERVAL '7 days'
        AND status NOT IN ('pending','cancelled','refunded')
    `);
    const orders7  = parseInt(newOrders7.rows[0].count, 10);
    const orders14 = parseInt(newOrders14.rows[0].count, 10);

    // 5. Installment completion rate (deposit payers who cleared remaining)
    const completion = await pool.query(`
      SELECT
        COUNT(*) FILTER (WHERE plan = 'deposit') AS total_deposit,
        COUNT(*) FILTER (WHERE plan = 'deposit' AND status = 'completed') AS completed_deposit
      FROM orders
      WHERE status NOT IN ('pending','cancelled','refunded')
    `);
    const totalDep     = parseInt(completion.rows[0].total_deposit, 10);
    const completedDep = parseInt(completion.rows[0].completed_deposit, 10);
    const completionPct = totalDep > 0 ? Math.round((completedDep / totalDep) * 100) : null;

    // Last period completion for delta
    const compLast = await pool.query(`
      SELECT
        COUNT(*) FILTER (WHERE plan = 'deposit' AND created_at < NOW() - INTERVAL '30 days') AS total,
        COUNT(*) FILTER (WHERE plan = 'deposit' AND status = 'completed'
          AND created_at < NOW() - INTERVAL '30 days') AS completed
      FROM orders
      WHERE status NOT IN ('pending','cancelled','refunded')
    `);
    const totalL = parseInt(compLast.rows[0].total, 10);
    const compL  = parseInt(compLast.rows[0].completed, 10);
    const completionPctLast = totalL > 0 ? Math.round((compL / totalL) * 100) : null;

    res.json({
      revenue: {
        thisMonth: revThis,
        lastMonth: revLast,
        delta:     revDelta,          // % change, null if no prior data
      },
      dues: {
        total:   parseFloat(dues.rows[0].total),
        count:   parseInt(dues.rows[0].count, 10),
      },
      seats: seatRows,                // merge with cohorts.json on frontend
      newOrders: {
        last7:    orders7,
        last14:   orders14,
        delta:    orders14 > 0 ? orders7 - orders14 : null, // absolute change
      },
      completion: {
        pct:      completionPct,
        pctLast:  completionPctLast,
        delta:    completionPct != null && completionPctLast != null
                    ? completionPct - completionPctLast
                    : null,
      },
    });
  } catch (err) {
    console.error("admin/kpi error", err);
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ── GET /admin/orders ──────────────────────────────────────
router.get("/orders", requireStaff, async (req, res) => {
  try {
    const { status, cohortId, hasDues } = req.query as {
      status?: string;
      cohortId?: string;
      hasDues?: string;
    };

    let orders = await db
      .select()
      .from(ordersTable)
      .orderBy(desc(ordersTable.createdAt))
      .limit(200);

    // Consultants see only orders they referred
    if (!req.session?.isAdmin && req.session?.consultantId) {
      orders = orders.filter((o) => o.consultantId === req.session!.consultantId);
    }

    if (status)    orders = orders.filter((o) => o.status === status);
    if (cohortId)  orders = orders.filter((o) => o.cohortId === parseInt(cohortId, 10));
    if (hasDues === "1") orders = orders.filter((o) => (o.remainingJOD ?? 0) > 0);

    res.json({ orders });
  } catch (err) {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ── GET /admin/orders/:id ─────────────────────────────────
router.get("/orders/:id", requireStaff, async (req, res) => {
  try {
    const orderIdParam = String(req.params.id);
      const [order] = await db
        .select()
        .from(ordersTable)
        .where(eq(ordersTable.id, orderIdParam))
        .limit(1);

    if (!order) { res.status(404).json({ error: "الطلب غير موجود" }); return; }

    // Consultants may only open orders they referred
    if (!req.session?.isAdmin && req.session?.consultantId
        && order.consultantId !== req.session.consultantId) {
      res.status(403).json({ error: "غير مصرّح" }); return;
    }

    // Also fetch relational installments
    const insts = await db
      .select()
      .from(installmentsTable)
      .where(eq(installmentsTable.orderId, orderIdParam))
      .orderBy(installmentsTable.seq);

    res.json({ order, installments: insts });
  } catch (err) {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ── POST /admin/orders/:id/payment ────────────────────────
// Records a manual installment payment.
// Updates both: relational installments table + orders JSONB (for backward compat).
router.post("/orders/:id/payment", requireAdmin, async (req, res) => {
  try {
    const { seq, method, reference, amountUSD } = req.body as {
      seq: 1 | 2 | 3;
      method: "bank_transfer" | "cash";
      reference?: string;
      amountUSD?: number;
    };
    if (method !== "bank_transfer" && method !== "cash") { res.status(400).json({ error: "طريقة الدفع غير صالحة" }); return; }

    const recordedBy = req.session.consultantName ?? "المدير";
    const now        = new Date();

    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      // Fetch order
      const { rows: orderRows } = await client.query(
        "SELECT * FROM orders WHERE id = $1 FOR UPDATE",
        [req.params.id],
      );
      if (!orderRows.length) {
        await client.query("ROLLBACK");
        res.status(404).json({ error: "الطلب غير موجود" });
        return;
      }
      const order = orderRows[0];

      // Dollar-priced order (no JOD total): add the amount received to what was charged.
      if (Number(order.total_jod) === 0 && Number(order.total_usd) > 0) {
        const totalUSD = Number(order.total_usd);
        const paidBefore = Number(order.charged_usd ?? 0);
        const remainingBefore = Math.max(0, Math.round((totalUSD - paidBefore) * 100) / 100);
        const amount = Number(amountUSD);
        if (remainingBefore <= 0) { await client.query("ROLLBACK"); res.status(400).json({ error: "الطلب مسدّد بالكامل" }); return; }
        if (!Number.isFinite(amount) || amount <= 0) { await client.query("ROLLBACK"); res.status(400).json({ error: "أدخل المبلغ المستلم بالدولار" }); return; }
        if (amount > remainingBefore + 0.001) {
          await client.query("ROLLBACK");
          res.status(400).json({ error: `المبلغ أكبر من المتبقّي ($${remainingBefore})` });
          return;
        }
        const paidAfter = Math.round((paidBefore + amount) * 100) / 100;
        const remainingAfter = Math.max(0, Math.round((totalUSD - paidAfter) * 100) / 100);
        const statusAfter = remainingAfter <= 0 ? "paid_full" : "partially_paid";
        // Keep a trail: mark the first unpaid instalment row, or add one.
        const { rows: openRows } = await client.query(
          "SELECT id FROM installments WHERE order_id = $1 AND paid_at IS NULL ORDER BY seq LIMIT 1", [req.params.id]);
        const note = `$${amount}${reference ? ` · ${reference}` : ""}`;
        if (openRows.length) {
          await client.query("UPDATE installments SET paid_at = $1, method = $2, reference = $3, recorded_by = $4 WHERE id = $5",
            [now, method, note, recordedBy, openRows[0].id]);
        } else {
          await client.query(`INSERT INTO installments (order_id, seq, amount_jod, method, paid_at, reference, recorded_by)
            VALUES ($1, COALESCE((SELECT MAX(seq) FROM installments WHERE order_id = $1), 0) + 1, 0, $2, $3, $4, $5)`,
            [req.params.id, method, now, note, recordedBy]);
        }
        await client.query("UPDATE orders SET charged_usd = $1, status = $2, updated_at = $3 WHERE id = $4",
          [paidAfter, statusAfter, now, req.params.id]);
        await client.query("COMMIT");
        res.json({ ok: true, status: statusAfter, paidUSD: paidAfter, remainingUSD: remainingAfter });
        return;
      }

      if (order.remaining_jod <= 0) {
        await client.query("ROLLBACK");
        res.status(400).json({ error: "الطلب مسدّد بالكامل" });
        return;
      }

      // Update relational installments
      await client.query(`
        UPDATE installments
        SET paid_at = $1, method = $2, reference = $3, recorded_by = $4
        WHERE order_id = $5 AND seq = $6 AND paid_at IS NULL
      `, [now, method, reference ?? null, recordedBy, req.params.id, seq]);

      // Recompute paid/remaining from relational table (spec: derived, not manual)
      const { rows: instRows } = await client.query(
        "SELECT amount_jod, paid_at FROM installments WHERE order_id = $1",
        [req.params.id],
      );
      const paidJOD = instRows
        .filter((i: any) => i.paid_at !== null)
        .reduce((s: number, i: any) => s + parseFloat(i.amount_jod), 0);
      const remainingJOD = order.total_jod - paidJOD;

      const paidCount = instRows.filter((i: any) => i.paid_at !== null).length;
      const newStatus =
        remainingJOD <= 0     ? "paid_full" :
        paidCount === 1       ? "deposit_paid" :
                                "partially_paid";

      // Update order
      await client.query(`
        UPDATE orders
        SET paid_jod = $1, remaining_jod = $2, status = $3, updated_at = $4
        WHERE id = $5
      `, [paidJOD, remainingJOD, newStatus, now, req.params.id]);

      // Also update JSONB installments for backward compat
      const { rows: allInsts } = await client.query(
        "SELECT seq, amount_jod, method, paid_at, reference, recorded_by FROM installments WHERE order_id = $1 ORDER BY seq",
        [req.params.id],
      );
      const jsonbInsts = allInsts.map((i: any) => ({
        seq:        i.seq,
        amountJOD:  parseFloat(i.amount_jod),
        method:     i.method,
        paidAt:     i.paid_at ? new Date(i.paid_at).toISOString() : null,
        reference:  i.reference,
        recordedBy: i.recorded_by,
      }));
      await client.query(
        "UPDATE orders SET installments = $1::jsonb WHERE id = $2",
        [JSON.stringify(jsonbInsts), req.params.id],
      );

      await client.query("COMMIT");
      res.json({ ok: true, status: newStatus, paidJOD, remainingJOD });
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    console.error("admin/payment error", err);
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ── POST /admin/orders/:id/resend-email ───────────────────
// يُعيد إرسال بريد التأكيد لطلب موجود يدوياً من لوحة التحكم
router.post("/orders/:id/resend-email", requireAdmin, async (req, res) => {
  try {
    const orderId = String(req.params.id);
    const [order] = await db
      .select()
      .from(ordersTable)
      .where(eq(ordersTable.id, orderId))
      .limit(1);

    if (!order) { res.status(404).json({ error: "الطلب غير موجود" }); return; }

    const result = await sendOrderConfirmationForStoredOrder(order);

    if (result.ok) {
      res.json({ ok: true, messageId: result.id });
    } else if (result.skipped) {
      res.status(400).json({ error: "لا يوجد بريد إلكتروني لهذا الطلب" });
    } else {
      res.status(500).json({ error: result.error ?? "فشل الإرسال" });
    }
  } catch (err) {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ── POST /admin/orders/:id/status ─────────────────────────
// Cancel/update order status — no DELETE ever.
// Cancelling/refunding releases the order's cohort seat (enrolled - 1);
// reversing a cancellation/refund back to an active status re-reserves it.
const HOLDS_SEAT = new Set(["deposit_paid", "partially_paid", "paid_full", "completed"]);
router.post("/orders/:id/status", requireAdmin, async (req, res) => {
  const { status, notes } = req.body as { status: string; notes?: string };
  const allowed = ["cancelled", "refunded", "completed", "paid_full", "partially_paid", "deposit_paid"];
  if (!allowed.includes(status)) {
    res.status(400).json({ error: "حالة غير صالحة" });
    return;
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const { rows } = await client.query(
      "SELECT status, cohort_id, total_jod, remaining_jod, total_usd, charged_usd FROM orders WHERE id = $1 FOR UPDATE",
      [req.params.id],
    );
    if (!rows.length) {
      await client.query("ROLLBACK");
      res.status(404).json({ error: "الطلب غير موجود" });
      return;
    }
    const { status: oldStatus, cohort_id: cohortId } = rows[0];
    const owesJOD = Number(rows[0].remaining_jod ?? 0);
    const owesUSD = Number(rows[0].total_jod) === 0 ? Math.max(0, Number(rows[0].total_usd ?? 0) - Number(rows[0].charged_usd ?? 0)) : 0;
    if ((status === "paid_full" || status === "completed") && (owesJOD > 0 || owesUSD > 0)) {
      await client.query("ROLLBACK");
      res.status(400).json({ error: `لا يمكن اعتباره مدفوعاً وعليه ${owesJOD > 0 ? `${owesJOD} د.أ` : `$${owesUSD}`} — سجّل الدفعة أولاً` });
      return;
    }

    await client.query(
      "UPDATE orders SET status = $1, notes = COALESCE($2, notes), updated_at = NOW() WHERE id = $3",
      [status, notes ?? null, req.params.id],
    );

    const wasHolding = HOLDS_SEAT.has(oldStatus);
    const isHolding  = HOLDS_SEAT.has(status);
    if (wasHolding && !isHolding) {
      // Cancelling/refunding an order that held a seat — free it.
      await client.query(
        "UPDATE cohort_seats SET enrolled = GREATEST(enrolled - 1, 0), updated_at = NOW() WHERE cohort_id = $1",
        [cohortId],
      );
    } else if (!wasHolding && isHolding) {
      // Reactivating (or confirming a pending/overbooked order) — take a seat.
      await client.query(
        "UPDATE cohort_seats SET enrolled = enrolled + 1, updated_at = NOW() WHERE cohort_id = $1",
        [cohortId],
      );
    }

    await client.query("COMMIT");
    res.json({ ok: true });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("admin/order-status error", err);
    res.status(500).json({ error: "خطأ في الخادم" });
  } finally {
    client.release();
  }
});

// ── GET /admin/cohorts ─────────────────────────────────────
// Staff-viewable (consultants can see seats; toggling is admin-only below)
router.get("/cohorts", requireStaff, async (req, res) => {
  try {
    const { rows } = await pool.query<{
      cohortId: number; capacity: number; enrolled: number; isOpen: boolean;
      courseSlug: string; level: "beginner" | "advanced"; mode: "onsite" | "live";
      trainer: string; start: string; end: string; days: string; timeAr: string | null; time24: string | null;
      platform: string; status: "open" | "running"; updatedAt: string | null;
    }>(`
      SELECT s.cohort_id AS "cohortId", s.capacity, s.enrolled, s.is_open AS "isOpen",
             c.course_slug AS "courseSlug", c.level, c.mode, c.trainer_name AS trainer,
             to_char(c.start_date, 'YYYY-MM-DD') AS start,
             to_char(c.end_date, 'YYYY-MM-DD') AS "end",
             c.days_ar AS days, c.time_24 AS "time24", c.time_ar AS "timeAr", c.platform,
             CASE WHEN c.start_date <= CURRENT_DATE THEN 'running' ELSE 'open' END AS status,
             s.updated_at AS "updatedAt"
      FROM cohort_seats s
      JOIN cohorts c ON c.id = s.cohort_id
      WHERE c.is_active = true
      ORDER BY c.start_date ASC, s.cohort_id ASC
    `);
    const seats = rows.map((seat) => ({
      ...seat,
      cohortId: Number(seat.cohortId),
      capacity: Number(seat.capacity),
      enrolled: Number(seat.enrolled),
    }));
    res.json({ seats });
  } catch (err) {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

type CohortAdminInput = {
  courseSlug: string;
  level: "beginner" | "advanced";
  mode: "onsite" | "live";
  trainer: string;
  start: string;
  end: string;
  days: string;
  time24: string | null;
  timeAr: string | null;
  platform: string;
  capacity: number;
  enrolled: number;
  isOpen: boolean;
};

function parseCohortAdminInput(body: unknown): { value?: CohortAdminInput; error?: string } {
  const raw = (body ?? {}) as Record<string, unknown>;
  const text = (key: string) => typeof raw[key] === "string" ? raw[key].trim() : "";
  const nullableText = (key: string) => {
    const value = text(key);
    return value || null;
  };
  const courseSlug = text("courseSlug");
  const level = raw.level;
  const mode = raw.mode;
  const trainer = text("trainer");
  const start = text("start");
  const end = text("end");
  const days = text("days");
  const platform = text("platform");
  const capacity = raw.capacity;
  const enrolled = raw.enrolled ?? 0;
  const isOpen = raw.isOpen ?? true;
  const validDate = (value: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(courseSlug)) {
    return { error: "اختاري دورة صحيحة" };
  }
  if (level !== "beginner" && level !== "advanced") {
    return { error: "المستوى غير صحيح" };
  }
  if (mode !== "onsite" && mode !== "live") {
    return { error: "نمط الدفعة غير صحيح" };
  }
  if (!trainer || !days || !platform) {
    return { error: "اسم المدرب والأيام والمنصة حقول مطلوبة" };
  }
  if (!validDate(start) || !validDate(end) || start > end) {
    return { error: "تاريخا البداية والنهاية غير صحيحين" };
  }
  if (!Number.isInteger(capacity) || (capacity as number) < 1) {
    return { error: "السعة يجب أن تكون رقماً صحيحاً أكبر من صفر" };
  }
  if (!Number.isInteger(enrolled) || (enrolled as number) < 0 || (enrolled as number) > (capacity as number)) {
    return { error: "عدد المسجّلين يجب أن يكون بين صفر والسعة الكلية" };
  }
  if (typeof isOpen !== "boolean") {
    return { error: "حالة التسجيل غير صحيحة" };
  }

  return {
    value: {
      courseSlug,
      level,
      mode,
      trainer,
      start,
      end,
      days,
      time24: nullableText("time24"),
      timeAr: nullableText("timeAr"),
      platform,
      capacity: capacity as number,
      enrolled: enrolled as number,
      isOpen,
    },
  };
}

async function validateCohortCourseMode(
  client: any,
  courseSlug: string,
  mode: "onsite" | "live",
): Promise<string | null> {
  const result = await client.query(
    `SELECT onsite_enabled, live_enabled
     FROM courses
     WHERE slug = $1 AND status != 'archived'`,
    [courseSlug],
  );
  const course = result.rows[0] as {
    onsite_enabled: boolean;
    live_enabled: boolean;
  } | undefined;
  if (!course) return "الدورة غير موجودة أو مؤرشفة";
  if (mode === "onsite" && !course.onsite_enabled) return "النمط الحضوري غير مفعّل لهذه الدورة";
  if (mode === "live" && !course.live_enabled) return "نمط البث المباشر غير مفعّل لهذه الدورة";
  return null;
}

// ── POST /admin/cohorts ────────────────────────────────────
// Creates schedule metadata and its seat counter atomically.
router.post("/cohorts", requireStaff, async (req, res) => {
  const parsed = parseCohortAdminInput(req.body);
  if (!parsed.value) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  const input = parsed.value;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const courseError = await validateCohortCourseMode(client, input.courseSlug, input.mode);
    if (courseError) {
      await client.query("ROLLBACK");
      res.status(400).json({ error: courseError });
      return;
    }
    const idResult = await client.query<{ id: number }>(
      `SELECT nextval('cohorts_id_seq')::int AS id`,
    );
    const cohortId = Number(idResult.rows[0].id);
    await client.query(
      `INSERT INTO cohorts (
         id, course_slug, is_active, level, mode, trainer_name,
         start_date, end_date, days_ar, time_24, time_ar, platform
       ) VALUES ($1,$2,true,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        cohortId, input.courseSlug, input.level, input.mode, input.trainer,
        input.start, input.end, input.days, input.time24, input.timeAr, input.platform,
      ],
    );
    await client.query(
      `INSERT INTO cohort_seats (cohort_id, capacity, enrolled, is_open)
       VALUES ($1,$2,$3,$4)`,
      [cohortId, input.capacity, input.enrolled, input.isOpen],
    );
    await client.query("COMMIT");
    res.status(201).json({ ok: true, cohortId });
  } catch {
    await client.query("ROLLBACK");
    res.status(500).json({ error: "تعذّر إنشاء الدفعة" });
  } finally {
    client.release();
  }
});

// ── PUT /admin/cohorts/:id ─────────────────────────────────
// Updates the schedule and seat settings in one transaction.
router.put("/cohorts/:id", requireStaff, async (req, res) => {
  const cohortId = Number(req.params.id);
  if (!Number.isInteger(cohortId) || cohortId < 1) {
    res.status(400).json({ error: "رقم الدفعة غير صحيح" });
    return;
  }
  const parsed = parseCohortAdminInput(req.body);
  if (!parsed.value) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  const input = parsed.value;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const existing = await client.query<{ course_slug: string }>(
      `SELECT course_slug FROM cohorts WHERE id = $1 AND is_active = true FOR UPDATE`,
      [cohortId],
    );
    if (!existing.rows[0]) {
      await client.query("ROLLBACK");
      res.status(404).json({ error: "الدفعة غير موجودة" });
      return;
    }
    if (existing.rows[0].course_slug !== input.courseSlug) {
      const orderResult = await client.query(
        `SELECT 1 FROM orders WHERE cohort_id = $1 LIMIT 1`,
        [cohortId],
      );
      if (orderResult.rowCount) {
        await client.query("ROLLBACK");
        res.status(409).json({ error: "لا يمكن نقل دفعة مرتبطة بطلبات إلى دورة أخرى" });
        return;
      }
    }
    const courseError = await validateCohortCourseMode(client, input.courseSlug, input.mode);
    if (courseError) {
      await client.query("ROLLBACK");
      res.status(400).json({ error: courseError });
      return;
    }
    await client.query(
      `UPDATE cohorts SET
         course_slug = $2, level = $3, mode = $4, trainer_name = $5,
         start_date = $6, end_date = $7, days_ar = $8, time_24 = $9,
         time_ar = $10, platform = $11, updated_at = NOW()
       WHERE id = $1`,
      [
        cohortId, input.courseSlug, input.level, input.mode, input.trainer,
        input.start, input.end, input.days, input.time24, input.timeAr, input.platform,
      ],
    );
    await client.query(
      `UPDATE cohort_seats
       SET capacity = $2, enrolled = $3, is_open = $4, updated_at = NOW()
       WHERE cohort_id = $1`,
      [cohortId, input.capacity, input.enrolled, input.isOpen],
    );
    await client.query("COMMIT");
    res.json({ ok: true });
  } catch {
    await client.query("ROLLBACK");
    res.status(500).json({ error: "تعذّر تحديث الدفعة" });
  } finally {
    client.release();
  }
});

// ── DELETE /admin/cohorts/:id ──────────────────────────────
// Soft-delete keeps a tombstone so startup seeding cannot recreate a removed
// published cohort, while immediately hiding it from admin/public schedules.
router.delete("/cohorts/:id", requireStaff, async (req, res) => {
  const cohortId = Number(req.params.id);
  if (!Number.isInteger(cohortId) || cohortId < 1) {
    res.status(400).json({ error: "رقم الدفعة غير صحيح" });
    return;
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // A cohort with paying students can't disappear from the panel by accident.
    const { rows: held } = await client.query(
      `SELECT COUNT(*)::int AS n FROM orders
       WHERE cohort_id = $1 AND status IN ('deposit_paid','partially_paid','paid_full','completed','overbooked','pending')`,
      [cohortId],
    );
    if (held[0].n > 0) {
      await client.query("ROLLBACK");
      res.status(409).json({ error: `لا يمكن حذف دفعة عليها ${held[0].n} طلب فعّال. انقل الطلاب أو ألغِ طلباتهم أولاً، أو أغلق التسجيل فقط.` });
      return;
    }
    const updated = await client.query(
      `UPDATE cohorts
       SET is_active = false, updated_at = NOW()
       WHERE id = $1 AND is_active = true
       RETURNING id`,
      [cohortId],
    );
    if (!updated.rowCount) {
      await client.query("ROLLBACK");
      res.status(404).json({ error: "الدفعة غير موجودة" });
      return;
    }
    await client.query(
      `UPDATE cohort_seats SET is_open = false, updated_at = NOW() WHERE cohort_id = $1`,
      [cohortId],
    );
    await client.query("COMMIT");
    res.json({ ok: true });
  } catch {
    await client.query("ROLLBACK");
    res.status(500).json({ error: "تعذّر حذف الدفعة" });
  } finally {
    client.release();
  }
});

// ── POST /admin/cohorts/:id/seats ─────────────────────────
// Manual seat adjustment (walk-in registrations, correcting enrolled count, etc.)
router.post("/cohorts/:id/seats", requireStaff, async (req, res) => {
  try {
    const { enrolled, capacity, isOpen } = req.body as {
      enrolled?: number; capacity?: number; isOpen?: boolean;
    };

    const isNonNegInt = (n: unknown): n is number =>
      typeof n === "number" && Number.isInteger(n) && n >= 0;

    if (enrolled != null && !isNonNegInt(enrolled)) {
      res.status(400).json({ error: "عدد المسجّلين يجب أن يكون رقماً صحيحاً غير سالب" });
      return;
    }
    if (capacity != null && !isNonNegInt(capacity)) {
      res.status(400).json({ error: "السعة يجب أن تكون رقماً صحيحاً غير سالب" });
      return;
    }

    const updates: Record<string, any> = { updatedAt: new Date() };
    if (enrolled  != null) updates.enrolled  = enrolled;
    if (capacity  != null) updates.capacity  = capacity;
    if (isOpen    != null) updates.isOpen    = isOpen;

    const updated = await db
      .update(cohortSeatsTable)
      .set(updates)
      .where(eq(cohortSeatsTable.cohortId, parseInt(String(req.params.id), 10)))
      .returning({ cohortId: cohortSeatsTable.cohortId });

    if (!updated.length) {
      res.status(404).json({ error: "الدفعة غير موجودة" });
      return;
    }

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ── POST /admin/notify-dryrun ──────────────────────────────
// Fires a real WhatsApp + email notification with synthetic order data.
// Use to smoke-test both channels without creating a real payment.
// Body (all optional, sensible defaults are provided):
//   { email?: string, phone?: string, courseSlug?: string, plan?: "full"|"deposit" }
router.post("/notify-dryrun", requireAdmin, async (req, res) => {
  const {
    email     = null,
    phone     = "0000000000",
    courseSlug = "voiceover",
    plan      = "full",
  } = req.body as {
    email?:      string | null;
    phone?:      string;
    courseSlug?: string;
    plan?:       "full" | "deposit";
  };

  const orderId = "DRYRUN";
  const courseName = ({ voiceover: "أساسيات التعليق", masar_soti: "مسار صوتي", casting: "الكاستينغ", podcast: "البودكاست" } as Record<string, string>)[courseSlug] ?? courseSlug;

  const results: Record<string, unknown> = {};

  // ① WhatsApp — surface per-recipient outcomes so misconfigurations are visible
  try {
    const waResults = await notifyOrderCompleted({ orderId, courseName, firstName: "اختبار", lastName: "إدمن", phone, plan, mode: "onsite" });
    if (waResults.length === 0) {
      results.whatsapp = { ok: false, configured: false, message: "WHATSAPP_RECIPIENTS not set — no recipients configured" };
    } else {
      results.whatsapp = {
        ok: waResults.every((r) => r.ok),
        configured: true,
        recipients: waResults,
      };
    }
  } catch (err) {
    results.whatsapp = { ok: false, error: String(err) };
  }

  // ② Email
  try {
    const emailResult = await sendOrderConfirmation({
      orderId:      orderId,
      firstName:    "اختبار",
      lastName:     "إدمن",
      courseName,
      cohortDate:   "اختبار",
      cohortDays:   "اختبار",
      cohortTime:   "اختبار",
      trainerName:  "اختبار",
      mode:         "onsite",
      platform:     "استوديو كاسيت",
      totalJOD:     218,
      paidJOD:      plan === "full" ? 218 : 50,
      remainingJOD: plan === "full" ? 0 : 168,
      plan,
      chargedUSD:   307,
      customerEmail: email || null,
    });
    results.email = emailResult;
  } catch (err) {
    results.email = { ok: false, error: String(err) };
  }

  res.json({ orderId, results });
});

// ── GET /admin/email-log ───────────────────────────────────
// Returns the last 100 email log rows (newest first)
router.get("/email-log", requireAdmin, async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT id, order_id, to_address, subject, tag, provider_id, status, error, sent_at
      FROM email_log
      ORDER BY sent_at DESC
      LIMIT 100
    `);
    res.json({ logs: rows });
  } catch (err) {
    console.error("admin/email-log error", err);
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ── POST /admin/email-log/:logId/resend ────────────────────
// يُعيد إرسال البريد من سجل البريد مباشرةً — بدون الحاجة للبحث عن الطلب
router.post("/email-log/:logId/resend", requireAdmin, async (req, res) => {
  try {
    const logId = parseInt(String(req.params.logId), 10);
    if (isNaN(logId)) { res.status(400).json({ error: "معرّف السجل غير صالح" }); return; }

    // جلب سجل البريد
    const { rows: logRows } = await pool.query(
      `SELECT id, order_id, to_address, subject, tag FROM email_log WHERE id = $1`,
      [logId],
    );
    if (!logRows.length) { res.status(404).json({ error: "السجل غير موجود" }); return; }

    const logRow = logRows[0];
    const orderId: string | null = logRow.order_id ?? null;

    // إذا وُجد order_id → أعد الإرسال عبر sendOrderConfirmation (تضمن القالب الكامل)
    if (orderId) {
      const [order] = await db
        .select()
        .from(ordersTable)
        .where(eq(ordersTable.id, orderId))
        .limit(1);

      if (!order) { res.status(404).json({ error: "الطلب المرتبط غير موجود" }); return; }

      const result = await sendOrderConfirmationForStoredOrder(order);

      if (result.ok)        return void res.json({ ok: true, messageId: result.id });
      if (result.skipped)   return void res.status(400).json({ error: "لا يوجد بريد إلكتروني لهذا الطلب" });
      return void res.status(500).json({ error: result.error ?? "فشل الإرسال" });
    }

    // لا order_id → أعد الإرسال بشكل مباشر إلى نفس العنوان بنفس الموضوع (resend بسيط)
    const { sendEmail } = await import("../lib/email.js");
    const simpleResult = await sendEmail({
      to:      logRow.to_address,
      subject: logRow.subject,
      html:    `<p>إعادة إرسال — يرجى مراجعة البريد الأصلي.</p>`,
      text:    "إعادة إرسال — يرجى مراجعة البريد الأصلي.",
      tag:     logRow.tag ?? "resend",
    });

    if (simpleResult.ok) return void res.json({ ok: true, messageId: simpleResult.id });
    return void res.status(500).json({ error: simpleResult.error ?? "فشل الإرسال" });

  } catch (err) {
    console.error("email-log resend error", err);
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ── GET /admin/rates ───────────────────────────────────────
// Show current stored rates + freshness info
router.get("/rates", requireAdmin, async (_req, res) => {
  try {
    const { rates, fetchedAt, stale } = await getLatestRates(90);
    res.json({ rates, fetchedAt, stale });
  } catch (err) {
    console.error("admin/rates error", err);
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ── POST /admin/rates/refresh ──────────────────────────────
// Manually trigger an exchange-rate refresh
router.post("/rates/refresh", requireAdmin, async (_req, res) => {
  try {
    const rates = await fetchAndStoreRates();
    res.json({ ok: true, rates });
  } catch (err) {
    console.error("admin/rates/refresh error", err);
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

export default router;
