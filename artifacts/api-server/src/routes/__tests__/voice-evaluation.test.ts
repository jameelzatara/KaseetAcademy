/**
 * /api/voice-evaluation — raw audio upload → R2 → one evaluation row + one
 * single-use 20% Voiceover Basics code (inactive until the report is sent).
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import express from "express";
import request from "supertest";

const mockQuery = vi.hoisted(() => vi.fn());
const clientQuery = vi.hoisted(() => vi.fn());
const mockConnect = vi.hoisted(() => vi.fn());
vi.mock("@workspace/db", () => ({ pool: { query: mockQuery, connect: mockConnect } }));

const s3Send = vi.hoisted(() => vi.fn());
vi.mock("../../lib/projectStorage.js", () => ({
  storage: () => ({ s3: { send: s3Send }, bucket: "kaseet-media" }),
}));

import voiceRouter, { resetVoiceRateLimit } from "../voiceEvaluation.js";
import { activateVoiceDiscount, sniffAudio, newVoiceCode } from "../../lib/voiceEvaluations.js";
import { validateDiscountCode } from "../../lib/discounts.js";

const app = express();
app.use(express.json());
app.use("/api", voiceRouter);

// A WebM-looking body (EBML magic) big enough to pass the size floor.
const webm = () => { const b = Buffer.alloc(20_000, 1); b.set([0x1a, 0x45, 0xdf, 0xa3], 0); return b; };
const meta = (over: Record<string, unknown> = {}) => Buffer.from(JSON.stringify({
  name: "سارة خالد", phone: "962791234567", country: "الأردن", category: "ads",
  level: "l1", goal: "g2", when: "w1", durationSec: 31, metrics: { snr: 32 }, consent: true, ...over,
})).toString("base64url");

const post = (body: Buffer, metaHeader?: string) => {
  const r = request(app).post("/api/voice-evaluation").set("Content-Type", "audio/webm");
  return (metaHeader ? r.set("X-Voice-Meta", metaHeader) : r).send(body);
};

beforeEach(() => {
  vi.clearAllMocks();
  resetVoiceRateLimit();
  mockQuery.mockResolvedValue({ rows: [] }); // no recent submission
  s3Send.mockResolvedValue({});
  mockConnect.mockResolvedValue({ query: clientQuery, release: vi.fn() });
  clientQuery.mockImplementation(async (sql: string) => {
    if (sql.includes("INSERT INTO discount_codes")) return { rows: [{ id: 77 }] };
    if (sql.includes("INSERT INTO voice_evaluations")) return { rows: [{ id: 5 }] };
    return { rows: [] };
  });
});

describe("POST /api/voice-evaluation", () => {
  it("stores the audio in R2 and creates one evaluation + an inactive 20% Basics code", async () => {
    const res = await post(webm(), meta());
    expect(res.status).toBe(201);
    expect(res.body.code).toMatch(/^KS-VC-[A-HJ-NP-Z2-9]{6}$/);
    expect(res.body.discount).toEqual({ percent: 20, courseSlug: "voiceover", validDays: 7 });

    const put = s3Send.mock.calls[0][0].input;
    expect(put.Key).toMatch(/^voice-evaluations\/[0-9a-f-]{36}\.webm$/);
    expect(put.ContentType).toBe("audio/webm");

    const sqls = clientQuery.mock.calls.map((c) => c[0] as string);
    expect(sqls[0]).toBe("BEGIN");
    const disc = clientQuery.mock.calls.find((c) => String(c[0]).includes("INSERT INTO discount_codes"))!;
    expect(disc[0]).toMatch(/'percent'.*1, false/s);
    expect(disc[1]).toEqual([res.body.code, 20, "voiceover", "voice-evaluation"]);
    const ev = clientQuery.mock.calls.find((c) => String(c[0]).includes("INSERT INTO voice_evaluations"))!;
    expect(ev[1].slice(0, 3)).toEqual(["سارة خالد", "962791234567", res.body.code]);
    expect(ev[1]).toContain(77); // linked to its discount code
    expect(sqls).toContain("COMMIT");
  });

  it("saves the recording in Google Drive as '<code> – <name> – <phone>' when Drive is configured", async () => {
    process.env.VOICE_DRIVE_WEBHOOK_URL = "https://script.google.com/macros/s/test/exec";
    process.env.VOICE_DRIVE_WEBHOOK_TOKEN = "secret";
    const fetchMock = vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ ok: true, fileId: "f1", url: "https://drive.google.com/file/d/f1/view" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    try {
      const res = await post(webm(), meta());
      expect(res.status).toBe(201);
      const sent = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(sent.token).toBe("secret");
      expect(sent.mimeType).toBe("audio/webm");
      expect(sent.fileName).toBe(`${res.body.code} – سارة خالد – 962791234567.webm`);
      expect(Buffer.from(sent.audio, "base64").length).toBe(20_000);
      expect(s3Send).not.toHaveBeenCalled(); // Drive is primary; R2 untouched
      const ev = clientQuery.mock.calls.find((c) => String(c[0]).includes("INSERT INTO voice_evaluations"))!;
      expect(ev[1]).toContain("https://drive.google.com/file/d/f1/view"); // audio_ref = Drive link
      expect(ev[1][10]).toBeNull(); // no R2 key
    } finally {
      vi.unstubAllGlobals();
      delete process.env.VOICE_DRIVE_WEBHOOK_URL;
      delete process.env.VOICE_DRIVE_WEBHOOK_TOKEN;
    }
  });

  it("keeps the recording in R2 with a note when Drive fails", async () => {
    process.env.VOICE_DRIVE_WEBHOOK_URL = "https://script.google.com/macros/s/test/exec";
    process.env.VOICE_DRIVE_WEBHOOK_TOKEN = "secret";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: false, error: "SERVER" }), { status: 200 })));
    try {
      const res = await post(webm(), meta());
      expect(res.status).toBe(201);
      expect(s3Send).toHaveBeenCalledTimes(1);
      const ev = clientQuery.mock.calls.find((c) => String(c[0]).includes("INSERT INTO voice_evaluations"))!;
      expect(ev[1][10]).toMatch(/^voice-evaluations\//);
      expect(ev[1][15]).toMatch(/احتياطياً/);
    } finally {
      vi.unstubAllGlobals();
      delete process.env.VOICE_DRIVE_WEBHOOK_URL;
      delete process.env.VOICE_DRIVE_WEBHOOK_TOKEN;
    }
  });

  it("rejects missing or invalid fields before storing anything", async () => {
    expect((await post(webm())).body.error).toBe("BAD_FIELDS");
    expect((await post(webm(), meta({ consent: false }))).body.error).toBe("BAD_FIELDS");
    expect((await post(webm(), meta({ phone: "07-9" }))).body.error).toBe("BAD_FIELDS");
    expect((await post(webm(), meta({ name: " " }))).body.error).toBe("BAD_FIELDS");
    expect(s3Send).not.toHaveBeenCalled();
  });

  it("rejects empty, tiny or non-audio bodies", async () => {
    expect((await post(Buffer.alloc(100), meta())).body.error).toBe("NO_AUDIO");
    const res = await post(Buffer.alloc(20_000, 7), meta());
    expect(res.status).toBe(415);
    expect(res.body.error).toBe("BAD_AUDIO");
    expect(s3Send).not.toHaveBeenCalled();
  });

  it("rejects recordings shorter than the minimum", async () => {
    const res = await post(webm(), meta({ durationSec: 6 }));
    expect(res.body.error).toBe("BAD_DURATION");
    expect(s3Send).not.toHaveBeenCalled();
  });

  it("answers DUPLICATE for a phone that already sent a sample this week", async () => {
    mockQuery.mockResolvedValueOnce({ rows: [{ "?column?": 1 }] });
    const res = await post(webm(), meta());
    expect(res.status).toBe(409);
    expect(res.body.error).toBe("DUPLICATE");
    expect(s3Send).not.toHaveBeenCalled();
  });

  it("returns a friendly 500 when storage fails, without creating a record", async () => {
    s3Send.mockRejectedValueOnce(new Error("R2 down"));
    const res = await post(webm(), meta());
    expect(res.status).toBe(500);
    expect(res.body.message).toMatch(/واتساب/);
    expect(mockConnect).not.toHaveBeenCalled();
  });

  it("rate-limits after 5 attempts per hour", async () => {
    for (let i = 0; i < 5; i++) await post(Buffer.alloc(10), meta());
    expect((await post(webm(), meta())).status).toBe(429);
  });
});

describe("voice codes", () => {
  it("sniffs the real container type", () => {
    expect(sniffAudio(webm())?.mime).toBe("audio/webm");
    const mp4 = Buffer.alloc(64); mp4.write("ftypM4A ", 4, "latin1");
    expect(sniffAudio(mp4)?.mime).toBe("audio/mp4");
    expect(sniffAudio(Buffer.from("not audio at all"))).toBeNull();
  });

  it("generates unambiguous codes", () => {
    for (let i = 0; i < 200; i++) expect(newVoiceCode()).toMatch(/^KS-VC-[A-HJ-NP-Z2-9]{6}$/);
  });

  it("activates the code for 7 days once the report is sent, only the first time", async () => {
    const expires = new Date(Date.now() + 7 * 864e5).toISOString();
    clientQuery.mockImplementation(async (sql: string) => {
      if (sql.startsWith("SELECT code")) return { rows: [{ code: "KS-VC-ABCDEF", discount_code_id: 77, report_sent_at: null }] };
      if (sql.includes("UPDATE discount_codes")) return { rows: [{ expires_at: expires }] };
      return { rows: [] };
    });
    const out = await activateVoiceDiscount(5);
    expect(out?.code).toBe("KS-VC-ABCDEF");
    const upd = clientQuery.mock.calls.find((c) => String(c[0]).includes("UPDATE discount_codes"))!;
    expect(upd[0]).toMatch(/is_active = true/);
    expect(upd[1]).toEqual([77, 7]);

    clientQuery.mockImplementation(async (sql: string) =>
      sql.startsWith("SELECT code")
        ? { rows: [{ code: "KS-VC-ABCDEF", discount_code_id: 77, report_sent_at: new Date() }] }
        : { rows: [] });
    expect(await activateVoiceDiscount(5)).toBeNull();
  });

  it("checkout explains an inactive voice code and limits it to Basics", async () => {
    const row = { id: 77, code: "KS-VC-ABCDEF", type: "percent", value: "20", applies_to: "voiceover",
      max_uses: 1, used_count: 0, expires_at: null, is_active: false, created_by: "voice-evaluation" };
    mockQuery.mockResolvedValueOnce({ rows: [row] });
    await expect(validateDiscountCode("ks-vc-abcdef", "voiceover")).rejects.toThrow("CODE_PENDING_REPORT");

    const live = { ...row, is_active: true, expires_at: new Date(Date.now() + 864e5).toISOString() };
    mockQuery.mockResolvedValueOnce({ rows: [live] });
    await expect(validateDiscountCode("KS-VC-ABCDEF", "masar-soti")).rejects.toThrow("CODE_VOICE_BASICS_ONLY");

    mockQuery.mockResolvedValueOnce({ rows: [live] });
    await expect(validateDiscountCode("KS-VC-ABCDEF", "voiceover")).resolves.toMatchObject({ type: "percent", value: 20 });
  });
});
