import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { query } = vi.hoisted(() => ({
  query: vi.fn(),
}));

vi.mock("@workspace/db", () => ({
  pool: { query },
}));

import seoRouter from "../seo.js";

const app = express();
app.use(seoRouter);

describe("live sitemap deployment contract", () => {
  beforeEach(() => {
    query.mockReset();
    query.mockResolvedValue({
      rows: [
        { slug: "voiceover", updated_at: "2026-09-01T00:00:00.000Z" },
        { slug: "production-only-course", updated_at: null },
      ],
    });
  });

  it("returns complete XML with every live URL exactly once", async () => {
    const response = await request(app).get("/sitemap.xml");

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toMatch(/^application\/xml;/);
    expect(response.text).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?>\n<urlset\b/);
    expect(response.text).toMatch(/<\/urlset>\n$/);
    expect(response.text).toContain("<loc>https://kaseet.com/courses/production-only-course</loc>");
    expect(response.text).toContain("<loc>https://kaseet.com/blog/");

    const locations = [...response.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    expect(locations.length).toBeGreaterThan(0);
    expect(new Set(locations).size).toBe(locations.length);
    expect(locations.filter((url) => url === "https://kaseet.com/courses/voiceover")).toHaveLength(1);
  });

  it("fails the deployment health request when production course data cannot load", async () => {
    query.mockRejectedValueOnce(new Error("production database unavailable"));

    const response = await request(app).get("/sitemap.xml");

    expect(response.status).toBe(500);
    expect(response.headers["content-type"]).toMatch(/^text\/plain;/);
  });

  it("fails the deployment health request when no active courses are returned", async () => {
    query.mockResolvedValueOnce({ rows: [] });

    const response = await request(app).get("/sitemap.xml");

    expect(response.status).toBe(500);
  });
});