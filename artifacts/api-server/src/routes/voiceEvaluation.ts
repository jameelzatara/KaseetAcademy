/**
 * POST /api/voice-evaluation — public submission endpoint for /voice-test.
 *
 * Body: the raw recording (audio/webm, audio/mp4, …), max 10 MB.
 * Header X-Voice-Meta: base64url(JSON) with name, phone, category, consent, ….
 *
 * The server checks the real file type from its first bytes, the length, and the
 * fields; saves the audio in the team's Google Drive folder (R2 if Drive fails);
 * then writes ONE voice_evaluations row plus its
 * single-use 20% Voiceover Basics code (inactive until the report is sent) and
 * returns that code. Nothing is stored if any check fails.
 */
import express, { Router } from "express";
import { clientIp } from "../lib/clientIp.js";
import { logger } from "../lib/logger.js";
import {
  AUDIO_MAX_BYTES, AUDIO_MIN_BYTES, MAX_SECONDS, MIN_SECONDS, VOICE_DISCOUNT,
  allocateVoiceCode, createVoiceEvaluation, hasRecentSubmission, parseMetaHeader, probeDuration,
  sniffAudio, storeVoiceAudio, uploadVoiceToDrive, voiceFileName, type StoredAudio,
} from "../lib/voiceEvaluations.js";

const router = Router();

// ── Rate limiting (per instance, in memory) ─────────────────
const rateLimitMap = new Map<string, number[]>();
const WINDOW_MS = 60 * 60 * 1000; // 1 hour
const MAX_PER_WINDOW = 5;

export function isRateLimited(ip: string, now = Date.now()): boolean {
  const cutoff = now - WINDOW_MS;
  const hits = (rateLimitMap.get(ip) ?? []).filter((t) => t > cutoff);
  if (hits.length >= MAX_PER_WINDOW) {
    rateLimitMap.set(ip, hits);
    return true;
  }
  hits.push(now);
  rateLimitMap.set(ip, hits);
  if (rateLimitMap.size > 500) {
    for (const [k, v] of rateLimitMap) if (v.every((t) => t <= cutoff)) rateLimitMap.delete(k);
  }
  return false;
}
export function resetVoiceRateLimit() { rateLimitMap.clear(); }

const fail = (res: express.Response, status: number, error: string, message: string) =>
  res.status(status).json({ ok: false, error, message });

router.post(
  "/voice-evaluation",
  express.raw({ type: () => true, limit: AUDIO_MAX_BYTES }),
  async (req, res) => {
    const ip = clientIp(req);
    if (isRateLimited(ip)) {
      fail(res, 429, "RATE_LIMITED", "وصلتنا محاولات كثيرة من هذا الجهاز. حاول بعد ساعة، أو أرسل تسجيلك على واتساب.");
      return;
    }

    const meta = parseMetaHeader(req.get("x-voice-meta"));
    if (!meta) {
      fail(res, 400, "BAD_FIELDS", "تحقّق من الاسم ورقم الواتساب والموافقة، ثمّ أعد الإرسال.");
      return;
    }

    const body: Uint8Array = Buffer.isBuffer(req.body) ? req.body : new Uint8Array();
    if (body.length < AUDIO_MIN_BYTES) {
      fail(res, 400, "NO_AUDIO", "لم يصلنا تسجيل صالح. سجّل عشرين ثانية على الأقلّ ثمّ أعد الإرسال.");
      return;
    }
    const kind = sniffAudio(body);
    if (!kind) {
      fail(res, 415, "BAD_AUDIO", "صيغة التسجيل غير مدعومة. جرّب Chrome أو Safari بآخر إصدار.");
      return;
    }

    const fileSeconds = await probeDuration(body, kind.mime);
    const seconds = fileSeconds ?? meta.durationSec ?? 0;
    if (seconds < MIN_SECONDS || seconds > MAX_SECONDS) {
      fail(res, 400, "BAD_DURATION", "مدّة التسجيل يجب أن تكون بين عشرين ثانية ودقيقة ونصف.");
      return;
    }

    try {
      if (await hasRecentSubmission(meta.phone)) {
        fail(res, 409, "DUPLICATE", "وصلتنا عيّنة من هذا الرقم خلال الأسبوع، وتقريرك في الطريق. للاستفسار راسل ياقوت على واتساب.");
        return;
      }
      const code = await allocateVoiceCode();
      const base = { mime: kind.mime, bytes: body.length, durationSec: Math.round(seconds * 10) / 10 };
      let audio: StoredAudio;
      try {
        const drive = await uploadVoiceToDrive(body, kind.mime, voiceFileName(code, meta, kind.ext));
        audio = { ...base, driveUrl: drive.url, key: null };
      } catch (driveErr) {
        // Never lose a recording: keep it in R2 and flag it for the team.
        logger.warn({ err: driveErr, code }, "voice-evaluation: Drive upload failed, storing in R2");
        audio = { ...base, driveUrl: null, key: await storeVoiceAudio(body, kind.mime, kind.ext),
          note: "التسجيل محفوظ احتياطياً (تعذّر رفعه إلى الدرايف)" };
      }
      const { id } = await createVoiceEvaluation(meta, code, audio);
      logger.info({ id, code, bytes: body.length, mime: kind.mime, drive: Boolean(audio.driveUrl) }, "voice-evaluation submitted");
      res.status(201).json({
        ok: true,
        code,
        discount: { percent: VOICE_DISCOUNT.percent, courseSlug: VOICE_DISCOUNT.courseSlug, validDays: VOICE_DISCOUNT.validDays },
      });
    } catch (err) {
      logger.error({ err }, "voice-evaluation submission failed");
      fail(res, 500, "SERVER", "تعذّر حفظ عيّنتك الآن. جرّب بعد قليل، أو أرسل تسجيلك على واتساب.");
    }
  },
);

export default router;
