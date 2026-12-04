import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { Request, Response } from "express";
import { rateLimit } from "../rateLimit.js";

const req = (ip: string) => ({ ip, socket: {}, get: () => undefined }) as unknown as Request;
function res() {
  const r: any = { code: 200, body: null, headers: {} };
  r.status = (c: number) => { r.code = c; return r; };
  r.json = (b: unknown) => { r.body = b; return r; };
  r.setHeader = (k: string, v: string) => { r.headers[k] = v; };
  return r as Response & { code: number; body: any };
}

describe("rateLimit", () => {
  beforeAll(() => { process.env.RATE_LIMIT_TEST = "1"; });
  afterAll(() => { delete process.env.RATE_LIMIT_TEST; });

  it("lets the first requests through and blocks the rest with 429", () => {
    const limit = rateLimit({ name: "t", windowMs: 60_000, max: 3 });
    let passed = 0;
    const out = [];
    for (let i = 0; i < 5; i++) { const r = res(); limit(req("9.9.9.9"), r, () => { passed++; }); out.push(r); }
    expect(passed).toBe(3);
    expect(out[4].code).toBe(429);
    expect(out[4].body.code).toBe("RATE_LIMITED");
  });

  it("counts each visitor separately", () => {
    const limit = rateLimit({ name: "t2", windowMs: 60_000, max: 1 });
    let passed = 0;
    limit(req("1.1.1.1"), res(), () => { passed++; });
    limit(req("2.2.2.2"), res(), () => { passed++; });
    expect(passed).toBe(2);
  });
});
