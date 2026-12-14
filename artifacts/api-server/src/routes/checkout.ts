import { Router } from "express";
import { db, pool, ordersTable, holdsTable } from "@workspace/db";
import { eq, or } from "drizzle-orm";
import { getStripeCredentials, getUncachableStripeClient, getStripeSync } from "../lib/stripeClient.js";
import {
  CHARGE_CURRENCY,
  DEPOSIT_JOD,
  jodToChargeUSD,
  toMinorUSD,
  splitInstallments,
} from "../lib/currency.js";
import { COURSE_NAMES, validateCohort, voiceMasterclassInstallments, voiceMasterclassPlan, liveDepositInstallments, liveFirstHalfUSD, liveTwoPaymentInstallments } from "../lib/pricing.js";
import { rateLimit } from "../lib/rateLimit.js";
import {
  createHold,
  setHoldSession,
  releaseHoldBySession,
  releaseHold,
  generateOrderId,
  orderExistsForSession,
  getCohortSeats,
  countActiveHolds,
  createOrderWithSeat,
} from "../lib/orderUtils.js";
import type { CustomerInfo, InstallmentRecord } from "@workspace/db";
import { logger } from "../lib/logger.js";
import { normDaysAr, normTimeAr } from "../lib/cohortText.js";
import { notifyOrderCompleted, sendWhatsAppNotification } from "../lib/whatsapp.js";
import { sendOrderConfirmation } from "../lib/email.js";
import {
  validateDiscountCode,
  applyDiscount,
  claimDiscountReservation,
  releaseDiscountReservation,
  completeDiscountReservation,
  DISCOUNT_ERROR_AR,
  type ValidDiscount,
  type DiscountError,
} from "../lib/discounts.js";

// First instalment for the live (online) 3-payment plan — must match PaymentModal.tsx DEPOSIT_USD
const DEPOSIT_USD_LIVE = 250;

// Extend express-session with checkout-specific fields
declare module "express-session" {
  interface SessionData {
    stripeSessionIds?: string[]; // Stripe session IDs initiated by this browser session
    holdIds?: string[];          // seat holds this browser created (released when it retries)
  }
}

const router = Router();

/** Resolve an optional consultant referral id — returns the id only if it
 *  points to an active consultant account; otherwise null (never blocks checkout). */
async function resolveConsultantRef(ref: unknown): Promise<number | null> {
  const id = Number(ref);
  if (!Number.isInteger(id) || id <= 0) return null;
  try {
    const { rows } = await pool.query(
      `SELECT id FROM consultant_accounts WHERE id = $1 AND is_active = TRUE`,
      [id],
    );
    return rows.length ? id : null;
  } catch {
    return null;
  }
}

const BASE_URL =
  process.env.BASE_URL ??
  process.env.STRIPE_WEBHOOK_BASE_URL ??
  process.env.RENDER_EXTERNAL_URL ??
  "";

// ── Rate limits on public checkout endpoints (per visitor IP) ──
// Guessing discount codes, reserving seats/codes in bulk, and hammering
// Stripe through the status endpoints are all cut off here.
router.use("/checkout/validate-discount", rateLimit({
  name: "discount", windowMs: 10 * 60_000, max: 15,
  message: "محاولات كثيرة لكود الخصم. انتظر عشر دقائق ثمّ حاول مجدداً.",
}));
router.use(["/checkout/session", "/checkout/payment-intent"], rateLimit({
  name: "pay", windowMs: 10 * 60_000, max: 8,
  message: "محاولات دفع كثيرة من هذا الجهاز. انتظر قليلاً أو راسلنا على واتساب.",
}));
router.use(["/checkout/status", "/checkout/pi-status"], rateLimit({ name: "status", windowMs: 10 * 60_000, max: 150 }));
router.use("/checkout/alert-team", rateLimit({ name: "alert", windowMs: 60 * 60_000, max: 5 }));

const STRIPE_SESSION_ID = /^cs_(?:test|live)_[A-Za-z0-9]{10,200}$/;
const STRIPE_PI_ID = /^pi_[A-Za-z0-9]{10,100}$/;

/** What the success pages need — never the phone, email or the team's notes. */
function publicOrder(o: typeof ordersTable.$inferSelect) {
  const c = (o.customer ?? {}) as Partial<CustomerInfo>;
  return {
    id: o.id, courseSlug: o.courseSlug, cohortId: o.cohortId, mode: o.mode, plan: o.plan, status: o.status,
    totalJOD: o.totalJOD, totalUSD: o.totalUSD, paidJOD: o.paidJOD, remainingJOD: o.remainingJOD,
    chargedUsd: o.chargedUsd,
    customer: { firstName: o.firstName ?? c.firstName ?? "", lastName: o.lastName ?? c.lastName ?? "" },
  };
}

// Buyers already on the payment page hold a seat for up to 30 minutes.
const SEATS_HELD_MESSAGE = "المقاعد المتبقية محجوزة مؤقتاً لأشخاص يدفعون الآن. جرّب بعد نصف ساعة، أو راسلنا على واتساب لنضعك على قائمة الانتظار.";

// ── POST /checkout/validate-discount ──────────────────────
// Dry-run: validate a discount code and return the discounted totals.
// Does NOT claim any use; safe to call multiple times.
// Retired offers cannot start new purchases; historical payment completion stays intact.
router.use(["/checkout/session", "/checkout/payment-intent", "/checkout/validate-discount"], (req, res, next) => {
  if (req.method === "POST" && ["masar-khataba", "public-speaking"].includes(req.body?.courseSlug)) {
    res.status(400).json({ error: "الدورة غير متاحة للحجز", code: "COURSE_UNAVAILABLE" });
    return;
  }
  next();
});

