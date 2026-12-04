import type { Request, Response, NextFunction } from "express";
import { clientIp } from "./clientIp.js";

/**
 * Small in-memory rate limiter for public endpoints (one Render instance, so
 * memory is enough; a restart only resets the counters).
 * Counts requests per visitor IP in a sliding window.
 */
export function rateLimit(opts: { name: string; windowMs: number; max: number; message?: string }) {
  const hits = new Map<string, number[]>();
  const message = opts.message ?? "طلبات كثيرة من هذا الجهاز. انتظر قليلاً ثمّ حاول مجدداً.";
  return (req: Request, res: Response, next: NextFunction) => {
    // Unit tests fire many requests from one address; the limiter has its own test.
    if (process.env.VITEST && !process.env.RATE_LIMIT_TEST) { next(); return; }
    const now = Date.now();
    const cutoff = now - opts.windowMs;
    const key = clientIp(req);
    const list = (hits.get(key) ?? []).filter(t => t > cutoff);
    if (list.length >= opts.max) {
      hits.set(key, list);
      res.setHeader("Retry-After", String(Math.ceil((list[0] + opts.windowMs - now) / 1000)));
      res.status(429).json({ error: message, code: "RATE_LIMITED" });
      return;
    }
    list.push(now);
    hits.set(key, list);
    if (hits.size > 5000) {
      for (const [k, v] of hits) if (v.every(t => t <= cutoff)) hits.delete(k);
    }
    next();
  };
}
