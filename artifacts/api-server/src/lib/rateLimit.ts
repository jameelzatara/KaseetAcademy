import type { Request, Response, NextFunction } from "express";
import { clientIp } from "./clientIp.js";

/**
 * Sliding-window counter per key (visitor IP). Returns 0 when the hit is
 * allowed, otherwise the seconds to wait before the next one is.
 */
export function rateCounter(opts: { windowMs: number; max: number }): (key: string) => number {
  const hits = new Map<string, number[]>();
  return (key) => {
    const now = Date.now();
    const cutoff = now - opts.windowMs;
    const list = (hits.get(key) ?? []).filter(t => t > cutoff);
    if (list.length >= opts.max) {
      hits.set(key, list);
      return Math.max(1, Math.ceil((list[0] + opts.windowMs - now) / 1000));
    }
    list.push(now);
    hits.set(key, list);
    if (hits.size > 5000) {
      for (const [k, v] of hits) if (v.every(t => t <= cutoff)) hits.delete(k);
    }
    return 0;
  };
}

/**
 * Small in-memory rate limiter for public endpoints (one Render instance, so
 * memory is enough; a restart only resets the counters).
 * Counts requests per visitor IP in a sliding window.
 */
export function rateLimit(opts: { name: string; windowMs: number; max: number; message?: string }) {
  const take = rateCounter(opts);
  const message = opts.message ?? "طلبات كثيرة من هذا الجهاز. انتظر قليلاً ثمّ حاول مجدداً.";
  return (req: Request, res: Response, next: NextFunction) => {
    // Unit tests fire many requests from one address; the limiter has its own test.
    if (process.env.VITEST && !process.env.RATE_LIMIT_TEST) { next(); return; }
    const wait = take(clientIp(req));
    if (wait) {
      res.setHeader("Retry-After", String(wait));
      res.status(429).json({ error: message, code: "RATE_LIMITED" });
      return;
    }
    next();
  };
}
