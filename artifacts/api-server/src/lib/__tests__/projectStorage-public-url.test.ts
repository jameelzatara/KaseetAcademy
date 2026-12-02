/**
 * signPublicProjectObject — cache-friendly signed URLs for public media.
 * Presigning is computed locally (no network), so dummy credentials suffice.
 */
import { describe, it, expect, beforeAll } from "vitest";

beforeAll(() => {
  process.env.S3_ENDPOINT = "https://example.r2.cloudflarestorage.com";
  process.env.S3_BUCKET = "kaseet-media";
  process.env.S3_ACCESS_KEY_ID = "test-access-key";
  process.env.S3_SECRET_ACCESS_KEY = "test-secret-key";
});

const ID = "5abaf6a1-26cd-4ec6-85fc-e54a4990a308";
const HOUR = 60 * 60 * 1000;
const WINDOW_START = Date.UTC(2026, 11, 2, 6, 0, 0); // a 6-hour boundary

describe("signPublicProjectObject", () => {
  it("returns the same URL for every request within a 6-hour window", async () => {
    const { signPublicProjectObject } = await import("../projectStorage.js");
    const a = await signPublicProjectObject(ID, WINDOW_START + 1 * HOUR);
    const b = await signPublicProjectObject(ID, WINDOW_START + 5 * HOUR + 59 * 60 * 1000);
    expect(a).toBe(b);
  });

  it("returns a different URL in the next window", async () => {
    const { signPublicProjectObject } = await import("../projectStorage.js");
    const a = await signPublicProjectObject(ID, WINDOW_START + 5 * HOUR);
    const b = await signPublicProjectObject(ID, WINDOW_START + 6 * HOUR + 1);
    expect(a).not.toBe(b);
  });

  it("signs a GET for the right object, valid for 7 days from the window start", async () => {
    const { signPublicProjectObject } = await import("../projectStorage.js");
    const url = new URL(await signPublicProjectObject(ID, WINDOW_START + 2 * HOUR));
    // Virtual-hosted style, same as production links: bucket in the host name.
    expect(url.host).toBe("kaseet-media.example.r2.cloudflarestorage.com");
    expect(url.pathname).toBe(`/graduation-projects/${ID}`);
    expect(url.searchParams.get("X-Amz-Date")).toBe("20261202T060000Z");
    expect(url.searchParams.get("X-Amz-Expires")).toBe(String(7 * 24 * 60 * 60));
    expect(url.searchParams.get("X-Amz-Signature")).toMatch(/^[0-9a-f]{64}$/);
  });

  it("rejects ids that are not UUIDs", async () => {
    const { signPublicProjectObject } = await import("../projectStorage.js");
    await expect(signPublicProjectObject("../etc/passwd")).rejects.toThrow("Invalid object");
  });
});
