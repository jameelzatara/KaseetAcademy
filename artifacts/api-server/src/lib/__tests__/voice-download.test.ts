import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import express from "express";
import request from "supertest";

const query = vi.hoisted(() => vi.fn());
vi.mock("@workspace/db", () => ({ pool: { query } }));
import voiceBank from "../../routes/voiceBank";
import { audioExtension, downloadFilename } from "../voiceDownload";

const ID = "11111111-1111-4111-8111-111111111111";
const row = { name: "سارة الخطيب", title: "إعلان/عطر", added: new Date("2026-12-01T10:00:00Z"), audioUrl: `/api/graduation-projects/media/${ID}` };
const fetchMock = vi.fn();
const app = (session: object) => express()
  .use((req, _res, next) => { (req as any).session = session; next(); })
  .use("/api", voiceBank);
/** Signed in as a staff account with this role; `samples` is what the recording look-up returns. */
const signedIn = (role: string, samples: object[] = [row]) => {
  query.mockImplementation(async (sql: string) => /FROM samples/.test(sql)
    ? { rows: samples } : { rows: [{ role, is_active: true, name: "Test", session_version: 1 }] });
  return app({ consultantId: 2 });
};
const url = "/api/admin/voices/samples/7/download";
const head = (status: number) => new Response(null, { status, headers: { "content-type": "audio/mpeg", "content-length": "5000" } });

beforeAll(() => {
  process.env.S3_ENDPOINT = "https://example.r2.cloudflarestorage.com";
  process.env.S3_BUCKET = "kaseet-media";
  process.env.S3_ACCESS_KEY_ID = "test-access-key";
  process.env.S3_SECRET_ACCESS_KEY = "test-secret-key";
});
beforeEach(() => { vi.stubGlobal("fetch", fetchMock); });
afterEach(() => { vi.unstubAllGlobals(); query.mockReset(); fetchMock.mockReset(); });

describe("download filename", () => {
  it("uses student, title and date, dropping characters file systems reject", () => {
    expect(downloadFilename({ ...row, mimeType: "audio/mpeg" })).toBe("سارة الخطيب - إعلان عطر - 2026-12-01.mp3");
    expect(downloadFilename({ name: 'a\r\n"b', title: "", added: "bad", mimeType: "audio/x-wav" })).toBe("a b.wav");
  });
  it("maps common audio types", () => {
    expect(audioExtension("audio/mp4")).toBe("m4a");
    expect(audioExtension("audio/x-caf")).toBe("caf");
  });
});

describe("GET /admin/voices/samples/:id/download", () => {
  it("rejects visitors and plain consultants without reading the recording", async () => {
    expect((await request(app({})).get(url)).status).toBe(401);
    expect((await request(signedIn("consultant")).get(url)).status).toBe(403);
    expect(query.mock.calls.some(([sql]) => /FROM samples/.test(sql))).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it.each(["sound_engineer", "admin"])("gives %s a 15-minute attachment link to the stored object", async (role) => {
    fetchMock.mockResolvedValue(head(200));
    const res = await request(signedIn(role)).get(url);
    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toBe("no-store");
    const link = new URL(res.body.url);
    expect(link.pathname).toBe(`/graduation-projects/${ID}`);
    expect(link.searchParams.get("X-Amz-Expires")).toBe("900");
    const disposition = link.searchParams.get("response-content-disposition")!;
    expect(disposition).toMatch(/^attachment; filename="kaseet\.mp3"; filename\*=UTF-8''/);
    expect(decodeURIComponent(disposition.split("UTF-8''")[1])).toBe("سارة الخطيب - إعلان عطر - 2026-12-01.mp3");
  });
  it("reports bad ids, unknown recordings, missing files and storage failures", async () => {
    const engineer = signedIn("sound_engineer");
    expect((await request(engineer).get("/api/admin/voices/samples/abc/download")).status).toBe(400);
    expect((await request(signedIn("sound_engineer", [])).get(url)).status).toBe(404);
    signedIn("sound_engineer");
    fetchMock.mockResolvedValueOnce(head(404));
    expect((await request(engineer).get(url)).status).toBe(404);
    fetchMock.mockResolvedValueOnce(head(500));
    expect((await request(engineer).get(url)).status).toBe(503);
  });
});
