import { Router } from "express";
import { clientIp } from "../lib/clientIp.js";
import { logAdminChange } from "../lib/audit.js";
import bcrypt from "bcryptjs";
import { createHash, timingSafeEqual } from "node:crypto";
import { db, pool, ordersTable, installmentsTable, cohortSeatsTable } from "@workspace/db";
import { eq, desc, sql, and, gt, lt, gte } from "drizzle-orm";
import { notifyOrderCompleted } from "../lib/whatsapp.js";
import { sendOrderConfirmation, sendOrderConfirmationForStoredOrder } from "../lib/email.js";
import { requireAdmin, requireStaff, ownerSessionKey } from "../middlewares/adminAuth.js";
import { normDaysAr, normTimeAr } from "../lib/cohortText.js";
import type { Request } from "express";

/** Who made a change: the staff member's name, or "المدير" for the owner session. */
function actorOf(req: Request): string {
  return req.session?.consultantName ?? "المدير";
}

/**
 * Adds one line to the order's change log. Called after the change is committed,
 * and never throws — a logging failure must not undo or block the change itself.
 */
async function logOrder(orderId: string, actor: string, action: string, details: Record<string, unknown> = {}) {
  try {
    await pool.query(
      "INSERT INTO order_audit (order_id, actor, action, details) VALUES ($1, $2, $3, $4::jsonb)",
      [orderId, actor, action, JSON.stringify(details)]);
  } catch (err) {
    console.error("order_audit insert failed", err);
  }
}

/** Consultants may only touch orders they referred. Returns false (and answers) when not allowed. */
async function canTouchOrder(req: Request, res: import("express").Response, orderId: string): Promise<boolean> {
  const { rows: [o] } = await pool.query("SELECT consultant_id FROM orders WHERE id = $1", [orderId]);
  if (!o) { res.status(404).json({ error: "الطلب غير موجود" }); return false; }
  if (!req.session?.isAdmin && Number(o.consultant_id) !== Number(req.session?.consultantId)) {
    res.status(403).json({ error: "غير مصرّح" }); return false;
  }
  return true;
}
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
  const keys = [`owner:${clientIp(req)}`];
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
  // Destroy the whole session (owner and staff), not just the admin flag.
  req.session.destroy(() => {
    res.clearCookie("kaseet.sid", { httpOnly: true, secure: true, sameSite: "lax" });
    res.json({ ok: true });
  });
});

// ── Middleware (shared with adminSections) ─────────────────
// requireStaff scopes consultants to their own referrals in the routes below.

