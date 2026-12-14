/** Protections for anonymous course look-ups: shared in-flight queries, a cap
 *  on waiting requests, 503 (not 500) when the database cannot answer, and a
 *  per-visitor limit on /courses/<slug> page checks. */
import { describe, it, expect, vi, beforeAll } from "vitest";
import express from "express";
import http from "node:http";
import request from "supertest";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

type Row = { slug: string };
/** Fake publicReadPool: answers after `delay` ms, counts queries. */
function fakePool(opts: { delay?: number; fail?: unknown; waiting?: number; known?: string[] } = {}) {
  const pool = {
    calls: 0,
    waitingCount: opts.waiting ?? 0,
    async query(_text: string, values: string[]) {
      pool.calls++;
      await new Promise((r) => setTimeout(r, opts.delay ?? 5));
      if (opts.fail) throw opts.fail;
      const rows = (opts.known ?? ["voiceover"]).includes(values[0]) ? [{ slug: values[0], one: 1 }] : [];
      return { rows: rows as Row[] };
    },
  };
  return pool;
}

vi.mock("@workspace/db", () => ({ publicReadPool: {}, pool: {} }));

describe("courseReads", () => {
  it("shares one query between hundreds of identical requests in flight", async () => {
    const { createCourseReads } = await import("../courseReads.js");
    const pool = fakePool({ delay: 20 });
    const reads = createCourseReads(pool as never);
    const out = await Promise.all(Array.from({ length: 300 }, () => reads.getActiveCourse("voiceover")));
    expect(pool.calls).toBe(1);
    expect(out.every((r) => r?.slug === "voiceover")).toBe(true);
    // After it finished, a new request queries again (no stale sharing).
    await reads.getActiveCourse("voiceover");
    expect(pool.calls).toBe(2);
  });

  it("refuses at once when too many look-ups are already waiting", async () => {
    const { createCourseReads, CourseReadBusy, MAX_WAITING } = await import("../courseReads.js");
    const pool = fakePool({ waiting: MAX_WAITING });
    const reads = createCourseReads(pool as never);
    await expect(reads.courseExists("x")).rejects.toBeInstanceOf(CourseReadBusy);
    await expect(reads.getActiveCourse("x")).rejects.toBeInstanceOf(CourseReadBusy);
    expect(pool.calls).toBe(0);
  });

  it("treats timeouts and connection failures as 'busy', but real SQL errors as errors", async () => {
    const { createCourseReads, CourseReadBusy } = await import("../courseReads.js");
    const timeout = Object.assign(new Error("canceling statement due to statement timeout"), { code: "57014" });
    await expect(createCourseReads(fakePool({ fail: timeout }) as never).courseExists("a")).rejects.toBeInstanceOf(CourseReadBusy);
    await expect(createCourseReads(fakePool({ fail: new Error("timeout exceeded when trying to connect") }) as never).courseExists("a")).rejects.toBeInstanceOf(CourseReadBusy);
    await expect(createCourseReads(fakePool({ fail: new Error("Query read timeout") }) as never).courseExists("a")).rejects.toBeInstanceOf(CourseReadBusy);
    const bug = Object.assign(new Error('column "x" does not exist'), { code: "42703" });
    const err = await createCourseReads(fakePool({ fail: bug }) as never).courseExists("a").catch((e) => e);
    expect(err).toBe(bug);
  });

  it("never asks the database about the hidden courses", async () => {
    const { createCourseReads } = await import("../courseReads.js");
    const pool = fakePool({ known: ["masar-khataba", "public-speaking"] });
    const reads = createCourseReads(pool as never);
    expect(await reads.courseExists("masar-khataba")).toBe(false);
    expect(await reads.courseExists("public-speaking")).toBe(false);
    expect(pool.calls).toBe(0);
  });
});

