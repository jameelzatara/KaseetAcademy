/**
 * "سمّعنا صوتك" self-serve voice evaluations.
 *
 * One submission = one voice_evaluations row + one single-use discount code.
 * The code (KS-VC-XXXXXX) is both the submission reference the visitor sees and
 * a 20% discount on the Voiceover Basics course (slug "voiceover", in person or
 * live). It is created inactive and goes live for 7 days when staff mark the
 * evaluation reviewed — i.e. when the coach's report is sent.
 *
 * The audio goes to the team's Google Drive folder through a small Apps Script
 * (scripts/google-apps-script/kaseet-voice-drive.gs), named "<code> – <name> – <phone>".
 * If Drive is not configured or fails, it is kept in R2 (voice-evaluations/<uuid>.<ext>)
 * so no recording is ever lost.
 */
import { randomInt, randomUUID } from "node:crypto";
import { GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { z } from "zod";
import { pool } from "@workspace/db";
import { storage } from "./projectStorage.js";
import { VOICE_EVALUATION_ISSUER } from "./discounts.js";

export const VOICE_DISCOUNT = {
  percent: 20,
  courseSlug: "voiceover", // DB slug of "أساسيات التعليق والأداء الصوتي" (in person + live)
  validDays: 7,
} as const;

export const AUDIO_MIN_BYTES = 8 * 1024;
export const AUDIO_MAX_BYTES = 10 * 1024 * 1024;
export const MIN_SECONDS = 15; // the page asks for 20; allow for container rounding
export const MAX_SECONDS = 100; // the page stops at 90

// ── Codes ──────────────────────────────────────────────────
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I
export function newVoiceCode(): string {
  let s = "";
  for (let i = 0; i < 6; i++) s += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return `KS-VC-${s}`;
}

// ── Audio checks ───────────────────────────────────────────
/** Identifies the container from its first bytes — never trusts the Content-Type header. */
export function sniffAudio(buf: Uint8Array): { mime: string; ext: string } | null {
  const at = (i: number, ...bytes: number[]) => bytes.every((b, k) => buf[i + k] === b);
  if (buf.length < 12) return null;
  if (at(0, 0x1a, 0x45, 0xdf, 0xa3)) return { mime: "audio/webm", ext: "webm" }; // Chrome, Firefox, Android
  if (at(4, 0x66, 0x74, 0x79, 0x70)) return { mime: "audio/mp4", ext: "m4a" };   // Safari / iPhone ("ftyp")
  if (at(0, 0x4f, 0x67, 0x67, 0x53)) return { mime: "audio/ogg", ext: "ogg" };   // "OggS"
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x41, 0x56, 0x45)) return { mime: "audio/wav", ext: "wav" };
  if (at(0, 0x49, 0x44, 0x33) || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)) return { mime: "audio/mpeg", ext: "mp3" };
  return null;
}

/** Duration from the file when the container records it (Chrome's live WebM often doesn't). */
export async function probeDuration(buf: Uint8Array, mime: string): Promise<number | null> {
  try {
    const { parseBuffer } = await import("music-metadata");
    const meta = await parseBuffer(buf, { mimeType: mime, size: buf.length }, { duration: true, skipCovers: true });
    const d = meta.format.duration;
    return typeof d === "number" && Number.isFinite(d) && d > 0 ? d : null;
  } catch {
    return null;
  }
}

// ── Submission fields ──────────────────────────────────────
const metricsSchema = z.record(z.string().max(24), z.union([z.string().max(40), z.number()])).optional();

export const submissionSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().regex(/^\d{8,15}$/),                 // country code + local number, digits only
  country: z.string().trim().max(40).optional(),
  category: z.enum(["ads", "doc", "dub", "corp"]),
  level: z.enum(["l1", "l2", "l3"]).optional(),
  goal: z.enum(["g1", "g2", "g3", "g4"]).optional(),
  when: z.enum(["w1", "w2", "w3"]).optional(),
  durationSec: z.number().min(0).max(600).optional(),
  metrics: metricsSchema,
  consent: z.literal(true),
});
export type Submission = z.infer<typeof submissionSchema>;

/** Metadata travels in the X-Voice-Meta header as base64url(JSON) so the body can be raw audio. */
export function parseMetaHeader(header: string | undefined): Submission | null {
  if (!header || header.length > 8000) return null;
  try {
    const json = JSON.parse(Buffer.from(header, "base64url").toString("utf8"));
    const parsed = submissionSchema.safeParse(json);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

// ── Storage ────────────────────────────────────────────────
// VOICE_DRIVE_WEBHOOK_URL   = /exec URL of the "Kaseet voice → Drive" Apps Script web app
// VOICE_DRIVE_WEBHOOK_TOKEN = shared secret printed by its showToken() function
function driveConfig(): { url: string; token: string } | null {
  const url = process.env.VOICE_DRIVE_WEBHOOK_URL?.trim();
  const token = process.env.VOICE_DRIVE_WEBHOOK_TOKEN?.trim();
  return url && token ? { url, token } : null;
}

export function voiceFileName(code: string, s: Pick<Submission, "name" | "phone">, ext: string): string {
  return `${code} – ${s.name} – ${s.phone}.${ext}`;
}

/** Saves the recording in the evaluations Drive folder; returns its Drive link. */
export async function uploadVoiceToDrive(
  buf: Uint8Array, mime: string, fileName: string,
): Promise<{ fileId: string; url: string }> {
  const cfg = driveConfig();
  if (!cfg) throw new Error("Drive upload not configured");
  const resp = await fetch(cfg.url, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" }, // Apps Script reads e.postData.contents
    body: JSON.stringify({ token: cfg.token, fileName, mimeType: mime, audio: Buffer.from(buf).toString("base64") }),
    redirect: "follow",
    signal: AbortSignal.timeout(60_000),
  });
  const text = await resp.text();
  let out: { ok?: boolean; fileId?: string; url?: string; error?: string } = {};
  try { out = JSON.parse(text); } catch { /* HTML error page */ }
  if (!resp.ok || !out.ok || !out.url || !out.fileId) {
    throw new Error(`Drive upload failed: HTTP ${resp.status} ${out.error ?? text.slice(0, 120)}`);
  }
  return { fileId: out.fileId, url: out.url };
}

export async function storeVoiceAudio(buf: Uint8Array, mime: string, ext: string): Promise<string> {
  const { s3, bucket } = storage();
  const key = `voice-evaluations/${randomUUID()}.${ext}`;
  await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: buf, ContentType: mime }));
  return key;
}

