/**
 * student.ts — student sign-in by a one-time email code, and the student's own data.
 *
 *   POST /api/student/request-code  { email, lang? }  → always { ok: true } (never reveals whether the email exists)
 *   POST /api/student/verify        { email, code }   → starts a session for that email
 *   GET  /api/student/me                              → the student's paid orders, cohort schedule and payments
 *   POST /api/student/logout
 *
 * A code is only sent when the email has at least one non-pending order. Codes are 6 digits,
 * stored hashed, valid for 10 minutes, single use, and locked after 5 wrong tries.
 */
import { Router, type Request, type Response, type NextFunction } from "express";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { pool } from "@workspace/db";
import { rateLimit } from "../lib/rateLimit.js";
import { clientIp } from "../lib/clientIp.js";
import { sendEmail } from "../lib/email.js";
import { logger } from "../lib/logger.js";

declare module "express-session" {
  interface SessionData { studentEmail?: string }
}

const router = Router();

const CODE_TTL_MIN = 10;
const MAX_ATTEMPTS = 5;
const PER_EMAIL_PER_HOUR = 5;
/** Orders that count as a real enrolment (anything the student has actually paid towards). */
const ENROLLED_STATUSES = ["deposit_paid", "partially_paid", "paid_full", "completed"];

export function normalizeEmail(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const e = v.trim().toLowerCase();
  if (e.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return null;
  return e;
}

function hashCode(email: string, code: string): string {
  return createHmac("sha256", process.env.SESSION_SECRET ?? "").update(`${email}:${code}`).digest("hex");
}

function sameHash(a: string, b: string): boolean {
  const x = Buffer.from(a, "hex"); const y = Buffer.from(b, "hex");
  return x.length === y.length && timingSafeEqual(x, y);
}

function codeEmail(code: string, lang: "ar" | "en") {
  if (lang === "en") {
    return {
      subject: `Your Kaseet sign-in code: ${code}`,
      text: `Your Kaseet Academy sign-in code is ${code}\n\nIt works for ${CODE_TTL_MIN} minutes. If you didn't ask for it, ignore this email.`,
      html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;color:#18202F">
  <h2 style="margin:0 0 12px">Your sign-in code</h2>
  <p style="margin:0 0 18px">Use this code to open your Kaseet Academy student page:</p>
  <div style="font-size:32px;font-weight:800;letter-spacing:8px;background:#FFF6D6;border:1px solid #FFC107;border-radius:12px;padding:16px;text-align:center">${code}</div>
  <p style="margin:18px 0 0;color:#5A6478;font-size:13px">It works for ${CODE_TTL_MIN} minutes. If you didn't ask for it, you can ignore this email.</p>
</div>`,
    };
  }
  return {
    subject: `رمز الدخول إلى كاسيت: ${code}`,
    text: `رمز الدخول إلى صفحتك في كاسيت أكاديمي هو ${code}\n\nصالح لمدة ${CODE_TTL_MIN} دقائق. إذا لم تطلبه، تجاهل هذه الرسالة.`,
    html: `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:480px;margin:auto;padding:24px;color:#18202F;text-align:right">
  <h2 style="margin:0 0 12px">رمز الدخول</h2>
  <p style="margin:0 0 18px">استخدم هذا الرمز لفتح صفحتك في كاسيت أكاديمي:</p>
  <div dir="ltr" style="font-size:32px;font-weight:800;letter-spacing:8px;background:#FFF6D6;border:1px solid #FFC107;border-radius:12px;padding:16px;text-align:center">${code}</div>
  <p style="margin:18px 0 0;color:#5A6478;font-size:13px">صالح لمدة ${CODE_TTL_MIN} دقائق. إذا لم تطلبه، يمكنك تجاهل هذه الرسالة.</p>
</div>`,
  };
}

const requestLimiter = rateLimit({ name: "student-request-code", windowMs: 15 * 60_000, max: 6 });
const verifyLimiter = rateLimit({ name: "student-verify", windowMs: 15 * 60_000, max: 15 });

router.post("/student/request-code", requestLimiter, async (req: Request, res: Response) => {
  const email = normalizeEmail(req.body?.email);
  const lang: "ar" | "en" = req.body?.lang === "en" ? "en" : "ar";
  if (!email) {
    res.status(400).json({ error: lang === "en" ? "Enter a valid email." : "أدخل بريداً إلكترونياً صحيحاً.", code: "BAD_EMAIL" });
    return;
  }
  try {
    const enrolled = await pool.query(
      `SELECT 1 FROM orders WHERE lower(email) = $1 AND status = ANY($2::text[]) LIMIT 1`,
      [email, ENROLLED_STATUSES],
    );
    if (enrolled.rows.length) {
      const recent = await pool.query<{ n: string }>(
        `SELECT count(*)::text AS n FROM student_login_codes WHERE email = $1 AND created_at > NOW() - INTERVAL '1 hour'`,
        [email],
      );
      if (Number(recent.rows[0]?.n ?? 0) < PER_EMAIL_PER_HOUR) {
        const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
        await pool.query(
          `INSERT INTO student_login_codes (email, code_hash, expires_at, ip)
           VALUES ($1, $2, NOW() + ($3 || ' minutes')::interval, $4)`,
          [email, hashCode(email, code), String(CODE_TTL_MIN), clientIp(req)],
        );
        // Not awaited: waiting for the mail provider would make enrolled emails answer slower than unknown ones.
        const msg = codeEmail(code, lang);
        void sendEmail({ to: email, ...msg, tag: "student_login_code" })
          .then(sent => { if (!sent.ok) logger.warn({ sent }, "student login code email not sent"); })
          .catch(err => logger.warn({ err }, "student login code email failed"));
      } else {
        logger.warn("student login code: hourly limit reached");
      }
    }
    // Same answer either way, so the form can't be used to check who is a student.
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "student request-code failed");
    res.status(500).json({ error: lang === "en" ? "Something went wrong. Try again." : "حدث خطأ. حاول مرة أخرى." });
  }
});

router.post("/student/verify", verifyLimiter, async (req: Request, res: Response) => {
  const email = normalizeEmail(req.body?.email);
  const code = typeof req.body?.code === "string" ? req.body.code.replace(/\D/g, "") : "";
  const en = req.body?.lang === "en";
  const wrong = () => res.status(400).json({
    error: en ? "That code is wrong or has expired." : "الرمز غير صحيح أو انتهت صلاحيته.", code: "BAD_CODE",
  });
  if (!email || code.length !== 6) { wrong(); return; }
  try {
    // Claim one attempt atomically, so parallel guesses can't get past the 5-try limit.
    const { rows } = await pool.query<{ id: number; code_hash: string }>(
      `UPDATE student_login_codes SET attempts = attempts + 1
        WHERE id = (SELECT id FROM student_login_codes
                     WHERE email = $1 AND used_at IS NULL AND expires_at > NOW()
                     ORDER BY created_at DESC LIMIT 1)
          AND attempts < $2
        RETURNING id, code_hash`,
      [email, MAX_ATTEMPTS],
    );
    const row = rows[0];
    if (!row || !sameHash(row.code_hash, hashCode(email, code))) { wrong(); return; }
    // Mark used only if nobody else used it first.
    const used = await pool.query(`UPDATE student_login_codes SET used_at = NOW() WHERE id = $1 AND used_at IS NULL RETURNING id`, [row.id]);
    if (!used.rows.length) { wrong(); return; }
    // New session id on sign-in (no session fixation); keep any staff login in the same browser.
    const keep: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(req.session)) if (k !== "cookie") keep[k] = v;
    await new Promise<void>((resolve, reject) => req.session.regenerate(e => (e ? reject(e) : resolve())));
    Object.assign(req.session, keep);
    req.session.studentEmail = email;
    await new Promise<void>((resolve, reject) => req.session.save(e => (e ? reject(e) : resolve())));
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "student verify failed");
    res.status(500).json({ error: en ? "Something went wrong. Try again." : "حدث خطأ. حاول مرة أخرى." });
  }
});

function requireStudent(req: Request, res: Response, next: NextFunction) {
  if (req.session?.studentEmail) { next(); return; }
  res.status(401).json({ error: "NOT_SIGNED_IN" });
}

router.get("/student/me", requireStudent, async (req: Request, res: Response) => {
  res.setHeader("Cache-Control", "no-store");
  const email = req.session.studentEmail as string;
  try {
    const { rows: orders } = await pool.query(
      `SELECT o.id, o.course_slug, o.mode, o.plan, o.status, o.first_name,
              o.total_jod, o.total_usd, o.paid_jod, o.remaining_jod, o.currency, o.created_at,
              c.name_ar AS course_name_ar,
              h.start_date, h.end_date, h.days_ar, h.time_24, h.time_ar, h.platform, h.trainer_name
         FROM orders o
         LEFT JOIN courses c ON c.slug = o.course_slug
         LEFT JOIN cohorts h ON h.id = o.cohort_id
        WHERE lower(o.email) = $1 AND o.status = ANY($2::text[])
        ORDER BY h.start_date DESC NULLS LAST, o.created_at DESC`,
      [email, ENROLLED_STATUSES],
    );
    const ids = orders.map(o => o.id);
    const { rows: inst } = ids.length
      ? await pool.query(
          `SELECT order_id, seq, amount_jod, amount_usd, paid_at, due_at
             FROM installments WHERE order_id = ANY($1::text[]) ORDER BY order_id, seq`,
          [ids],
        )
      : { rows: [] as any[] };

    const dateOnly = (d: unknown) => (d instanceof Date ? d.toISOString().slice(0, 10) : (d as string | null) ?? null);
    res.json({
      email,
      firstName: orders.find(o => o.first_name)?.first_name ?? null,
      orders: orders.map(o => {
        const own = inst.filter(i => i.order_id === o.id);
        const paidUsd = own.filter(i => i.paid_at).reduce((s, i) => s + Number(i.amount_usd ?? 0), 0);
        return {
          id: o.id,
          courseSlug: o.course_slug,
          courseNameAr: o.course_name_ar ?? null,
          mode: o.mode,
          plan: o.plan,
          status: o.status,
          currency: o.total_usd != null && o.mode === "live" ? "USD" : "JOD",
          totalJOD: o.total_jod,
          paidJOD: o.paid_jod,
          remainingJOD: o.remaining_jod,
          totalUSD: o.total_usd,
          paidUSD: o.total_usd != null ? paidUsd : null,
          remainingUSD: o.total_usd != null ? Math.max(0, o.total_usd - paidUsd) : null,
          createdAt: o.created_at,
          cohort: o.start_date ? {
            startDate: dateOnly(o.start_date),
            endDate: dateOnly(o.end_date),
            daysAr: o.days_ar,
            time24: o.time_24,
            timeAr: o.time_ar,
            platform: o.platform,
            trainerName: o.trainer_name,
          } : null,
          installments: own.map(i => ({
            seq: i.seq,
            amountJOD: i.amount_jod != null ? Number(i.amount_jod) : null,
            amountUSD: i.amount_usd != null ? Number(i.amount_usd) : null,
            paidAt: i.paid_at,
            dueAt: dateOnly(i.due_at),
          })),
        };
      }),
    });
  } catch (err) {
    logger.error({ err }, "student me failed");
    res.status(500).json({ error: "SERVER_ERROR" });
  }
});

router.post("/student/logout", (req: Request, res: Response) => {
  if (req.session) delete req.session.studentEmail;
  req.session.save(() => res.json({ ok: true }));
});

export default router;
