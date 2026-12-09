import { Router, type Response } from "express";
import { clientIp } from "../lib/clientIp.js";
import { sendEmail } from "../lib/email";
import { logger } from "../lib/logger";

const router = Router();
const APPLICATION_RECIPIENT = "info@kaseet.com";
const rateLimitMap = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const MAX_APPLICATIONS_PER_HOUR = 3;

type SubmissionSlot = {
  release: () => void;
};

type ApplicationField = {
  label: string;
  value: string;
};

function stringValue(value: unknown, maxLength = 2000): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function stringList(value: unknown, maxItems = 10): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim().slice(0, 200))
    .filter(Boolean)
    .slice(0, maxItems);
}

const MSG = {
  invalid: { ar: "يرجى تعبئة الحقول المطلوبة بصورة صحيحة.", en: "Please fill in the required fields correctly." },
  limited: { ar: "وصلت إلى الحد المسموح للطلبات. حاول مرة أخرى بعد ساعة.", en: "You've reached the application limit. Please try again in an hour." },
  failed:  { ar: "تعذّر إرسال الطلب حالياً. يرجى المحاولة مرة أخرى.", en: "We couldn't send your application right now. Please try again." },
};
type Lang = "ar" | "en";
const langOf = (body: any): Lang => (body?.lang === "en" ? "en" : "ar");

function isEmail(value: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value);
}

