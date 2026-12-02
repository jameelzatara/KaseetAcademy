/** Old standalone URLs (shared in bios/messages) must land on their React routes. */
import { describe, it, expect, beforeAll } from "vitest";
import express from "express";
import request from "supertest";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

describe("legacy redirects", () => {
  const app = express();
  beforeAll(async () => {
    const dir = mkdtempSync(join(tmpdir(), "kaseet-site-"));
    writeFileSync(join(dir, "index.html"), "<!doctype html><title>home</title>");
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
});
