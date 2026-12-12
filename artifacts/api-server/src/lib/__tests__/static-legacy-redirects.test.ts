/** Old standalone URLs (shared in bios/messages) must land on their React routes,
 *  and every prerendered page answers on one URL, without a trailing slash. */
import { describe, it, expect, beforeAll } from "vitest";
import express from "express";
import request from "supertest";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

describe("static site URLs", () => {
  const app = express();
  beforeAll(async () => {
    const dir = mkdtempSync(join(tmpdir(), "kaseet-site-"));
    writeFileSync(join(dir, "index.html"), "<!doctype html><title>home</title>");
    mkdirSync(join(dir, "courses", "voiceover"), { recursive: true });
    writeFileSync(join(dir, "courses", "voiceover", "index.html"), "<!doctype html><title>voiceover</title>");
    writeFileSync(join(dir, "courses", "voiceover", "index.en.html"), "<!doctype html><title>voiceover en</title>");
    writeFileSync(join(dir, "index.en.html"), "<!doctype html><title>home en</title>");
    process.env.STATIC_SITE_DIR = dir;
    const { mountStaticSite } = await import("../staticSite.js");
    mountStaticSite(app);
  });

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
  });

  it("serves the English copy for ?lang=en, including the homepage", async () => {
    const page = await request(app).get("/courses/voiceover?lang=en");
    expect(page.status).toBe(200);
    expect(page.text).toContain("<title>voiceover en</title>");
    const home = await request(app).get("/?lang=en");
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
    for (const path of ["/student", "/checkout", "/checkout/success", "/admin", "/admin/orders", "/student-work/admin", "/apply/trainer", "/courses/new-course-from-admin", "/sign-in"]) {
      const res = await request(app).get(path);
      expect(res.status, path).toBe(200);
    }
  });
});
