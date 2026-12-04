import { createHash, timingSafeEqual } from "node:crypto";
import { clientIp } from "./clientIp.js";
import bcrypt from "bcryptjs";
import type { Request, Response, NextFunction } from "express";
import { requireProjectEditor } from "../middlewares/adminAuth";

declare module "express-session" {
  interface SessionData { voiceEngineerKey?: string; }
}
const fingerprint = (v: string) => createHash("sha256").update(v).digest("hex");
export async function requireVoiceEditor(req: Request, res: Response, next: NextFunction) {
  const secret = process.env.VOICE_ENGINEER_PASSWORD;
  if (secret && req.session.voiceEngineerKey === fingerprint(secret)) { next(); return; }
  await requireProjectEditor(req, res, next);
}
const attempts = new Map<string, { count: number; until: number }>();
export async function voiceEngineerLogin(req: Request, res: Response) {
  const ip = clientIp(req);
  const now = Date.now();
  for (const [key, row] of attempts) if (row.until <= now) attempts.delete(key);
  const entry = attempts.get(ip) ?? { count: 0, until: now + 900000 };
  if (entry.count >= 10 || attempts.size > 10000) { res.status(429).json({ error: "محاولات كثيرة؛ حاول بعد 15 دقيقة" }); return; }
  const secret = process.env.VOICE_ENGINEER_PASSWORD;
  if (!secret) { res.status(503).json({ error: "كلمة مرور المهندس غير مهيأة. استخدم حساب المهندس الحالي أو أضف VOICE_ENGINEER_PASSWORD في Secrets." }); return; }
  const password = req.body?.password;
  if (typeof password !== "string" || !password || password.length > 1024) {
    res.status(400).json({ error: "أدخل كلمة مرور صالحة" }); return;
  }
  entry.count++; attempts.set(ip, entry);
  const valid = secret.startsWith("$2") ? await bcrypt.compare(password, secret)
    : timingSafeEqual(Buffer.from(fingerprint(password)), Buffer.from(fingerprint(secret)));
  if (!valid) { res.status(401).json({ error: "كلمة المرور غير صحيحة" }); return; }
  await new Promise<void>((resolve, reject) => req.session.regenerate(e => e ? reject(e) : resolve()));
  req.session.voiceEngineerKey = fingerprint(secret);
  await new Promise<void>((resolve, reject) => req.session.save(e => e ? reject(e) : resolve()));
  attempts.delete(ip);
  res.json({ ok: true });
}
