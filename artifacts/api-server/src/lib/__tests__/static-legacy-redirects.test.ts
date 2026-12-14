/** Old standalone URLs (shared in bios/messages) must land on their React routes,
 *  and every prerendered page answers on one URL, without a trailing slash. */
import { describe, it, expect, beforeAll } from "vitest";
import express from "express";
import request from "supertest";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** What the fake "courses table" answers; each test sets it. */
let lookup: (slug: string) => Promise<boolean> = async () => true;

const page = (dir: string, path: string, title: string) => {
  mkdirSync(join(dir, path), { recursive: true });
  writeFileSync(join(dir, path, "index.html"), `<!doctype html><title>${title}</title>`);
};

describe("static site URLs", () => {
  const app = express();
  /** Same site, but a course check that times out after 50 ms. */
  const slowApp = express();
  beforeAll(async () => {
    const dir = mkdtempSync(join(tmpdir(), "kaseet-site-"));
    writeFileSync(join(dir, "index.html"), "<!doctype html><title>home</title>");
    mkdirSync(join(dir, "courses", "voiceover"), { recursive: true });
    writeFileSync(join(dir, "courses", "voiceover", "index.html"), "<!doctype html><title>voiceover</title>");
    writeFileSync(join(dir, "courses", "voiceover", "index.en.html"), "<!doctype html><title>voiceover en</title>");
    writeFileSync(join(dir, "index.en.html"), "<!doctype html><title>home en</title>");
    page(dir, "privacy-policy", "privacy");
    page(dir, "masterclass-voice", "masterclass voice");
    page(dir, "masterclass-elam", "masterclass elam");
    page(dir, "student-work", "student work");
    page(dir, "voice-test", "voice test");
    process.env.STATIC_SITE_DIR = dir;
    const { mountStaticSite, createCourseChecker } = await import("../staticSite.js");
    mountStaticSite(app, { courseExists: (slug) => lookup(slug) });
    mountStaticSite(slowApp, {
      courseExists: createCourseChecker(() => new Promise<boolean>(() => {}), { timeoutMs: 50 }),
    });
  });

  // ── Existing behaviour (regression) ─────────────────────────────

  it("301s /voice-test.html to /voice-test, keeping the query string", async () => {
    const res = await request(app).get("/voice-test.html?utm_source=instagram&x=1");
    expect(res.status).toBe(301);
    expect(res.headers.location).toBe("/voice-test?utm_source=instagram&x=1");
    const plain = await request(app).get("/voice-test.html");
    expect(plain.headers.location).toBe("/voice-test");
  });

  it("serves a prerendered page from its slash-less URL with no redirect", async () => {
    const res = await request(app).get("/courses/voiceover");
    expect(res.status).toBe(200);
    expect(res.text).toContain("<title>voiceover</title>");
  });

  it("301s the trailing-slash form to the slash-less URL, keeping the query string", async () => {
    const res = await request(app).get("/courses/voiceover/?ref=ig");
    expect(res.status).toBe(301);
    expect(res.headers.location).toBe("/courses/voiceover?ref=ig");
  });

  it("sends legacy course URLs straight to the slash-less page", async () => {
    const res = await request(app).get("/courses/voiceover-basics");
    expect(res.status).toBe(301);
    expect(res.headers.location).toBe("/courses/voiceover");
    const masar = await request(app).get("/courses/masar-soti");
    expect(masar.status).toBe(301);
    expect(masar.headers.location).toBe("/masterclass-voice");
  });

  it("serves the English copy for ?lang=en, including the homepage", async () => {
    const page = await request(app).get("/courses/voiceover?lang=en");
    expect(page.status).toBe(200);
    expect(page.text).toContain("<title>voiceover en</title>");
    const home = await request(app).get("/?lang=en");
    expect(home.status).toBe(200);
    expect(home.text).toContain("<title>home en</title>");
    const arabic = await request(app).get("/");
    expect(arabic.text).toContain("<title>home</title>");
  });

  it("still serves the SPA shell for app routes without a prerendered copy", async () => {
    const res = await request(app).get("/student");
    expect(res.status).toBe(200);
    expect(res.text).toContain("<title>home</title>");
  });

  it("answers unknown paths with the app shell and HTTP 404", async () => {
    const res = await request(app).get("/no-such-page");
    expect(res.status).toBe(404);
    expect(res.headers["x-robots-tag"]).toBe("noindex");
    expect(res.text).toContain("<title>home</title>");
    expect((await request(app).get("/blog/no-such-post")).status).toBe(404);
    expect((await request(app).get("/trainers/no-such-trainer")).status).toBe(404);
  });

  it("keeps HTTP 200 for app routes that have no prerendered page", async () => {
    lookup = async () => true;
    for (const path of ["/student", "/checkout", "/checkout/success", "/admin", "/admin/orders", "/student-work/admin", "/apply/trainer", "/sign-in", "/events", "/courses/new-course-from-admin"]) {
      const res = await request(app).get(path);
      expect(res.status, path).toBe(200);
    }
  });

  // ── New legacy redirects ────────────────────────────────────────

  it("301s the old English homepage URLs to /?lang=en", async () => {
    for (const path of ["/en/", "/en", "/en/home/", "/en/home"]) {
      const res = await request(app).get(path);
      expect(res.status, path).toBe(301);
      expect(res.headers.location, path).toBe("/?lang=en");
    }
  });

  it("merges the old query string into a target that has its own query", async () => {
    const utm = await request(app).get("/en/?utm_source=ig&utm_campaign=dec");
    expect(utm.headers.location).toBe("/?lang=en&utm_source=ig&utm_campaign=dec");
    const dup = await request(app).get("/en/?lang=ar&utm_source=x");
    expect(dup.headers.location).toBe("/?lang=en&utm_source=x");
  });

  it("301s /privacy to /privacy-policy, keeping the query string", async () => {
    const res = await request(app).get("/privacy");
    expect(res.status).toBe(301);
    expect(res.headers.location).toBe("/privacy-policy");
    const utm = await request(app).get("/privacy?utm_source=x");
    expect(utm.headers.location).toBe("/privacy-policy?utm_source=x");
  });

  it("301s the old masterclass short links from the server", async () => {
    const soti = await request(app).get("/masar-soti");
    expect(soti.status).toBe(301);
    expect(soti.headers.location).toBe("/masterclass-voice");
    const slash = await request(app).get("/masar-soti/?utm_source=story");
    expect(slash.status).toBe(301);
    expect(slash.headers.location).toBe("/masterclass-voice?utm_source=story");
    const elami = await request(app).get("/masar-elami");
    expect(elami.status).toBe(301);
    expect(elami.headers.location).toBe("/masterclass-elam");
  });

  it("reaches a 200 page from every new redirect in one hop, with no loop", async () => {
    const starts = ["/en/", "/en", "/en/home/", "/en/home", "/en/?utm_source=ig", "/privacy", "/privacy?utm_source=x", "/masar-soti", "/masar-soti/?utm_source=story", "/masar-elami"];
    for (const start of starts) {
      const seen = new Set<string>();
      let url = start;
      let res = await request(app).get(url);
      while (res.status === 301 && seen.size < 5) {
        seen.add(url);
        url = res.headers.location as string;
        expect(seen.has(url), `${start} loops at ${url}`).toBe(false);
        res = await request(app).get(url);
      }
      expect(res.status, start).toBe(200);
      expect(seen.size, start).toBe(1);
    }
  });

  // ── Soft-404 fixes ──────────────────────────────────────────────

  it("answers /masar-khataba with 404 + noindex (that masterclass does not exist)", async () => {
    const res = await request(app).get("/masar-khataba");
    expect(res.status).toBe(404);
    expect(res.headers["x-robots-tag"]).toBe("noindex");
  });

  it("answers unknown sub-paths of old sections with 404, keeping their known redirects", async () => {
    for (const path of ["/kaseet-academy/anything", "/graduation-projects/xyz"]) {
      const res = await request(app).get(path);
      expect(res.status, path).toBe(404);
      expect(res.headers["x-robots-tag"], path).toBe("noindex");
    }
    const known = await request(app).get("/kaseet-academy/voiceover");
    expect(known.status).toBe(301);
    expect(known.headers.location).toBe("/courses/voiceover");
    const grad = await request(app).get("/graduation-projects/");
    expect(grad.status).toBe(301);
    expect(grad.headers.location).toBe("/student-work");
    const root = await request(app).get("/kaseet-academy");
    expect(root.status).toBe(301);
    expect(root.headers.location).toBe("/");
  });

  // ── Course check: 200 / 404 / 503 ───────────────────────────────

  it("serves an active course from the database with 200", async () => {
    lookup = async (slug) => slug === "new-course";
    const res = await request(app).get("/courses/new-course");
    expect(res.status).toBe(200);
    expect(res.headers["x-robots-tag"]).toBeUndefined();
  });

  it("answers a course the database does not have with 404 + noindex", async () => {
    lookup = async () => false;
    const res = await request(app).get("/courses/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.headers["x-robots-tag"]).toBe("noindex");
  });

  it("answers 503 (not 200, not noindex) when the course cannot be checked", async () => {
    lookup = async () => { throw new Error("db down"); };
    const res = await request(app).get("/courses/x");
    expect(res.status).toBe(503);
    expect(res.headers["retry-after"]).toBe("300");
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(res.headers["x-robots-tag"]).toBeUndefined();
  });

  it("answers 503 when the course check times out", async () => {
    const res = await request(slowApp).get("/courses/slow-course");
    expect(res.status).toBe(503);
    expect(res.headers["retry-after"]).toBe("300");
  });

  it("never touches the database for prerendered course pages", async () => {
    lookup = async () => { throw new Error("db down"); };
    const res = await request(app).get("/courses/voiceover");
    expect(res.status).toBe(200);
    expect(res.text).toContain("<title>voiceover</title>");
  });
});

describe("createCourseChecker", () => {
  it("caches answers for the TTL, so one slug is looked up once", async () => {
    const { createCourseChecker } = await import("../staticSite.js");
    let calls = 0;
    const check = createCourseChecker(async () => { calls++; return true; }, { ttlMs: 60_000 });
    expect(await check("a")).toBe(true);
    expect(await check("a")).toBe(true);
    expect(calls).toBe(1);
  });

  it("caches 'not found' too, but never caches a failure", async () => {
    const { createCourseChecker } = await import("../staticSite.js");
    let fail = true;
    let calls = 0;
    const check = createCourseChecker(async () => {
      calls++;
      if (fail) throw new Error("db down");
      return false;
    });
    await expect(check("b")).rejects.toThrow("db down");
    fail = false;
    expect(await check("b")).toBe(false);
    expect(await check("b")).toBe(false);
    expect(calls).toBe(2);
  });

  it("rejects when the lookup is slower than the timeout", async () => {
    const { createCourseChecker } = await import("../staticSite.js");
    const check = createCourseChecker(() => new Promise<boolean>(() => {}), { timeoutMs: 20 });
    await expect(check("c")).rejects.toThrow(/timed out/);
  });
});