describe("createCourseChecker under load", () => {
  it("hundreds of identical slugs at once → one lookup; repeats → cache", async () => {
    const { createCourseChecker } = await import("../staticSite.js");
    let calls = 0;
    const check = createCourseChecker(async () => { calls++; await new Promise((r) => setTimeout(r, 20)); return true; });
    await Promise.all(Array.from({ length: 500 }, () => check("same")));
    expect(calls).toBe(1);
    await Promise.all(Array.from({ length: 500 }, () => check("same")));
    expect(calls).toBe(1);
  });

  it("drops only the oldest cached slug when full (a flood does not wipe the cache)", async () => {
    const { createCourseChecker } = await import("../staticSite.js");
    const seen: string[] = [];
    const check = createCourseChecker(async (s) => { seen.push(s); return true; }, { maxEntries: 3 });
    for (const s of ["a", "b", "c", "d"]) await check(s);
    seen.length = 0;
    await check("d"); await check("c"); await check("b");
    expect(seen).toEqual([]);
    await check("a");
    expect(seen).toEqual(["a"]);
  });

  it("a shared lookup that fails is not cached and every waiter gets the failure", async () => {
    const { createCourseChecker } = await import("../staticSite.js");
    let calls = 0;
    const check = createCourseChecker(async () => { calls++; await new Promise((r) => setTimeout(r, 10)); throw new Error("db down"); });
    const results = await Promise.allSettled(Array.from({ length: 50 }, () => check("z")));
    expect(results.every((r) => r.status === "rejected")).toBe(true);
    expect(calls).toBe(1);
    await check("z").catch(() => {});
    expect(calls).toBe(2);
  });
});

describe("/courses/<slug> page check rate limit", () => {
  const app = express();
  let lookups = 0;
  let allow = true;
  beforeAll(async () => {
    const dir = mkdtempSync(join(tmpdir(), "kaseet-limit-"));
    writeFileSync(join(dir, "index.html"), "<!doctype html><title>home</title>");
    process.env.STATIC_SITE_DIR = dir;
    const { mountStaticSite } = await import("../staticSite.js");
    mountStaticSite(app, {
      courseExists: async () => { lookups++; return true; },
      limitCourseChecks: () => (allow ? 0 : 42),
    });
  });

  it("answers 429 + Retry-After without touching the database when over the limit", async () => {
    allow = false;
    const res = await request(app).get("/courses/anything");
    expect(res.status).toBe(429);
    expect(res.headers["retry-after"]).toBe("42");
    expect(lookups).toBe(0);
    allow = true;
    expect((await request(app).get("/courses/anything")).status).toBe(200);
    expect(lookups).toBe(1);
  });

  it("does not limit other pages", async () => {
    allow = false;
    expect((await request(app).get("/student")).status).toBe(200);
    allow = true;
  });
});

describe("GET /api/courses/:slug", () => {
  async function appWith(pool: ReturnType<typeof fakePool>) {
    vi.resetModules();
    vi.doMock("@workspace/db", () => ({ publicReadPool: pool, pool: { query: vi.fn() } }));
    const { default: router } = await import("../../routes/courses.js");
    const a = express();
    a.use("/api", router);
    return a;
  }

  it("200 for an active course, 404 for an unknown one, 404 for hidden ones", async () => {
    const app = await appWith(fakePool({ known: ["voiceover"] }));
    const ok = await request(app).get("/api/courses/voiceover");
    expect(ok.status).toBe(200);
    expect(ok.body.slug).toBe("voiceover");
    expect((await request(app).get("/api/courses/nope")).status).toBe(404);
    expect((await request(app).get("/api/courses/masar-khataba")).status).toBe(404);
  });

  it("503 + Retry-After when the database times out or is overloaded", async () => {
    const timeout = Object.assign(new Error("statement timeout"), { code: "57014" });
    const slow = await request(await appWith(fakePool({ fail: timeout }))).get("/api/courses/voiceover");
    expect(slow.status).toBe(503);
    expect(slow.headers["retry-after"]).toBe("30");
    const full = await request(await appWith(fakePool({ waiting: 999 }))).get("/api/courses/voiceover");
    expect(full.status).toBe(503);
  });

  it("300 identical requests at once → a handful of database queries, all 200", async () => {
    const pool = fakePool({ delay: 30 });
    const app = await appWith(pool);
    const server = app.listen(0, "127.0.0.1");
    await new Promise((r) => server.once("listening", r));
    const port = (server.address() as { port: number }).port;
    // 100 sockets (Windows refuses ~200+ simultaneous local connects); 300 requests.
    const agent = new http.Agent({ keepAlive: true, maxSockets: 100 });
    const get = () => new Promise<number>((ok, fail) => {
      http.get({ host: "127.0.0.1", port, path: "/api/courses/voiceover", agent }, (r) => { r.resume(); r.on("end", () => ok(r.statusCode ?? 0)); }).on("error", fail);
    });
    const statuses = await Promise.all(Array.from({ length: 300 }, get));
    agent.destroy();
    server.close();
    expect(statuses.every((s) => s === 200)).toBe(true);
    // Without sharing this would be 300 queries.
    expect(pool.calls).toBeLessThanOrEqual(10);
  });
});