function reserveSubmissionSlot(ip: string): { slot?: SubmissionSlot; retryAfterSeconds?: number } {
  const now = Date.now();
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const hits = (rateLimitMap.get(ip) ?? []).filter((timestamp) => timestamp > cutoff);

  if (hits.length >= MAX_APPLICATIONS_PER_HOUR) {
    rateLimitMap.set(ip, hits);
    return {
      retryAfterSeconds: Math.max(1, Math.ceil((hits[0] + RATE_LIMIT_WINDOW_MS - now) / 1000)),
    };
  }

  const reservation = now;
  hits.push(reservation);
  rateLimitMap.set(ip, hits);

  if (rateLimitMap.size > 500 && Math.random() < 0.002) {
    for (const [key, timestamps] of rateLimitMap) {
      if (timestamps.every((timestamp) => timestamp <= cutoff)) rateLimitMap.delete(key);
    }
  }

  return {
    slot: {
      release: () => {
        const activeHits = (rateLimitMap.get(ip) ?? []).filter((timestamp) => timestamp > Date.now() - RATE_LIMIT_WINDOW_MS);
        const reservationIndex = activeHits.indexOf(reservation);
        if (reservationIndex >= 0) activeHits.splice(reservationIndex, 1);
        if (activeHits.length) rateLimitMap.set(ip, activeHits);
        else rateLimitMap.delete(ip);
      },
    },
  };
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

function createApplicationEmail(title: string, fields: ApplicationField[]) {
  const populatedFields = fields.filter((field) => field.value);
  const rows = populatedFields
    .map(({ label, value }) => `
      <tr>
        <th style="padding:12px 14px;text-align:right;background:#f4f1e8;color:#263246;width:38%;vertical-align:top">${escapeHtml(label)}</th>
        <td style="padding:12px 14px;text-align:right;color:#18202f;white-space:pre-wrap;line-height:1.7">${escapeHtml(value)}</td>
      </tr>`)
    .join("");
  const text = populatedFields.map(({ label, value }) => `${label}: ${value}`).join("\n");

  return {
    subject: `طلب جديد: ${title} — كاسيت أكاديمي`,
    html: `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"></head>
      <body style="margin:0;padding:24px;background:#f5f4f0;font-family:Tahoma,Arial,sans-serif">
        <main style="max-width:680px;margin:auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e6e2d9">
          <header style="padding:24px 28px;background:#18202f;color:#fff">
            <p style="margin:0 0 6px;color:#ffc107;font-size:13px;font-weight:bold">كاسيت أكاديمي</p>
            <h1 style="margin:0;font-size:22px">${escapeHtml(title)}</h1>
          </header>
          <section style="padding:24px">
            <p style="margin:0 0 18px;color:#4b5563">وصل طلب تقديم جديد من الموقع.</p>
            <table style="width:100%;border-collapse:collapse;border:1px solid #e6e2d9;font-size:14px">${rows}</table>
          </section>
        </main>
      </body></html>`,
    text: `كاسيت أكاديمي — ${title}\n\n${text}`,
  };
}

async function sendApplication(
  res: Response,
  title: string,
  fields: ApplicationField[],
  tag: string,
  submissionSlot: SubmissionSlot,
  lang: Lang = "ar",
) {
  const message = createApplicationEmail(title, fields);
  let result: Awaited<ReturnType<typeof sendEmail>>;
  try {
    result = await sendEmail({
      to: APPLICATION_RECIPIENT,
      ...message,
      tag,
    });
  } catch (error) {
    submissionSlot.release();
    logger.error({ tag, error }, "Application email send threw unexpectedly");
    res.status(502).json({ error: MSG.failed[lang] });
    return;
  }

  if (!result.ok) {
    submissionSlot.release();
    logger.error({ tag, error: result.error ?? result.skipped }, "Application email could not be delivered");
    res.status(502).json({ error: MSG.failed[lang] });
    return;
  }

  logger.info({ tag, messageId: result.id }, "Application email delivered");
  res.status(201).json({ ok: true });
}

router.post("/apply/voice-talent", async (req, res) => {
  const lang = langOf(req.body);
  const fullName = stringValue(req.body?.fullName);
  const city = stringValue(req.body?.city);
  const phone = stringValue(req.body?.phone);
  const email = stringValue(req.body?.email, 320);
  const experience = stringValue(req.body?.experience);
  const sampleLink = stringValue(req.body?.sampleLink);
  const dialects = stringList(req.body?.dialects);

  if (!fullName || !city || !phone || !isEmail(email) || !experience || !sampleLink || !dialects.length) {
    res.status(400).json({ error: MSG.invalid[lang] });
    return;
  }

  const ip = clientIp(req);
  const rateLimit = reserveSubmissionSlot(ip);
  if (!rateLimit.slot) {
    res.setHeader("Retry-After", String(rateLimit.retryAfterSeconds));
    res.status(429).json({ error: MSG.limited[lang] });
    return;
  }

  await sendApplication(
    res,
    "طلب انضمام لبنك الأصوات",
    [
      { label: "الاسم الكامل", value: fullName },
      { label: "المدينة والدولة", value: city },
      { label: "واتساب", value: phone },
      { label: "البريد الإلكتروني", value: email },
      { label: "نوع الصوت", value: stringValue(req.body?.gender, 40) },
      { label: "الفئة العمرية", value: stringValue(req.body?.age, 20) },
      { label: "اللغات واللهجات", value: dialects.join("، ") },
      { label: "مستوى الخبرة", value: experience },
      { label: "أنواع الأعمال", value: stringList(req.body?.workTypes).join("، ") },
      { label: "مكان التسجيل", value: stringValue(req.body?.studio, 80) },
      { label: "رابط العيّنة", value: sampleLink },
      { label: "كيف عرف عن كاسيت", value: stringValue(req.body?.howFound) },
      { label: "ملاحظات", value: stringValue(req.body?.notes) },
      { label: "لغة الموقع", value: lang === "en" ? "English" : "العربية" },
    ],
    "voice_talent_application",
    rateLimit.slot,
    lang,
  );
});

router.post("/apply/trainer", async (req, res) => {
  const lang = langOf(req.body);
  const fullName = stringValue(req.body?.fullName);
  const email = stringValue(req.body?.email, 320);
  const phone = stringValue(req.body?.phone);
  const city = stringValue(req.body?.city);
  const specializations = stringList(req.body?.specializations);
  const yearsExp = stringValue(req.body?.yearsExp, 20);
  const teachingFormat = stringValue(req.body?.teachingFormat);
  const whyKaseet = stringValue(req.body?.whyKaseet);

  if (!fullName || !phone || !city || !isEmail(email) || !specializations.length || !yearsExp || !teachingFormat || !whyKaseet) {
    res.status(400).json({ error: MSG.invalid[lang] });
    return;
  }

  const ip = clientIp(req);
  const rateLimit = reserveSubmissionSlot(ip);
  if (!rateLimit.slot) {
    res.setHeader("Retry-After", String(rateLimit.retryAfterSeconds));
    res.status(429).json({ error: MSG.limited[lang] });
    return;
  }

  await sendApplication(
    res,
    "تقديم مدرب",
    [
      { label: "الاسم الكامل", value: fullName },
      { label: "البريد الإلكتروني", value: email },
      { label: "الهاتف", value: phone },
      { label: "المدينة", value: city },
      { label: "التخصصات", value: specializations.join("، ") },
      { label: "سنوات الخبرة", value: yearsExp },
      { label: "خبرة سابقة في التدريب", value: stringValue(req.body?.taught, 80) },
      { label: "أبرز الأعمال", value: stringValue(req.body?.notableWork) },
      { label: "ملف الأعمال", value: stringValue(req.body?.portfolio) },
      { label: "الحسابات المهنية", value: stringValue(req.body?.social) },
      { label: "أوقات التوفر", value: stringList(req.body?.availability).join("، ") },
      { label: "طريقة التدريس", value: teachingFormat },
      { label: "سبب الانضمام", value: whyKaseet },
      { label: "ملاحظات", value: stringValue(req.body?.notes) },
    ],
    "trainer_application",
    rateLimit.slot,
    lang,
  );
});

export default router;