/** Reads a recording kept in R2 (used to retry the Drive upload). */
export async function readVoiceAudio(key: string): Promise<Uint8Array> {
  const { s3, bucket } = storage();
  const out = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  if (!out.Body) throw new Error("empty object");
  return out.Body.transformToByteArray();
}

export async function signVoiceAudio(key: string, mime?: string | null): Promise<string> {
  const { s3, bucket } = storage();
  return getSignedUrl(
    s3,
    new GetObjectCommand({ Bucket: bucket, Key: key, ...(mime ? { ResponseContentType: mime } : {}) }),
    { expiresIn: 60 * 60 },
  );
}

// ── Records ────────────────────────────────────────────────
/** A phone that already sent a sample in the last 7 days gets "DUPLICATE" instead of a second code. */
export async function hasRecentSubmission(phone: string): Promise<boolean> {
  const { rows } = await pool.query(
    `SELECT 1 FROM voice_evaluations
     WHERE phone = $1 AND code IS NOT NULL AND submitted_at > NOW() - INTERVAL '7 days' LIMIT 1`,
    [phone],
  );
  return rows.length > 0;
}

/** A fresh code that no discount or evaluation uses yet (picked before the file is named). */
export async function allocateVoiceCode(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = newVoiceCode();
    const { rows } = await pool.query(
      `SELECT 1 FROM discount_codes WHERE code = $1
       UNION ALL SELECT 1 FROM voice_evaluations WHERE code = $1 LIMIT 1`,
      [code],
    );
    if (!rows.length) return code;
  }
  throw new Error("Could not allocate a unique voice code");
}

export interface StoredAudio {
  driveUrl: string | null; // Google Drive link (primary)
  key: string | null;      // R2 key (fallback when Drive is unavailable)
  mime: string;
  bytes: number;
  durationSec: number;
  note?: string | null;
}

/** Creates the discount code (inactive) and the evaluation row in one transaction. */
export async function createVoiceEvaluation(
  s: Submission,
  code: string,
  audio: StoredAudio,
): Promise<{ id: number; code: string }> {
  {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const disc = await client.query(
        `INSERT INTO discount_codes (code, type, value, applies_to, max_uses, is_active, created_by)
         VALUES ($1, 'percent', $2, $3, 1, false, $4) RETURNING id`,
        [code, VOICE_DISCOUNT.percent, VOICE_DISCOUNT.courseSlug, VOICE_EVALUATION_ISSUER],
      );
      const ev = await client.query(
        `INSERT INTO voice_evaluations
           (name, phone, status, code, country, category, level, goal, start_when, metrics,
            duration_seconds, audio_key, audio_mime, audio_bytes, consent_at, discount_code_id, audio_ref, notes)
         VALUES ($1,$2,'pending',$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,NOW(),$14,$15,$16) RETURNING id`,
        [
          s.name, s.phone, code, s.country ?? null, s.category, s.level ?? null, s.goal ?? null,
          s.when ?? null, s.metrics ? JSON.stringify(s.metrics) : null, audio.durationSec,
          audio.key, audio.mime, audio.bytes, disc.rows[0].id, audio.driveUrl ?? code, audio.note ?? null,
        ],
      );
      await client.query("COMMIT");
      return { id: ev.rows[0].id, code };
    } catch (err: unknown) {
      await client.query("ROLLBACK").catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }
}

/**
 * Called when staff mark an evaluation reviewed/accepted: the report is out, so the
 * code goes live for VOICE_DISCOUNT.validDays. Idempotent — only the first call counts.
 */
export async function activateVoiceDiscount(
  evaluationId: number,
): Promise<{ code: string; expiresAt: Date } | null> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      `SELECT code, discount_code_id, report_sent_at FROM voice_evaluations WHERE id = $1 FOR UPDATE`,
      [evaluationId],
    );
    const ev = rows[0];
    if (!ev || !ev.discount_code_id || ev.report_sent_at) {
      await client.query("ROLLBACK");
      return null;
    }
    const expires = await client.query(
      `UPDATE discount_codes
         SET is_active = true, expires_at = NOW() + make_interval(days => $2), updated_at = NOW()
       WHERE id = $1 RETURNING expires_at`,
      [ev.discount_code_id, VOICE_DISCOUNT.validDays],
    );
    await client.query(`UPDATE voice_evaluations SET report_sent_at = NOW() WHERE id = $1`, [evaluationId]);
    await client.query("COMMIT");
    return { code: ev.code, expiresAt: new Date(expires.rows[0].expires_at) };
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