// ── GET /admin/kpi ─────────────────────────────────────────
// 5 indicators per spec §09-1
router.get("/kpi", requireAdmin, async (_req, res) => {
  try {
    // Real orders only: no tests, no refunded/cancelled money.
    const REAL = `o.is_test = false AND o.status NOT IN ('pending','cancelled','refunded','overbooked')`;

    // 1. Money received this month and last month, per currency (paid instalments).
    const rev = await pool.query(`
      SELECT
        COALESCE(SUM(i.amount_jod) FILTER (WHERE date_trunc('month', i.paid_at) = date_trunc('month', NOW())), 0) AS jod_this,
        COALESCE(SUM(i.amount_jod) FILTER (WHERE date_trunc('month', i.paid_at) = date_trunc('month', NOW() - INTERVAL '1 month')), 0) AS jod_last,
        COALESCE(SUM(i.amount_usd) FILTER (WHERE date_trunc('month', i.paid_at) = date_trunc('month', NOW())), 0) AS usd_this,
        COALESCE(SUM(i.amount_usd) FILTER (WHERE date_trunc('month', i.paid_at) = date_trunc('month', NOW() - INTERVAL '1 month')), 0) AS usd_last
      FROM installments i JOIN orders o ON o.id = i.order_id
      WHERE i.paid_at IS NOT NULL AND ${REAL}
    `);
    const r0 = rev.rows[0];
    const revThis = parseFloat(r0.jod_this), revLast = parseFloat(r0.jod_last);
    const usdThis = parseFloat(r0.usd_this), usdLast = parseFloat(r0.usd_last);
    // Delta on a JOD-equivalent total (USD × 0.709) so a dollar month isn't shown as a drop.
    const eqThis = revThis + usdThis * 0.709, eqLast = revLast + usdLast * 0.709;
    const revDelta = eqLast > 0 ? Math.round(((eqThis - eqLast) / eqLast) * 100) : null;

    // 2. Money still owed — same rule as the Dues list, both currencies, plus how many are overdue
    //    (past their due date, or 30+ days old when no due date was set).
    const dues = await pool.query(`
      SELECT
        COALESCE(SUM(o.remaining_jod) FILTER (WHERE o.remaining_jod > 0), 0) AS total_jod,
        COALESCE(SUM(GREATEST(o.total_usd - o.charged_usd, 0)) FILTER (WHERE o.total_jod = 0 AND o.total_usd > 0), 0) AS total_usd,
        COUNT(*) AS count,
        COUNT(*) FILTER (WHERE COALESCE(
          (SELECT MIN(i.due_at) FROM installments i WHERE i.order_id = o.id AND i.paid_at IS NULL),
          (o.created_at + INTERVAL '30 days')::date) < CURRENT_DATE) AS overdue
      FROM orders o
      WHERE o.is_test = false AND o.status IN ('deposit_paid','partially_paid')
        AND (o.remaining_jod > 0 OR (o.total_jod = 0 AND o.total_usd > o.charged_usd))
    `);

    // 3. Open seats in active cohorts that start within the next 14 days.
    const upcomingSeats = await pool.query(`
      SELECT cs.cohort_id, cs.capacity - cs.enrolled AS available
      FROM cohort_seats cs JOIN cohorts c ON c.id = cs.cohort_id
      WHERE cs.is_open = true AND c.is_active = true AND cs.capacity > cs.enrolled
        AND c.start_date BETWEEN CURRENT_DATE AND CURRENT_DATE + 14
    `);
    const seatRows: { cohortId: number; available: number }[] =
      upcomingSeats.rows.map((r: any) => ({ cohortId: Number(r.cohort_id), available: Number(r.available) }));

    // 4. New orders in the last 7 days vs the 7 before.
    const newOrders = await pool.query(`
      SELECT
        COUNT(*) FILTER (WHERE o.created_at >= NOW() - INTERVAL '7 days') AS last7,
        COUNT(*) FILTER (WHERE o.created_at >= NOW() - INTERVAL '14 days' AND o.created_at < NOW() - INTERVAL '7 days') AS prev7
      FROM orders o WHERE ${REAL}
    `);
    const orders7 = parseInt(newOrders.rows[0].last7, 10);
    const orders14 = parseInt(newOrders.rows[0].prev7, 10);

    // 5. Instalment completion: deposit orders that are now fully paid.
    const PAID = `o.status IN ('paid_full','completed')`;
    const completion = await pool.query(`
      SELECT
        COUNT(*) FILTER (WHERE o.plan = 'deposit') AS total,
        COUNT(*) FILTER (WHERE o.plan = 'deposit' AND ${PAID}) AS done,
        COUNT(*) FILTER (WHERE o.plan = 'deposit' AND o.created_at < NOW() - INTERVAL '30 days') AS total_last,
        COUNT(*) FILTER (WHERE o.plan = 'deposit' AND ${PAID} AND o.created_at < NOW() - INTERVAL '30 days') AS done_last
      FROM orders o WHERE ${REAL}
    `);
    const c0 = completion.rows[0];
    const completionPct = Number(c0.total) > 0 ? Math.round((Number(c0.done) / Number(c0.total)) * 100) : null;
    const completionPctLast = Number(c0.total_last) > 0 ? Math.round((Number(c0.done_last) / Number(c0.total_last)) * 100) : null;

    res.json({
      revenue: { thisMonth: revThis, lastMonth: revLast, thisMonthUSD: usdThis, lastMonthUSD: usdLast, delta: revDelta },
      dues: {
        total: parseFloat(dues.rows[0].total_jod),
        totalUSD: parseFloat(dues.rows[0].total_usd),
        count: parseInt(dues.rows[0].count, 10),
        overdue: parseInt(dues.rows[0].overdue, 10),
      },
      seats: seatRows,
      newOrders: { last7: orders7, last14: orders14, delta: orders14 > 0 ? orders7 - orders14 : null },
      completion: {
        pct: completionPct, pctLast: completionPctLast,
        delta: completionPct != null && completionPctLast != null ? completionPct - completionPctLast : null,
      },
    });
  } catch (err) {
    console.error("admin/kpi error", err);
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ── GET /admin/today ───────────────────────────────────────
// "What needs doing today" — small counts for the overview and the menu badges.
// Consultants get only the parts that are theirs to act on.
router.get("/today", requireStaff, async (req, res) => {
  const isAdmin = !!req.session?.isAdmin;
  try {
    const TODAY = `(NOW() AT TIME ZONE 'Asia/Amman')::date`;
    const [voice, cohorts] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS n FROM voice_evaluations WHERE status = 'pending'`),
      pool.query(`
        SELECT c.id AS "cohortId", c.course_slug AS "courseSlug", c.mode,
               to_char(c.start_date, 'YYYY-MM-DD') AS start, s.enrolled, s.capacity
        FROM cohorts c JOIN cohort_seats s ON s.cohort_id = c.id
        WHERE c.is_active = true AND c.start_date BETWEEN ${TODAY} AND ${TODAY} + 7
        ORDER BY c.start_date, c.id`),
    ]);
    const out: Record<string, unknown> = {
      voicePending: voice.rows[0].n,
      cohortsThisWeek: cohorts.rows.map((r: any) => ({ ...r, cohortId: Number(r.cohortId), enrolled: Number(r.enrolled), capacity: Number(r.capacity) })),
    };
    if (isAdmin) {
      const { rows: [d] } = await pool.query(`
        WITH owed AS (
          SELECT o.id,
                 (SELECT MIN(i.due_at) FROM installments i WHERE i.order_id = o.id AND i.paid_at IS NULL) AS due
          FROM orders o
          WHERE o.is_test = false AND o.status IN ('deposit_paid','partially_paid')
            AND (o.remaining_jod > 0 OR (o.total_jod = 0 AND o.total_usd > o.charged_usd))
        )
        SELECT
          COUNT(*) FILTER (WHERE due = ${TODAY})::int AS "dueToday",
          COUNT(*) FILTER (WHERE due < ${TODAY})::int AS "overdue",
          COUNT(*) FILTER (WHERE due IS NULL)::int AS "noDueDate",
          (SELECT COUNT(*)::int FROM orders WHERE is_test = false AND status NOT IN ('pending')
             AND (created_at AT TIME ZONE 'Asia/Amman')::date = ${TODAY}) AS "newOrdersToday",
          (SELECT COUNT(*)::int FROM missed_webhooks WHERE resolved_at IS NULL) AS "missedPayments"
        FROM owed`);
      Object.assign(out, d);
    }
    res.json(out);
  } catch (err) {
    console.error("admin/today error", err);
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
    if (hasDues === "1") orders = orders.filter((o) =>
      (o.remainingJOD ?? 0) > 0
      || (o.totalJOD === 0 && (o.totalUSD ?? 0) > Number(o.chargedUsd ?? 0)));

    // The relational instalments are the source of truth (the JSONB copy has no dollar amounts or due dates).
    const ids = orders.map((o) => o.id);
    const byOrder = new Map<string, any[]>();
    if (ids.length) {
      const { rows } = await pool.query(
        `SELECT order_id, seq, amount_jod, amount_usd, method, paid_at, due_at, reference, recorded_by
           FROM installments WHERE order_id = ANY($1) ORDER BY order_id, seq, id`, [ids]);
      for (const r of rows) {
        const list = byOrder.get(r.order_id) ?? [];
        list.push({
          seq: r.seq,
          amountJOD: parseFloat(r.amount_jod),
          ...(r.amount_usd != null ? { amountUSD: parseFloat(r.amount_usd) } : {}),
          method: r.method,
          paidAt: r.paid_at ? new Date(r.paid_at).toISOString() : null,
          dueAt: r.due_at ? (r.due_at instanceof Date ? r.due_at.toISOString().slice(0, 10) : String(r.due_at)) : null,
          reference: r.reference,
          recordedBy: r.recorded_by,
        });
        byOrder.set(r.order_id, list);
      }
    }
    res.json({ orders: orders.map((o) => (byOrder.has(o.id) ? { ...o, installments: byOrder.get(o.id) } : o)) });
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
          await client.query("UPDATE installments SET paid_at = $1, method = $2, reference = $3, recorded_by = $4, amount_usd = $6 WHERE id = $5",
            [now, method, note, recordedBy, openRows[0].id, amount]);
        } else {
          await client.query(`INSERT INTO installments (order_id, seq, amount_jod, method, paid_at, reference, recorded_by, amount_usd)
            VALUES ($1, COALESCE((SELECT MAX(seq) FROM installments WHERE order_id = $1), 0) + 1, 0, $2, $3, $4, $5, $6)`,
            [req.params.id, method, now, note, recordedBy, amount]);
        }
        await client.query("UPDATE orders SET charged_usd = $1, status = $2, updated_at = $3 WHERE id = $4",
          [paidAfter, statusAfter, now, req.params.id]);
        await client.query("COMMIT");
        await logOrder(String(req.params.id), recordedBy, "payment", { amountUSD: amount, method, status: statusAfter });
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
      await logOrder(String(req.params.id), recordedBy, "payment", { seq, method, status: newStatus });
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
// ── POST /admin/orders/:id/due-date ─────────────────────────
// Sets (or clears) when an unpaid instalment is due. Without seq, it targets the
// dollar remainder of a USD order, creating its unpaid instalment if needed.
router.post("/orders/:id/due-date", requireAdmin, async (req, res) => {
  const { seq, dueAt } = req.body as { seq?: number | null; dueAt?: string | null };
  const due = dueAt ? String(dueAt) : null;
  if (due !== null && !/^\d{4}-\d{2}-\d{2}$/.test(due)) { res.status(400).json({ error: "تاريخ غير صالح" }); return; }
  const id = String(req.params.id);
  try {
    if (seq != null) {
      const r = await pool.query(
        "UPDATE installments SET due_at = $1 WHERE order_id = $2 AND seq = $3 AND paid_at IS NULL", [due, id, Number(seq)]);
      if (!r.rowCount) { res.status(404).json({ error: "القسط غير موجود أو مدفوع مسبقاً" }); return; }
    } else {
      const { rows: [o] } = await pool.query("SELECT total_jod, total_usd, charged_usd FROM orders WHERE id = $1", [id]);
      if (!o) { res.status(404).json({ error: "الطلب غير موجود" }); return; }
      if (!(Number(o.total_jod) === 0 && Number(o.total_usd) > Number(o.charged_usd ?? 0))) {
        res.status(400).json({ error: "لا يوجد مبلغ متبقٍّ بالدولار لهذا الطلب" }); return;
      }
      const up = await pool.query(
        `UPDATE installments SET due_at = $1 WHERE id = (
           SELECT id FROM installments WHERE order_id = $2 AND paid_at IS NULL ORDER BY seq LIMIT 1)`, [due, id]);
      if (!up.rowCount && due) {
        await pool.query(
          `INSERT INTO installments (order_id, seq, amount_jod, due_at)
           VALUES ($1, COALESCE((SELECT MAX(seq) FROM installments WHERE order_id = $1), 0) + 1, 0, $2)`, [id, due]);
      }
    }
    await logOrder(id, actorOf(req), "due_date", { seq: seq ?? null, dueAt: due });
    res.json({ ok: true });
  } catch (err) {
    console.error("due-date error", err);
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ── POST /admin/orders/:id/notes ────────────────────────────
router.post("/orders/:id/notes", requireStaff, async (req, res) => {
  const id = String(req.params.id);
  const notes = String((req.body as { notes?: unknown })?.notes ?? "").trim().slice(0, 4000);
  try {
    if (!(await canTouchOrder(req, res, id))) return;
    await pool.query("UPDATE orders SET notes = NULLIF($1, ''), updated_at = NOW() WHERE id = $2", [notes, id]);
    await logOrder(id, actorOf(req), "notes");
    res.json({ ok: true });
  } catch (err) {
    console.error("notes error", err);
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ── POST /admin/orders/:id/move ─────────────────────────────
// Moves a student to another cohort of the same course and mode (same price),
// carrying their seat across. Payments and instalments stay as they are.
router.post("/orders/:id/move", requireAdmin, async (req, res) => {
  const id = String(req.params.id);
  const to = Number((req.body as { cohortId?: unknown })?.cohortId);
  if (!Number.isInteger(to) || to <= 0) { res.status(400).json({ error: "اختر الدفعة" }); return; }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows: [o] } = await client.query(
      "SELECT status, cohort_id, course_slug, mode FROM orders WHERE id = $1 FOR UPDATE", [id]);
    if (!o) { await client.query("ROLLBACK"); res.status(404).json({ error: "الطلب غير موجود" }); return; }
    if (Number(o.cohort_id) === to) { await client.query("ROLLBACK"); res.status(400).json({ error: "الطالب في هذه الدفعة أصلاً" }); return; }
    const { rows: [c] } = await client.query(
      `SELECT c.course_slug, c.mode, c.is_active, s.capacity, s.enrolled
         FROM cohorts c JOIN cohort_seats s ON s.cohort_id = c.id
        WHERE c.id = $1 FOR UPDATE OF s`, [to]);
    if (!c || !c.is_active) { await client.query("ROLLBACK"); res.status(404).json({ error: "الدفعة غير موجودة" }); return; }
    if (c.course_slug !== o.course_slug || c.mode !== o.mode) {
      await client.query("ROLLBACK");
      res.status(400).json({ error: "النقل فقط إلى دفعة من نفس الدورة ونفس النمط (حتى يبقى السعر نفسه)" }); return;
    }
    const holds = HOLDS_SEAT.has(o.status);
    if (holds && Number(c.enrolled) >= Number(c.capacity)) {
      await client.query("ROLLBACK");
      res.status(409).json({ error: "الدفعة الجديدة ممتلئة — زِد سعتها أولاً" }); return;
    }
    await client.query("UPDATE orders SET cohort_id = $1, updated_at = NOW() WHERE id = $2", [to, id]);
    if (holds) {
      await client.query("UPDATE cohort_seats SET enrolled = GREATEST(enrolled - 1, 0), updated_at = NOW() WHERE cohort_id = $1", [o.cohort_id]);
      await client.query("UPDATE cohort_seats SET enrolled = enrolled + 1, updated_at = NOW() WHERE cohort_id = $1", [to]);
    }
    await client.query("COMMIT");
    await logOrder(id, actorOf(req), "moved", { from: Number(o.cohort_id), to });
    res.json({ ok: true });
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("move error", err);
    res.status(500).json({ error: "خطأ في الخادم" });
  } finally {
    client.release();
  }
});

// ── GET /admin/orders/:id/audit ─────────────────────────────
router.get("/orders/:id/audit", requireStaff, async (req, res) => {
  const id = String(req.params.id);
  try {
    if (!(await canTouchOrder(req, res, id))) return;
    const { rows } = await pool.query(
      `SELECT actor, action, details, created_at AS "createdAt"
         FROM order_audit WHERE order_id = $1 ORDER BY created_at DESC LIMIT 100`, [id]);
    res.json({ log: rows });
  } catch (err) {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ── POST /admin/orders/:id/test ─────────────────────────────
// A test order stays in the list (marked) but is left out of revenue, dues and KPIs.
router.post("/orders/:id/test", requireAdmin, async (req, res) => {
  const isTest = (req.body as { isTest?: unknown })?.isTest === true;
  try {
    const r = await pool.query("UPDATE orders SET is_test = $1, updated_at = NOW() WHERE id = $2", [isTest, String(req.params.id)]);
    if (!r.rowCount) { res.status(404).json({ error: "الطلب غير موجود" }); return; }
    await logOrder(String(req.params.id), actorOf(req), "test", { isTest });
    res.json({ ok: true, isTest });
  } catch (err) {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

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
    if (oldStatus !== status) await logOrder(String(req.params.id), actorOf(req), "status", { from: oldStatus, to: status });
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
      platform: string; status: "open" | "running" | "ended"; updatedAt: string | null;
    }>(`
      SELECT s.cohort_id AS "cohortId", s.capacity, s.enrolled, s.is_open AS "isOpen",
             c.course_slug AS "courseSlug", c.level, c.mode, c.trainer_name AS trainer,
             to_char(c.start_date, 'YYYY-MM-DD') AS start,
             to_char(c.end_date, 'YYYY-MM-DD') AS "end",
             c.days_ar AS days, c.time_24 AS "time24", c.time_ar AS "timeAr", c.platform,
             CASE WHEN c.end_date < CURRENT_DATE THEN 'ended'
                  WHEN c.start_date <= CURRENT_DATE THEN 'running' ELSE 'open' END AS status,
             s.updated_at AS "updatedAt"
      FROM cohort_seats s
      JOIN cohorts c ON c.id = s.cohort_id
      WHERE c.is_active = true
      ORDER BY c.start_date ASC, s.cohort_id ASC
    `);
    const seats = rows.map((seat) => ({
      ...seat,
      days: normDaysAr(seat.days),
      timeAr: normTimeAr(seat.timeAr),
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
      days: normDaysAr(days),
      time24: nullableText("time24"),
      timeAr: normTimeAr(nullableText("timeAr")),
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
    await logAdminChange(req, "cohort", cohortId, "delete");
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
// Team accounts may open/close registration; changing the counts is for the
// manager only, because it overrides what paid orders say. Every change is logged.
router.post("/cohorts/:id/seats", requireStaff, async (req, res) => {
  try {
    const { enrolled, capacity, isOpen } = req.body as {
      enrolled?: number; capacity?: number; isOpen?: boolean;
    };
    if ((enrolled != null || capacity != null) && !req.session.isAdmin) {
      res.status(403).json({ error: "تعديل عدد المقاعد أو المسجّلين للمدير فقط — يمكنك فتح التسجيل أو إغلاقه" });
      return;
    }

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

    const seatCohortId = parseInt(String(req.params.id), 10);
    const [before] = await db.select().from(cohortSeatsTable)
      .where(eq(cohortSeatsTable.cohortId, seatCohortId)).limit(1);
    const updated = await db
      .update(cohortSeatsTable)
      .set(updates)
      .where(eq(cohortSeatsTable.cohortId, seatCohortId))
      .returning({ cohortId: cohortSeatsTable.cohortId });

    if (!updated.length) {
      res.status(404).json({ error: "الدفعة غير موجودة" });
      return;
    }

    await logAdminChange(req, "cohort", seatCohortId, "seats", {
      before: before ? { enrolled: before.enrolled, capacity: before.capacity, isOpen: before.isOpen } : null,
      after: { enrolled, capacity, isOpen },
    });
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

// ── GET /admin/missed-webhooks ─────────────────────────────
// Stripe sessions where the buyer saw no confirmation; an order may have arrived later.
router.get("/missed-webhooks", requireAdmin, async (_req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT m.session_id AS "sessionId", m.created_at AS "createdAt",
             o.id AS "orderId", o.status AS "orderStatus"
      FROM missed_webhooks m
      LEFT JOIN orders o ON o.session_id = m.session_id OR o.stripe_session_id = m.session_id
      WHERE m.resolved_at IS NULL AND m.created_at > NOW() - INTERVAL '60 days'
      ORDER BY m.created_at DESC
      LIMIT 50`);
    res.json({ missed: rows });
  } catch (err) {
    console.error("missed-webhooks error", err);
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

router.post("/missed-webhooks/:sessionId/resolve", requireAdmin, async (req, res) => {
  try {
    await pool.query("UPDATE missed_webhooks SET resolved_at = NOW() WHERE session_id = $1", [String(req.params.sessionId)]);
    res.json({ ok: true });
  } catch (err) {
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

    // No order behind this email: its original content isn't stored, so there is nothing real to resend.
    return void res.status(400).json({ error: "هذه الرسالة غير مرتبطة بطلب ولا يمكن إعادة إرسالها من هنا" });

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