router.post("/checkout/validate-discount", async (req, res) => {
  try {
    const { code, courseSlug, mode } = req.body as {
      code?: string;
      courseSlug?: string;
      mode?: "onsite" | "live";
    };
    if (!code || !courseSlug || !mode) {
      res.status(400).json({ error: "code, courseSlug, mode مطلوبة" });
      return;
    }

    // Get course prices
    const { rows: courseRows } = await pool.query<{
      onsite_price_jod: number | null;
      live_price_usd: number | null;
      onsite_enabled: boolean;
      live_enabled: boolean;
    }>(
      `SELECT onsite_price_jod, live_price_usd, onsite_enabled, live_enabled
       FROM courses WHERE slug = $1 AND status != 'archived'`,
      [courseSlug],
    );
    const courseRow = courseRows[0];
    if (!courseRow) {
      res.status(400).json({ error: "الدورة غير متاحة" });
      return;
    }

    let discount;
    try {
      discount = await validateDiscountCode(code, courseSlug);
    } catch (err: unknown) {
      const rawCode = err instanceof Error ? err.message : "";
      const errCode = Object.hasOwn(DISCOUNT_ERROR_AR, rawCode)
        ? rawCode as DiscountError
        : null;
      res.status(400).json({
        error: errCode ? DISCOUNT_ERROR_AR[errCode] : "كود الخصم غير صالح",
        code: errCode ?? "INVALID_DISCOUNT",
      });
      return;
    }

    // Compute discounted amounts
    let totalJOD: number | null = null;
    let totalUSD: number | null = null;
    let label = "";

    if (courseSlug === "masar-soti") {
      // One USD price for both modes; only masterclass-specific codes apply (no stacking with course codes).
      if (discount.appliesTo !== "masar-soti" || courseRow.live_price_usd == null) {
        res.status(400).json({ error: "هذا الكود لا ينطبق على الماستركلاس", code: "CODE_WRONG_COURSE" });
        return;
      }
      totalUSD = Math.round(applyDiscount(courseRow.live_price_usd, discount));
      label = discount.type === "percent"
        ? `خصم ${discount.value}% — السعر $${totalUSD}`
        : `خصم $${discount.value} — السعر $${totalUSD}`;
    } else if (mode === "live" && courseRow.live_price_usd != null) {
      const orig = courseRow.live_price_usd;
      totalUSD = Math.round(applyDiscount(orig, discount));
      const saved = orig - totalUSD;
      label = discount.type === "percent"
        ? `خصم ${discount.value}% — وفّرت $${saved}`
        : `خصم $${discount.value} — المبلغ $${totalUSD}`;
    } else if (mode === "onsite" && courseRow.onsite_price_jod != null) {
      const orig = courseRow.onsite_price_jod;
      totalJOD = Math.round(applyDiscount(orig, discount));
      const saved = orig - totalJOD;
      label = discount.type === "percent"
        ? `خصم ${discount.value}% — وفّرت ${saved} د.أ`
        : `خصم ${discount.value} د.أ — المبلغ ${totalJOD} د.أ`;
    } else {
      res.status(400).json({ error: "طريقة الحضور غير متاحة" });
      return;
    }

    res.json({ ok: true, totalUSD, totalJOD, label });
  } catch (err) {
    logger.error({ err }, "validate-discount failed");
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ── POST /checkout/session ─────────────────────────────────
/** Masterclass landing pages — where Stripe's "back" goes for these slugs. */
const MASTERCLASS_PAGES: Record<string, string> = {
  "masar-soti": "/masterclass-voice",
  "masar-elami": "/masterclass-elam",
  "masar-khataba": "/masterclass-khataba",
};

router.post("/checkout/session", async (req, res) => {
  let reservedOrderId: string | null = null;
  try {
    const {
      cohortId,
      courseSlug,
      mode,
      plan = "deposit",
      // ⛔ cohortCapacity / cohortEnrolled are intentionally NOT accepted from
      // the browser — all capacity decisions come from cohort_seats in DB only.
      cohortStartAr,
      cohortDays,
      cohortTimeAr,
      cohortTrainer,
      cohortPlatform,
      trackSlug,
      customer,
      discountCode,
      consultantRef,
    } = req.body as {
      cohortId: number;
      courseSlug: string;
      mode: "onsite" | "live";
      plan?: "full" | "deposit";
      cohortStartAr: string;
      cohortDays: string;
      cohortTimeAr: string;
      cohortTrainer: string;
      cohortPlatform: string;
      trackSlug?: string;
      customer: CustomerInfo;
      discountCode?: string;
      consultantRef?: number;
    };

    if (courseSlug === "masar-soti" && !["deposit", "full"].includes(plan)) {
      res.status(400).json({ error: "خطة الدفع غير صالحة" }); return;
    }
    const { rows: courseRows } = await pool.query<{
      onsite_price_jod: number | null;
      live_price_usd: number | null;
      onsite_enabled: boolean;
      live_enabled: boolean;
    }>(
      `SELECT onsite_price_jod, live_price_usd, onsite_enabled, live_enabled
       FROM courses WHERE slug = $1 AND status != 'archived'`,
      [courseSlug],
    );
    const courseRow = courseRows[0];
    if (!courseRow) {
      res.status(400).json({ error: "الدورة غير متاحة للحجز", code: "COURSE_UNAVAILABLE" });
      return;
    }
    if ((mode === "onsite" && !courseRow.onsite_enabled) ||
        (mode === "live" && !courseRow.live_enabled)) {
      res.status(400).json({ error: "طريقة الحضور غير متاحة لهذه الدورة", code: "MODE_NOT_AVAILABLE" });
      return;
    }
    let discount: ValidDiscount | null = null;
    if (discountCode) {
      try {
        discount = await validateDiscountCode(discountCode, courseSlug);
      } catch (err: unknown) {
        const rawCode = err instanceof Error ? err.message : "";
        const code = Object.hasOwn(DISCOUNT_ERROR_AR, rawCode)
          ? rawCode as DiscountError
          : null;
        res.status(400).json({
          error: code ? DISCOUNT_ERROR_AR[code] : "كود الخصم غير صالح",
          code: code ?? "INVALID_DISCOUNT",
        });
        return;
      }
    }

    if (courseSlug === "masar-soti" && discount && discount.appliesTo !== "masar-soti") {
      res.status(400).json({ error: "هذا الكود لا ينطبق على الماستركلاس", code: "CODE_WRONG_COURSE" });
      return;
    }

    // ── Consultant referral (optional, never blocks checkout) ─
    const consultantId = await resolveConsultantRef(consultantRef);

    // ── Server-side cohort validation — reject mismatched / unknown cohorts ─
    let validCohortId: number;
    try {
      validCohortId = await validateCohort(courseSlug, mode, cohortId, trackSlug);
    } catch (err: any) {
      const code = err?.message ?? "COHORT_MISMATCH";
      logger.warn({ courseSlug, mode, cohortId, code }, "Cohort validation failed");
      res.status(400).json({ error: "cohort/course/mode مجموعة غير مسموح بها", code });
      return;
    }

    // Use the server-validated cohortId for all downstream operations
    // A buyer retrying from this browser gives back the seat they held before,
    // so their own earlier attempt never blocks them from the last seat.
    for (const id of req.session.holdIds ?? []) await releaseHold(id);
    req.session.holdIds = [];
    const seats = await getCohortSeats(validCohortId);
    if (!seats.isOpen || seats.enrolled >= seats.capacity) {
      res.status(409).json({ error: "CAP_REACHED", message: "نفدت مقاعد هذه الدفعة" });
      return;
    }
    if (seats.enrolled + await countActiveHolds(validCohortId) >= seats.capacity) {
      res.status(409).json({ error: SEATS_HELD_MESSAGE, code: "SEATS_HELD" });
      return;
    }

    const courseName = COURSE_NAMES[courseSlug] ?? courseSlug;
    const modeLabel  = mode === "onsite" ? "حضوري" : "أونلاين مباشر";

    let totalJOD = 0, totalUSD = 0, chargeUSD = 0;
    let paidJOD = 0, remainingJOD = 0;
    let installments: InstallmentRecord[] = [];
    let effectivePlan: "full" | "deposit" = plan;

    if (mode === "live") {
      // Price from DB (not hardcoded map)
      totalUSD = courseRow.live_price_usd!;
      if (discount) totalUSD = Math.round(applyDiscount(totalUSD, discount));
      // Online masterclasses: $250 deposit + two instalments. Other online
      // courses: two halves. Otherwise paid in full (the browser's "plan" is not trusted).
      if (effectivePlan === "deposit" && courseSlug in MASTERCLASS_PAGES) {
        // 3-instalment plan: $250 now, two future Stripe charges
        chargeUSD    = DEPOSIT_USD_LIVE;
        installments = [
          { seq: 1, amountJOD: 0, method: "stripe", paidAt: null },
          { seq: 2, amountJOD: 0, method: "stripe", paidAt: null },
          { seq: 3, amountJOD: 0, method: "stripe", paidAt: null },
        ];
      } else if (effectivePlan === "deposit") {
        // 2-payment plan: half now, half later
        chargeUSD    = liveFirstHalfUSD(totalUSD);
        installments = [
          { seq: 1, amountJOD: 0, method: "stripe", paidAt: null },
          { seq: 2, amountJOD: 0, method: "stripe", paidAt: null },
        ];
      } else {
        effectivePlan = "full";
        chargeUSD    = totalUSD;
        installments = [{ seq: 1, amountJOD: 0, method: "stripe", paidAt: null }];
      }
    } else {
      // Price from DB (not hardcoded map)
      totalJOD = courseRow.onsite_price_jod!;
      if (discount) {
        // Integer JOD (total_jod column is integer)
        totalJOD = Math.round(applyDiscount(totalJOD, discount));
        // Deposit invariant: the fixed deposit is always charged, so the
        // discounted total can never drop below it (remaining stays >= 0)
        if (effectivePlan === "deposit") totalJOD = Math.max(totalJOD, DEPOSIT_JOD);
      }
      const [dep, inst2, inst3] = splitInstallments(totalJOD);
      if (effectivePlan === "full") {
        chargeUSD    = jodToChargeUSD(totalJOD);
        paidJOD      = totalJOD;
        installments = [{ seq: 1, amountJOD: totalJOD, method: "stripe", paidAt: null }];
      } else {
        chargeUSD    = jodToChargeUSD(DEPOSIT_JOD);
        paidJOD      = DEPOSIT_JOD;
        remainingJOD = totalJOD - DEPOSIT_JOD;
        installments = [
          { seq: 1, amountJOD: dep,   method: "stripe", paidAt: null },
          { seq: 2, amountJOD: inst2, method: "stripe", paidAt: null },
          { seq: 3, amountJOD: inst3, method: "stripe", paidAt: null },
        ];
      }
    }

    if (courseSlug === "masar-soti") {
      // Same USD plan for both modes, priced from the admin panel's live price.
      totalJOD = paidJOD = remainingJOD = 0;
      // A masterclass code (e.g. BASICS150 for basics graduates) lowers the list price before the plan split.
      const listUSD = discount
        ? Math.round(applyDiscount(courseRow.live_price_usd!, discount))
        : courseRow.live_price_usd!;
      ({ totalUSD, chargeUSD } = voiceMasterclassPlan(listUSD, effectivePlan));
      installments = [];
    }
    // ── Create hold ──────────────────────────────────────────
    const holdId  = await createHold(validCohortId);
    req.session.holdIds = [...(req.session.holdIds ?? []), holdId];
    const orderId = await generateOrderId();

    // ── Claim the discount use BEFORE issuing a discounted payment ──
    if (discount) {
      const claimed = await claimDiscountReservation(discount.code, orderId, 60);
      if (!claimed) {
        res.status(400).json({ error: DISCOUNT_ERROR_AR.CODE_EXHAUSTED, code: "CODE_EXHAUSTED" });
        return;
      }
      reservedOrderId = orderId;
    }
      const stripe = await getUncachableStripeClient();

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      locale: "auto",
      // Keep the hosted Checkout focused on cards and card wallets.
      // Apple Pay, Google Pay, and Link remain available through `card`
      // when Stripe and the customer's device support them.
      payment_method_types: ["card"],
      client_reference_id: orderId,
      customer_email: customer.email || undefined,
      line_items: [{
        quantity: 1,
        price_data: {
          currency: CHARGE_CURRENCY,
          unit_amount: toMinorUSD(chargeUSD),
          product_data: {
            name: `${courseName} — ${modeLabel}`,
            description: `الدفعة #${validCohortId} · تبدأ ${cohortStartAr} · ${cohortDays} · ${cohortTimeAr} · ${cohortTrainer}`,
          },
        },
      }],
      metadata: {
        holdId, orderId,
        cohortId:      String(validCohortId),
        courseSlug,    mode,
        plan:          effectivePlan,
        paymentType:   effectivePlan,
        remainingUSD:  String(Math.max(0, totalUSD - chargeUSD)),
        courseName,
        totalJOD:      String(totalJOD),
        totalUSD:      String(totalUSD),
        chargeUSD:     String(chargeUSD),
        paidJOD:       String(paidJOD),
        remainingJOD:  String(remainingJOD),
        firstName:     customer.firstName,
        lastName:      customer.lastName ?? "",
        email:         customer.email ?? "",
        phone:         customer.phone,
        country:       customer.country,
        city:          customer.city ?? "",
        cohortStartAr: cohortStartAr ?? "",
        cohortDays:    cohortDays ?? "",
        cohortTimeAr:  cohortTimeAr ?? "",
        cohortTrainer: cohortTrainer ?? "",
        cohortPlatform: cohortPlatform ?? "",
        discountCode:  discount?.code ?? "",
        consultantId:  consultantId ? String(consultantId) : "",
      },
      // "hosted" tells onPaymentIntentSucceeded to leave this payment to
      // checkout.session.completed (otherwise it would create an empty twin order).
      payment_intent_data: {
        description: `كاسيت أكاديمي — طلب ${orderId}`,
        metadata: { source: "hosted", orderRef: orderId },
      },
      success_url: `${BASE_URL}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url:  `${BASE_URL}${MASTERCLASS_PAGES[courseSlug] ?? `/courses/${courseSlug}`}`,
      expires_at:  Math.floor(Date.now() / 1000) + 30 * 60,
    });

    await setHoldSession(holdId, session.id);

    // Record this Stripe session as belonging to the current browser session
    if (!req.session.stripeSessionIds) req.session.stripeSessionIds = [];
    req.session.stripeSessionIds.push(session.id);

    res.json({ url: session.url, sessionId: session.id });
  } catch (err: any) {
    // Failure after the claim — return the reserved discount use
    if (reservedOrderId) {
      await releaseDiscountReservation(reservedOrderId).catch(() => {});
    }
    logger.error({ err }, "checkout/session error");
    res.status(500).json({ error: "خطأ في إنشاء جلسة الدفع" });
  }
});

// ── GET /checkout/status ───────────────────────────────────
router.get("/checkout/status", async (req, res) => {
  const { session_id } = req.query as { session_id: string };
  if (!session_id || !STRIPE_SESSION_ID.test(session_id)) {
    res.status(400).json({ error: "session_id مطلوب" });
    return;
  }

  // Note: session_id is an unguessable Stripe ID (cs_xxx…). We removed the
  // cookie-based ownership check because Stripe's redirect can lose the cookie
  // in some browsers / cross-origin flows. Rate-limiting (task #100) will
  // protect this endpoint instead.
  try {
    // 1. Fast path: order already created (by webhook or a previous status check)
    // Search both columns: legacy sessionId and canonical stripeSessionId
    const [existingOrder] = await db
      .select()
      .from(ordersTable)
      .where(or(eq(ordersTable.sessionId, session_id), eq(ordersTable.stripeSessionId, session_id)))
      .limit(1);

    if (existingOrder) {
      res.json({ status: existingOrder.status, order: publicOrder(existingOrder) });
      return;
    }

    // 2. Order not in DB yet — ask Stripe directly so we don't wait for webhook
    // ⚠️ فصل خطأ Stripe API عن خطأ إنشاء الطلب حتى لا يُعاد "pending" حين الطلب موجود فعلًا
    let stripeSession: import("stripe").Stripe.Checkout.Session | null = null;
    try {
      const stripe = await getUncachableStripeClient();
      stripeSession = await stripe.checkout.sessions.retrieve(session_id);
    } catch (stripeErr) {
      logger.warn({ stripeErr, session_id }, "Stripe session fetch failed in checkout/status");
    }

    if (stripeSession?.payment_status === "paid") {
      try {
        await onSessionCompleted(stripeSession);
      } catch (e) {
        logger.warn({ e, session_id }, "onSessionCompleted error in checkout/status polling");
      }
      const [newOrder] = await db
        .select()
        .from(ordersTable)
        .where(or(eq(ordersTable.sessionId, session_id), eq(ordersTable.stripeSessionId, session_id)))
        .limit(1);

      if (newOrder) {
        res.json({ status: newOrder.status, order: publicOrder(newOrder) });
        return;
      }
    }

    res.json({ status: "pending" });
  } catch (err) {
    logger.error({ err }, "checkout/status error");
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ── POST /checkout/alert-team ─────────────────────────────
// Called by the success page when 20s pass with no confirmed order.
// Logs to DB so the admin panel can surface unresolved sessions.
router.post("/checkout/alert-team", async (req, res) => {
  const { sessionId } = req.body as { sessionId?: string };
  if (!sessionId || !STRIPE_SESSION_ID.test(sessionId)) { res.status(400).json({ error: "sessionId غير صالح" }); return; }
  try {
    // Table is created at startup (ensureSchema).
    await pool.query(
      `INSERT INTO missed_webhooks (session_id) VALUES ($1) ON CONFLICT DO NOTHING`,
      [sessionId],
    );
    logger.warn({ sessionId }, "Team alert: no order after 20s — saved to missed_webhooks");
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "alert-team error");
    res.status(500).json({ error: "server error" });
  }
});

// ── Webhook verification + async dispatch ─────────────────
// Stripe signs every delivery with the secret of the endpoint it was sent to.
// kaseet.com/api/stripe/webhook may be registered more than once (the
// stripe-sync managed endpoint plus a manually created one), each with its own
// secret, so a single STRIPE_WEBHOOK_SECRET can't verify every delivery.
// Candidates: STRIPE_WEBHOOK_SECRET first, then the managed endpoint secrets
// for the *current* Stripe account only (test-account endpoints stay rejected).
async function webhookSecretCandidates(
  stripeSync: Awaited<ReturnType<typeof getStripeSync>>,
): Promise<string[]> {
  const secrets: string[] = [];
  const configured = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (configured) secrets.push(configured);
  try {
    const accountId = await stripeSync.getAccountId();
    const { rows } = await pool.query<{ secret: string | null }>(
      `SELECT secret FROM stripe._managed_webhooks
        WHERE account_id = $1 AND secret IS NOT NULL
        ORDER BY created DESC`,
      [accountId],
    );
    for (const { secret } of rows) {
      if (secret && !secrets.includes(secret)) secrets.push(secret);
    }
  } catch (err) {
    logger.warn({ err }, "Could not load managed Stripe webhook secrets");
  }
  return secrets;
}

// Called from app.ts — must return the verified event so app can respond 200
// before we process business logic.
export async function verifyStripeWebhook(
  rawBody: Buffer,
  signature: string,
): Promise<import("stripe").Stripe.Event> {
  const stripeSync = await getStripeSync();
  const secrets = await webhookSecretCandidates(stripeSync);
  if (secrets.length === 0) {
    throw new Error("No Stripe webhook secret configured");
  }

  const stripe = await getUncachableStripeClient();
  let event: import("stripe").Stripe.Event | null = null;
  let lastError: unknown = null;
  for (const secret of secrets) {
    try {
      event = await stripe.webhooks.constructEventAsync(rawBody, signature, secret);
      break;
    } catch (err) {
      lastError = err; // wrong secret for this endpoint — try the next one
    }
  }
  if (!event) throw lastError ?? new Error("Stripe webhook signature verification failed");

  await stripeSync.processEvent(event); // sync Stripe tables (what processWebhook did)
  return event;
}

// ── Business logic — runs AFTER 200 is sent to Stripe ─────
export async function processWebhookEvent(
  event: import("stripe").Stripe.Event,
): Promise<void> {
  try {
    if (event.type === "payment_intent.succeeded") {
      await onPaymentIntentSucceeded(event.data.object as import("stripe").Stripe.PaymentIntent);
    } else if (event.type === "checkout.session.completed") {
      await onSessionCompleted(event.data.object as import("stripe").Stripe.Checkout.Session);
    } else if (event.type === "checkout.session.expired") {
      const s = event.data.object as import("stripe").Stripe.Checkout.Session;
      await releaseHoldBySession(s.id);
      // Abandoned checkout — return the reserved discount use (idempotent)
      if (s.metadata?.orderId && s.metadata?.discountCode) {
        await releaseDiscountReservation(s.metadata.orderId);
      }
    } else if (event.type === "payment_intent.canceled") {
      const pi = event.data.object as import("stripe").Stripe.PaymentIntent;
      if (pi.metadata?.orderId && pi.metadata?.discountCode) {
        await releaseDiscountReservation(pi.metadata.orderId);
      }
    } else if (event.type === "charge.refunded") {
      const charge = event.data.object as import("stripe").Stripe.Charge;
      const pi = typeof charge.payment_intent === "string" ? charge.payment_intent : null;
      if (pi) {
        const full = charge.refunded === true || (charge.amount_refunded ?? 0) >= charge.amount;
        const client = await pool.connect();
        try {
          await client.query("BEGIN");
          const { rows } = await client.query(
            "SELECT id, status, cohort_id FROM orders WHERE payment_intent = $1 OR stripe_payment_id = $1 FOR UPDATE", [pi]);
          for (const o of rows) {
            if (o.status === "refunded") continue;
            if (!full) {
              // Partial refund: the student stays enrolled — leave a note for the team to review.
              const note = `استرداد جزئي من Stripe: $${((charge.amount_refunded ?? 0) / 100).toFixed(2)} من $${(charge.amount / 100).toFixed(2)}`;
              await client.query(
                "UPDATE orders SET notes = concat_ws(chr(10), NULLIF(notes, ''), $2::text), updated_at = NOW() WHERE id = $1 AND position($2::text in COALESCE(notes, '')) = 0",
                [o.id, note]);
              continue;
            }
            await client.query("UPDATE orders SET status = 'refunded', updated_at = NOW() WHERE id = $1", [o.id]);
            if (["deposit_paid", "partially_paid", "paid_full", "completed"].includes(o.status)) {
              await client.query(
                "UPDATE cohort_seats SET enrolled = GREATEST(enrolled - 1, 0), updated_at = NOW() WHERE cohort_id = $1", [o.cohort_id]);
            }
          }
          await client.query("COMMIT");
        } catch (e) {
          await client.query("ROLLBACK");
          throw e;
        } finally {
          client.release();
        }
      }
    } else if (event.type === "charge.dispute.created") {
      const dispute = event.data.object as import("stripe").Stripe.Dispute;
      logger.error({ dispute }, "⚠️ STRIPE DISPUTE CREATED — needs manual review");
      sendWhatsAppNotification(
        `⚠️ اعتراض على دفعة في Stripe\nالمبلغ: $${(dispute.amount / 100).toFixed(2)}\nالسبب: ${dispute.reason}\nيجب الرد من لوحة Stripe قبل الموعد النهائي.`,
      ).catch(() => {});
    }
  } catch (err) {
    logger.error({ err, eventType: event.type, eventId: event.id }, "Webhook processing error");
    throw err; // → 500 to Stripe, which retries the event
  }
}

/**
 * The checkout form only asks for name + phone; Stripe's hosted page collects
 * the email (and Apple/Google Pay supply it). Fill gaps in our metadata from
 * what the buyer gave Stripe, so receipts, the admin and the Sheet still get
 * an email address.
 */
export function sessionCustomerMeta(
  s: Pick<import("stripe").Stripe.Checkout.Session, "metadata" | "customer_details">,
): Record<string, string> {
  const meta: Record<string, string> = { ...(s.metadata ?? {}) };
  const details = s.customer_details;
  if (!meta.email?.trim() && details?.email) meta.email = details.email;
  if (!meta.phone?.trim() && details?.phone) meta.phone = details.phone.replace(/\D/g, "");
  if (!meta.firstName?.trim() && details?.name) {
    const [first, ...rest] = details.name.trim().split(/\s+/);
    meta.firstName = first ?? "";
    if (!meta.lastName?.trim()) meta.lastName = rest.join(" ");
  }
  return meta;
}

// Exported so the polling path (/checkout/status) and tests can call it directly.
export async function onSessionCompleted(s: import("stripe").Stripe.Checkout.Session) {
  // Idempotency guard (also inside createOrderWithSeat transaction)
  if (await orderExistsForSession(s.id)) return;

  const meta = sessionCustomerMeta(s);
  const mode     = (meta.mode ?? "live") as "onsite" | "live";
  const plan     = (meta.plan ?? "full") as "full" | "deposit";
  const totalJOD = parseInt(meta.totalJOD ?? "0", 10);
  const totalUSD = parseInt(meta.totalUSD ?? "0", 10);
  const chargedUsd = parseFloat(meta.chargeUSD ?? String((s.amount_total ?? 0) / 100));
  const voiceMasterclassUSD = meta.courseSlug === "masar-soti" && totalJOD === 0 && totalUSD > 0;

  let paidJOD = 0, remainingJOD = 0, status: string;
  if (voiceMasterclassUSD) {
    status = plan === "deposit" ? "deposit_paid" : "paid_full";
  } else if (mode === "live" && plan === "deposit") {
    // $250 deposit on an online masterclass, or the first half of another online course — the rest is still owed.
    status = "deposit_paid";
  } else if (mode === "live") {
    status = "paid_full";
  } else if (plan === "full") {
    status = "paid_full";
    paidJOD = totalJOD;
  } else {
    status = "deposit_paid";
    paidJOD = DEPOSIT_JOD;
    remainingJOD = totalJOD - DEPOSIT_JOD;
  }

  const [dep, inst2, inst3] =
    mode === "live" ? [0, 0, 0] :
    plan === "full" ? [totalJOD, 0, 0] :
    splitInstallments(totalJOD);

  const now = new Date().toISOString();
  let installments: InstallmentRecord[];
  if (voiceMasterclassUSD) {
    installments = voiceMasterclassInstallments(totalUSD, plan, now);
  } else if (mode === "live" && plan === "deposit") {
    installments = (meta.courseSlug ?? "") in MASTERCLASS_PAGES
      ? liveDepositInstallments(totalUSD, chargedUsd, now)
      : liveTwoPaymentInstallments(totalUSD, chargedUsd, now);
  } else if (mode === "live") {
    installments = [{ seq: 1, amountJOD: 0, method: "stripe", paidAt: now }];
  } else if (plan === "full") {
    installments = [{ seq: 1, amountJOD: dep, method: "stripe", paidAt: now }];
  } else {
    installments = [
      { seq: 1, amountJOD: dep,   method: "stripe", paidAt: now },
      { seq: 2, amountJOD: inst2, method: "cash",   paidAt: null },
      { seq: 3, amountJOD: inst3, method: "cash",   paidAt: null },
    ];
  }

  const orderId  = meta.orderId ?? await generateOrderId();
  const cohortId = parseInt(meta.cohortId ?? "0", 10);

  const result = await createOrderWithSeat({
    orderId,
    sessionId:       s.id,
    paymentIntent:   typeof s.payment_intent === "string" ? s.payment_intent : null,
    chargedUsd,
    courseSlug:      meta.courseSlug ?? "",
    cohortId,
    mode,
    plan,
    totalJOD,
    totalUSD,
    paidJOD,
    remainingJOD,
    amountPaidMinor: s.amount_total ?? 0,
    status,
    installments,
    customer: {
      firstName: meta.firstName ?? "",
      lastName:  meta.lastName ?? "",
      email:     meta.email || undefined,
      phone:     meta.phone ?? "",
      country:   meta.country ?? "",
      city:      meta.city || undefined,
    },
    holdId: meta.holdId || undefined,
    discountCode: meta.discountCode || undefined,
    consultantId: meta.consultantId ? parseInt(meta.consultantId, 10) : undefined,
  });

  // Consume the discount reservation (idempotent per orderId; also covers
  // "duplicate" results from webhook retries).
  if (meta.discountCode && meta.orderId && (result === "created" || result === "duplicate")) {
    completeDiscountReservation(meta.orderId, meta.discountCode)
      .then((outcome) => {
        if (outcome === "cap_exceeded") {
          logger.warn({ orderId: meta.orderId, code: meta.discountCode },
            "discount completed past max-uses (late payment after expiry) — needs manual review");
        }
      })
      .catch((err) => logger.warn({ err, orderId: meta.orderId }, "completeDiscountReservation failed"));
  }

  if (result === "overbooked") {
    // Cohort was full by the time webhook fired — create order with overbooked status
    logger.error(
      { orderId, cohortId },
      "⚠️ OVERBOOKED — seat sold to two buyers simultaneously, manual intervention needed",
    );
    sendWhatsAppNotification(
      `⚠️ دفع فوق سعة الدفعة\nالطلب: ${orderId}\nالدفعة: #${cohortId}\nالاسم: ${meta.firstName ?? ""} ${meta.lastName ?? ""}\nالهاتف: ${meta.phone ?? ""}\nالمطلوب: نقل الطالب إلى دفعة أخرى أو استرداد المبلغ من Stripe.`,
    ).catch(() => {});
    // Still store the order so the team can refund/move the student
    await db.insert(ordersTable).values({
      id:              orderId,
      sessionId:       s.id,
      stripeSessionId: s.id,
      paymentIntent:   typeof s.payment_intent === "string" ? s.payment_intent : null,
      stripePaymentId: typeof s.payment_intent === "string" ? s.payment_intent : null,
      courseSlug:      meta.courseSlug ?? "",
      cohortId,
      mode,
      plan,
      customer: {
        firstName: meta.firstName ?? "", lastName: meta.lastName ?? "",
        email: meta.email, phone: meta.phone ?? "", country: meta.country ?? "",
        city: meta.city,
      },
      firstName: meta.firstName ?? "",
      lastName:  meta.lastName ?? "",
      phone:     meta.phone ?? "",
      email:     meta.email || null,
      country:   meta.country ?? "",
      city:      meta.city || null,
      totalJOD,  totalUSD, paidJOD, remainingJOD,
      amountPaidMinor: s.amount_total ?? 0,
      chargedUsd:      String(chargedUsd),
      status:    "overbooked",
      installments,
    }).onConflictDoNothing();
  } else if (result === "created") {
    logger.info({ orderId, cohortId, status }, "Order created");
    // Fire-and-forget: notify team via WhatsApp — must not block payment processing
    notifyOrderCompleted({
      orderId,
      courseName: COURSE_NAMES[meta.courseSlug ?? ""] ?? meta.courseSlug ?? "",
      firstName:  meta.firstName ?? "",
      lastName:   meta.lastName ?? "",
      phone:      meta.phone ?? "",
      plan,
      mode,
      cohortId, amountUSD: chargedUsd, discountCode: meta.discountCode || null,
    }).catch((err) => logger.warn({ err }, "WhatsApp notification failed silently"));

    // ③ Email confirmation — fire-and-forget; failure must not block payment
    sendOrderConfirmation({
      orderId,
      firstName:    meta.firstName ?? "",
      lastName:     meta.lastName ?? "",
      courseName:   COURSE_NAMES[meta.courseSlug ?? ""] ?? meta.courseSlug ?? "",
      cohortDate:   meta.cohortStartAr ?? "",
      cohortDays:   meta.cohortDays ?? "",
      cohortTime:   meta.cohortTimeAr ?? "",
      trainerName:  meta.cohortTrainer ?? "",
      mode:         mode as "onsite" | "live",
      platform:     meta.cohortPlatform || (mode === "onsite" ? "استوديو كاسيت" : "Google Meet"),
      totalJOD,
        totalUSD,
      paidJOD,
      remainingJOD,
      plan:         plan as "full" | "deposit",
      chargedUSD:   chargedUsd,
      customerEmail: meta.email || null,
    }).catch((err) => logger.warn({ err }, "Email confirmation failed silently"));
  }
}

// ── GET /api/cohorts/seats — public, read-only ────────────────
// يُستخدم من الواجهة لعرض السعات والجدول الزمني الحقيقيين من قاعدة البيانات.
// الحالة (status) تُحسب حياً من تاريخ البدء — لا تُخزَّن أبداً — حتى لا تصبح
// قديمة بمرور الوقت بين استيراد وآخر لملف الإكسل.
router.get("/cohorts/seats", async (_req, res) => {
  try {
    const { rows } = await pool.query<{
      cohort_id: number; capacity: number; enrolled: number; is_open: boolean;
       course_slug: string; level: string; track_slug: string | null; mode: string; trainer_name: string;
      start_date: string; end_date: string; days_ar: string;
      time_24: string | null; time_ar: string | null; platform: string;
    }>(`
      SELECT s.cohort_id, s.capacity, s.enrolled, s.is_open,
              c.course_slug, c.level, c.track_slug, c.mode, c.trainer_name,
             to_char(c.start_date, 'YYYY-MM-DD') AS start_date,
             to_char(c.end_date,   'YYYY-MM-DD') AS end_date,
             c.days_ar, c.time_24, c.time_ar, c.platform
      FROM cohort_seats s
       JOIN cohorts c ON c.id = s.cohort_id
       JOIN courses course ON course.slug = c.course_slug
       WHERE c.is_active = true AND course.status = 'active'
    `);

    // Plain YYYY-MM-DD, string-compared against today in the same format —
    // avoids any UTC/local timezone shift from constructing Date objects.
    const todayIso = new Date().toISOString().slice(0, 10);

    // A cohort whose end date has passed is finished: it disappears from the
    // public site on its own (same rule as the admin "منتهية" tab, which still
    // lists it). Nothing is deleted from the database.
    const seats = rows.filter((row) => !row.end_date || row.end_date >= todayIso).map((row) => {
      const remaining = Math.max(0, row.capacity - row.enrolled);
      const started = row.start_date <= todayIso;
      return {
        cohortId:    row.cohort_id,
        capacity:    row.capacity,
        enrolled:    row.enrolled,
        remaining,
        fill:        Math.round((row.enrolled / Math.max(row.capacity, 1)) * 100),
        isOpen:      row.is_open,
        courseSlug:  row.course_slug,
        level:       row.level,
        trackSlug:   row.track_slug,
        mode:        row.mode,
        trainer:     row.trainer_name,
        start:       row.start_date,
        end:         row.end_date,
        days:        normDaysAr(row.days_ar),
        time24:      row.time_24,
        timeAr:      normTimeAr(row.time_ar),
        platform:    row.platform,
        status:      started ? "running" : "open",
      };
    });

    res.setHeader("Cache-Control", "no-store");
    res.json({ seats });
  } catch {
    // Graceful fallback — frontend falls back to static cohorts.json values
    res.json({ seats: [] });
  }
});

// ── GET /checkout/config — publishable key for frontend ───
router.get("/checkout/config", async (_req, res) => {
  try {
    const { secretKey, publishableKey: resolvedPublishableKey } = await getStripeCredentials();
    const publishableKey = process.env.STRIPE_PUBLISHABLE_KEY?.trim() || resolvedPublishableKey;
    if (!publishableKey) {
      logger.warn("STRIPE_PUBLISHABLE_KEY is missing");
      res.status(503).json({ error: "Stripe not configured" });
      return;
    }

    const secretMode = secretKey.startsWith("sk_test_") ? "test"
      : secretKey.startsWith("sk_live_") ? "live" : null;
    const publishableMode = publishableKey.startsWith("pk_test_") ? "test"
      : publishableKey.startsWith("pk_live_") ? "live" : null;
    if (secretMode && publishableMode && secretMode !== publishableMode) {
      logger.error({ secretMode, publishableMode }, "Stripe key modes do not match");
      res.status(503).json({ error: "Stripe not configured" });
      return;
    }

    res.json({ publishableKey });
  } catch (err) {
    logger.warn({ err }, "Stripe checkout config unavailable");
    res.status(503).json({ error: "Stripe not configured" });
  }
});

// ── POST /checkout/payment-intent — Stripe Elements flow ──
router.post("/checkout/payment-intent", async (req, res) => {
  let reservedOrderId: string | null = null;
  try {
    const {
      cohortId,
      courseSlug,
      mode,
      plan = "deposit",
      cohortStartAr,
      cohortDays,
      cohortTimeAr,
      cohortTrainer,
      cohortPlatform,
      trackSlug,
      customer,
      discountCode,
      consultantRef,
    } = req.body as {
      cohortId: number;
      courseSlug: string;
      mode: "onsite" | "live";
      plan?: "full" | "deposit";
      cohortStartAr: string;
      cohortDays: string;
      cohortTimeAr: string;
      cohortTrainer: string;
      cohortPlatform: string;
      trackSlug?: string;
      customer: CustomerInfo;
      discountCode?: string;
      consultantRef?: number;
    };

    if (courseSlug === "masar-soti" && !["deposit", "full"].includes(plan)) {
      res.status(400).json({ error: "خطة الدفع غير صالحة" }); return;
    }
    if (courseSlug === "masar-soti" && discountCode) {
      res.status(400).json({ error: "لا يمكن دمج خصم إضافي مع سعر الماستركلاس" }); return;
    }
    const { rows: courseRows2 } = await pool.query<{
      onsite_price_jod: number | null;
      live_price_usd: number | null;
      onsite_enabled: boolean;
      live_enabled: boolean;
    }>(
      `SELECT onsite_price_jod, live_price_usd, onsite_enabled, live_enabled
       FROM courses WHERE slug = $1 AND status != 'archived'`,
      [courseSlug],
    );
    const courseRow2 = courseRows2[0];
    if (!courseRow2) {
      res.status(400).json({ error: "الدورة غير متاحة للحجز", code: "COURSE_UNAVAILABLE" });
      return;
    }
    if ((mode === "onsite" && !courseRow2.onsite_enabled) ||
        (mode === "live" && !courseRow2.live_enabled)) {
      res.status(400).json({ error: "طريقة الحضور غير متاحة لهذه الدورة", code: "MODE_NOT_AVAILABLE" });
      return;
    }
    let discount: ValidDiscount | null = null;
    if (discountCode) {
      try {
        discount = await validateDiscountCode(discountCode, courseSlug);
      } catch (err: unknown) {
        const rawCode = err instanceof Error ? err.message : "";
        const code = Object.hasOwn(DISCOUNT_ERROR_AR, rawCode)
          ? rawCode as DiscountError
          : null;
        res.status(400).json({
          error: code ? DISCOUNT_ERROR_AR[code] : "كود الخصم غير صالح",
          code: code ?? "INVALID_DISCOUNT",
        });
        return;
      }
    }

    // ── Consultant referral (optional, never blocks checkout) ─
    const consultantId = await resolveConsultantRef(consultantRef);

    // ── Server-side cohort validation — reject mismatched / unknown cohorts ─
    let validCohortId: number;
    try {
      validCohortId = await validateCohort(courseSlug, mode, cohortId, trackSlug);
    } catch (err: any) {
      const code = err?.message ?? "COHORT_MISMATCH";
      logger.warn({ courseSlug, mode, cohortId, code }, "Cohort validation failed");
      res.status(400).json({ error: "cohort/course/mode مجموعة غير مسموح بها", code });
      return;
    }

    // Use the server-validated cohortId for all downstream operations
    // A buyer retrying from this browser gives back the seat they held before,
    // so their own earlier attempt never blocks them from the last seat.
    for (const id of req.session.holdIds ?? []) await releaseHold(id);
    req.session.holdIds = [];
    const seats = await getCohortSeats(validCohortId);
    if (!seats.isOpen || seats.enrolled >= seats.capacity) {
      res.status(409).json({ error: "CAP_REACHED", message: "نفدت مقاعد هذه الدفعة" });
      return;
    }
    if (seats.enrolled + await countActiveHolds(validCohortId) >= seats.capacity) {
      res.status(409).json({ error: SEATS_HELD_MESSAGE, code: "SEATS_HELD" });
      return;
    }

    const courseName = COURSE_NAMES[courseSlug] ?? courseSlug;
    const modeLabel  = mode === "onsite" ? "حضوري" : "أونلاين مباشر";

    let totalJOD = 0, totalUSD = 0, chargeUSD = 0;
    let effectivePlan: "full" | "deposit" = plan;

    if (mode === "live") {
      // Price from DB (not hardcoded map)
      totalUSD = courseRow2.live_price_usd!;
      if (discount) totalUSD = Math.round(applyDiscount(totalUSD, discount));
      if (effectivePlan === "deposit" && courseSlug in MASTERCLASS_PAGES) {
        chargeUSD = DEPOSIT_USD_LIVE;
      } else if (effectivePlan === "deposit") {
        chargeUSD = liveFirstHalfUSD(totalUSD);
      } else {
        effectivePlan = "full";
        chargeUSD = totalUSD;
      }
    } else {
      // Price from DB (not hardcoded map)
      totalJOD = courseRow2.onsite_price_jod!;
      if (discount) {
        totalJOD = Math.round(applyDiscount(totalJOD, discount));
        if (effectivePlan === "deposit") totalJOD = Math.max(totalJOD, DEPOSIT_JOD);
      }
      if (effectivePlan === "full") {
        chargeUSD = jodToChargeUSD(totalJOD);
      } else {
        chargeUSD = jodToChargeUSD(DEPOSIT_JOD);
      }
    }
    if (courseSlug === "masar-soti") {
      // Same USD plan for both modes, priced from the admin panel's live price.
      totalJOD = 0;
      ({ totalUSD, chargeUSD } = voiceMasterclassPlan(courseRow2.live_price_usd!, effectivePlan));
    }
    const paidJOD = mode === "onsite" && courseSlug !== "masar-soti"
      ? (effectivePlan === "full" ? totalJOD : DEPOSIT_JOD)
      : 0;
    const remainingJOD = mode === "onsite" && courseSlug !== "masar-soti" && effectivePlan === "deposit"
      ? totalJOD - paidJOD
      : 0;


    const holdId  = await createHold(validCohortId);
    req.session.holdIds = [...(req.session.holdIds ?? []), holdId];
    const orderId = await generateOrderId();

    // ── Claim the discount use BEFORE issuing a discounted payment ──
    if (discount) {
      const claimed = await claimDiscountReservation(discount.code, orderId, 60);
      if (!claimed) {
        res.status(400).json({ error: DISCOUNT_ERROR_AR.CODE_EXHAUSTED, code: "CODE_EXHAUSTED" });
        return;
      }
      reservedOrderId = orderId;
    }
      const stripe = await getUncachableStripeClient();

    const pi = await stripe.paymentIntents.create({
      amount:   toMinorUSD(chargeUSD),
      currency: CHARGE_CURRENCY,
      // Keep Payment Element focused on cards and card wallets.
      // Apple Pay, Google Pay, and Link remain available through `card`
      // when Stripe and the customer's device support them.
      payment_method_types: ["card"],
      description: `${courseName} — ${modeLabel} · طلب ${orderId}`,
      metadata: {
        holdId, orderId,
        cohortId:      String(validCohortId),
        courseSlug,    mode,
        plan:          effectivePlan,
        paymentType:   effectivePlan,
        remainingUSD:  String(Math.max(0, totalUSD - chargeUSD)),
        courseName,
        totalJOD:      String(totalJOD),
        totalUSD:      String(totalUSD),
        chargeUSD:     String(chargeUSD),
        paidJOD:       String(paidJOD),
        remainingJOD:  String(remainingJOD),
        firstName:     customer.firstName,
        lastName:      customer.lastName ?? "",
        email:         customer.email ?? "",
        phone:         customer.phone,
        country:       customer.country,
        city:          customer.city ?? "",
        cohortStartAr: cohortStartAr ?? "",
        cohortDays:    cohortDays ?? "",
        cohortTimeAr:  cohortTimeAr ?? "",
        cohortTrainer: cohortTrainer ?? "",
        cohortPlatform: cohortPlatform ?? "",
        discountCode:  discount?.code ?? "",
        consultantId:  consultantId ? String(consultantId) : "",
      },
    });

    if (!pi.client_secret) {
      res.status(500).json({ error: "خطأ في إنشاء جلسة الدفع" });
      return;
    }

    res.json({ clientSecret: pi.client_secret, paymentIntentId: pi.id, orderId });
  } catch (err: any) {
    if (reservedOrderId) {
      await releaseDiscountReservation(reservedOrderId).catch(() => {});
    }
    logger.error({ err }, "checkout/payment-intent error");
    res.status(500).json({ error: "خطأ في إنشاء جلسة الدفع" });
  }
});

// ── GET /checkout/pi-status — poll order by PaymentIntent ID ─
router.get("/checkout/pi-status", async (req, res) => {
  const { pi_id } = req.query as { pi_id: string };
  if (!pi_id || !STRIPE_PI_ID.test(pi_id)) { res.status(400).json({ error: "pi_id غير صالح" }); return; }

  try {
    const [existing] = await db
      .select()
      .from(ordersTable)
      .where(eq(ordersTable.paymentIntent, pi_id))
      .limit(1);

    if (existing) {
      res.json({ status: existing.status, order: publicOrder(existing) });
      return;
    }

    let stripePI: import("stripe").Stripe.PaymentIntent | null = null;
    try {
      const stripe = await getUncachableStripeClient();
      stripePI = await stripe.paymentIntents.retrieve(pi_id);
    } catch (stripeErr) {
      logger.warn({ stripeErr, pi_id }, "Stripe PI fetch failed in pi-status");
    }

    if (stripePI && stripePI.status === "succeeded") {
      try {
        await onPaymentIntentSucceeded(stripePI);
      } catch (e) {
        logger.warn({ e, pi_id }, "onPaymentIntentSucceeded error in pi-status polling");
      }
      const [newOrder] = await db
        .select()
        .from(ordersTable)
        .where(eq(ordersTable.paymentIntent, pi_id))
        .limit(1);
      if (newOrder) {
        res.json({ status: newOrder.status, order: publicOrder(newOrder) });
        return;
      }
    }

    res.json({ status: "pending" });
  } catch (err) {
    logger.error({ err }, "checkout/pi-status error");
    res.status(500).json({ error: "خطأ في الخادم" });
  }
});

// ── onPaymentIntentSucceeded — shared handler for webhook + polling ─
export async function onPaymentIntentSucceeded(pi: import("stripe").Stripe.PaymentIntent): Promise<void> {
  // Idempotency guard
  const [existing] = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.paymentIntent, pi.id))
    .limit(1);
  if (existing) return;

  const meta      = pi.metadata ?? {};
  // Payments made on Stripe's hosted page are handled by
  // checkout.session.completed. Without this guard their payment_intent event
  // created a second, empty "ghost" order (no course, no customer).
  if (meta.source === "hosted" || !meta.orderId || !meta.courseSlug) return;
  const mode      = (meta.mode ?? "live") as "onsite" | "live";
  const plan      = (meta.plan ?? "full") as "full" | "deposit";
  const totalJOD  = parseInt(meta.totalJOD ?? "0", 10);
  const totalUSD  = parseInt(meta.totalUSD ?? "0", 10);
  const chargedUsd = parseFloat(meta.chargeUSD ?? String((pi.amount ?? 0) / 100));
  const voiceMasterclassUSD = meta.courseSlug === "masar-soti" && totalJOD === 0 && totalUSD > 0;

  let paidJOD = 0, remainingJOD = 0, status: string;
  if (voiceMasterclassUSD) {
    status = plan === "deposit" ? "deposit_paid" : "paid_full";
  } else if (mode === "live" && plan === "deposit") {
    status = "deposit_paid";
  } else if (mode === "live") {
    status = "paid_full";
  } else if (plan === "full") {
    status = "paid_full";
    paidJOD = totalJOD;
  } else {
    status = "deposit_paid";
    paidJOD = DEPOSIT_JOD;
    remainingJOD = totalJOD - DEPOSIT_JOD;
  }

  const [dep, inst2, inst3] =
    mode === "live" ? [0, 0, 0] :
    plan === "full" ? [totalJOD, 0, 0] :
    splitInstallments(totalJOD);

  const now = new Date().toISOString();
  let installments: InstallmentRecord[];
  if (voiceMasterclassUSD) {
    installments = voiceMasterclassInstallments(totalUSD, plan, now);
  } else if (mode === "live" && plan === "deposit") {
    installments = (meta.courseSlug ?? "") in MASTERCLASS_PAGES
      ? liveDepositInstallments(totalUSD, chargedUsd, now)
      : liveTwoPaymentInstallments(totalUSD, chargedUsd, now);
  } else if (mode === "live") {
    installments = [{ seq: 1, amountJOD: 0, method: "stripe", paidAt: now }];
  } else if (plan === "full") {
    installments = [{ seq: 1, amountJOD: dep, method: "stripe", paidAt: now }];
  } else {
    installments = [
      { seq: 1, amountJOD: dep,   method: "stripe", paidAt: now  },
      { seq: 2, amountJOD: inst2, method: "stripe", paidAt: null },
      { seq: 3, amountJOD: inst3, method: "stripe", paidAt: null },
    ];
  }

  const orderId  = meta.orderId ?? await generateOrderId();
  const cohortId = parseInt(meta.cohortId ?? "0", 10);

  const result = await createOrderWithSeat({
    orderId,
    sessionId:       pi.id,
    paymentIntent:   pi.id,
    chargedUsd,
    courseSlug:      meta.courseSlug ?? "",
    cohortId,
    mode, plan,
    totalJOD, totalUSD, paidJOD, remainingJOD,
    amountPaidMinor: pi.amount ?? 0,
    status,
    installments,
    customer: {
      firstName: meta.firstName ?? "",
      lastName:  meta.lastName ?? "",
      email:     meta.email || undefined,
      phone:     meta.phone ?? "",
      country:   meta.country ?? "",
      city:      meta.city || undefined,
    },
    holdId: meta.holdId || undefined,
    discountCode: meta.discountCode || undefined,
    consultantId: meta.consultantId ? parseInt(meta.consultantId, 10) : undefined,
  });

  // Consume the discount reservation (idempotent per orderId; also covers
  // "duplicate" results from webhook retries).
  if (meta.discountCode && meta.orderId && (result === "created" || result === "duplicate")) {
    completeDiscountReservation(meta.orderId, meta.discountCode)
      .then((outcome) => {
        if (outcome === "cap_exceeded") {
          logger.warn({ orderId: meta.orderId, code: meta.discountCode },
            "discount completed past max-uses (late payment after expiry) — needs manual review");
        }
      })
      .catch((err) => logger.warn({ err, orderId: meta.orderId }, "completeDiscountReservation failed"));
  }

  if (result === "overbooked") {
    logger.error({ orderId, cohortId }, "⚠️ OVERBOOKED via PaymentIntent");
    await db.insert(ordersTable).values({
      id: orderId, sessionId: pi.id, stripeSessionId: pi.id,
      paymentIntent: pi.id, stripePaymentId: pi.id,
      courseSlug: meta.courseSlug ?? "", cohortId, mode, plan,
      customer: {
        firstName: meta.firstName ?? "", lastName: meta.lastName ?? "",
        email: meta.email, phone: meta.phone ?? "", country: meta.country ?? "", city: meta.city,
      },
      firstName: meta.firstName ?? "", lastName: meta.lastName ?? "",
      phone: meta.phone ?? "", email: meta.email || null,
      country: meta.country ?? "", city: meta.city || null,
      totalJOD, totalUSD, paidJOD, remainingJOD,
      amountPaidMinor: pi.amount ?? 0, chargedUsd: String(chargedUsd),
      status: "overbooked", installments,
    }).onConflictDoNothing();
  } else if (result === "created") {
    logger.info({ orderId, cohortId, status }, "Order created via PaymentIntent");
    notifyOrderCompleted({
      orderId,
      courseName: COURSE_NAMES[meta.courseSlug ?? ""] ?? meta.courseSlug ?? "",
      firstName:  meta.firstName ?? "",
      lastName:   meta.lastName ?? "",
      phone:      meta.phone ?? "",
      plan, mode,
      cohortId, amountUSD: chargedUsd, discountCode: meta.discountCode || null,
    }).catch((err) => logger.warn({ err }, "WhatsApp notification failed silently"));
    sendOrderConfirmation({
      orderId,
      firstName:     meta.firstName ?? "",
      lastName:      meta.lastName ?? "",
      courseName:    COURSE_NAMES[meta.courseSlug ?? ""] ?? meta.courseSlug ?? "",
      cohortDate:    meta.cohortStartAr ?? "",
      cohortDays:    meta.cohortDays ?? "",
      cohortTime:    meta.cohortTimeAr ?? "",
      trainerName:   meta.cohortTrainer ?? "",
      mode:          mode as "onsite" | "live",
      platform:      meta.cohortPlatform || (mode === "onsite" ? "استوديو كاسيت" : "Google Meet"),
        totalJOD, totalUSD, paidJOD, remainingJOD,
      plan:          plan as "full" | "deposit",
      chargedUSD:    chargedUsd,
      customerEmail: meta.email || null,
    }).catch((err) => logger.warn({ err }, "Email confirmation failed silently"));
  }
}

// ── Legacy export used by app.ts — kept for backward compat ──
export async function handleStripeWebhook(rawBody: Buffer, signature: string): Promise<void> {
  const event = await verifyStripeWebhook(rawBody, signature);
  // Fire-and-forget: app.ts already sends 200 after this returns from verification
  processWebhookEvent(event).catch((err) =>
    logger.error({ err }, "Async webhook processing failed"),
  );
}

export default router;
