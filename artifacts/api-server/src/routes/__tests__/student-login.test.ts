/**
 * Student email-code sign-in: request a code, verify it, read /me, log out.
 * The database and email sender are mocked; codes are captured from the "sent" email.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import express from "express";
import session from "express-session";
import request from "supertest";

vi.hoisted(() => { process.env.SESSION_SECRET ??= "test-secret-student"; });

type CodeRow = { id: number; email: string; code_hash: string; attempts: number; used_at: Date | null; expires_at: Date; created_at: Date };
const db = vi.hoisted(() => ({
  codes: [] as any[],
  enrolledEmails: new Set<string>(),
  sent: [] as { to: string; subject: string; text: string }[],
}));

vi.mock("../../lib/email.js", () => ({
  sendEmail: vi.fn(async (m: any) => { db.sent.push(m); return { ok: true }; }),
}));

vi.mock("@workspace/db", () => ({
  pool: {
    query: vi.fn(async (sql: string, params: any[] = []) => {
      const s = sql.replace(/\s+/g, " ");
      if (s.startsWith("SELECT 1 FROM orders")) return { rows: db.enrolledEmails.has(params[0]) ? [{}] : [] };
      if (s.includes("count(*)::text AS n FROM student_login_codes")) return { rows: [{ n: String(db.codes.filter((c: CodeRow) => c.email === params[0]).length) }] };
      if (s.startsWith("INSERT INTO student_login_codes")) {
        db.codes.push({ id: db.codes.length + 1, email: params[0], code_hash: params[1], attempts: 0, used_at: null, expires_at: new Date(Date.now() + 600_000), created_at: new Date() });
        return { rows: [] };
      }
      if (s.startsWith("UPDATE student_login_codes SET attempts")) {
        const row = [...db.codes].reverse().find((c: CodeRow) => c.email === params[0] && !c.used_at && c.expires_at > new Date());
        if (!row || row.attempts >= params[1]) return { rows: [] };
        row.attempts++;
        return { rows: [{ id: row.id, code_hash: row.code_hash }] };
      }
      if (s.startsWith("UPDATE student_login_codes SET used_at")) {
        const row = db.codes.find((c: CodeRow) => c.id === params[0] && !c.used_at);
        if (!row) return { rows: [] };
        row.used_at = new Date();
        return { rows: [{ id: row.id }] };
      }
      if (s.includes("FROM orders o")) return { rows: [{ id: "KS-1", course_slug: "voiceover", mode: "onsite", plan: "deposit", status: "deposit_paid", first_name: "Sara", total_jod: 216, total_usd: null, paid_jod: 100, remaining_jod: 116, currency: "jod", created_at: new Date(), course_name_ar: "أساسيات التعليق", start_date: "2027-01-10", end_date: "2027-02-10", days_ar: "الأحد والثلاثاء", time_24: "18:00-20:00", time_ar: "6 مساءً", platform: "استوديو كاسيت", trainer_name: "رنا العزام" }] };
      if (s.includes("FROM installments")) return { rows: [{ order_id: "KS-1", seq: 1, amount_jod: "100", amount_usd: null, paid_at: new Date(), due_at: null }] };
      return { rows: [] };
    }),
  },
}));

const { default: studentRouter } = await import("../student");

function makeApp() {
  const app = express();
  app.use(express.json());
  app.use(session({ secret: "x", resave: false, saveUninitialized: false }) as unknown as express.RequestHandler);
  app.use("/api", studentRouter);
  return app;
}
const codeFromLastEmail = () => db.sent.at(-1)!.text.match(/\d{6}/)![0];

describe("student email-code sign-in", () => {
  beforeEach(() => { db.codes.length = 0; db.sent.length = 0; db.enrolledEmails.clear(); });

  it("sends a code only to emails with a paid order, but answers the same for both", async () => {
    db.enrolledEmails.add("sara@example.com");
    const app = makeApp();
    const a = await request(app).post("/api/student/request-code").send({ email: "  Sara@Example.com " });
    const b = await request(app).post("/api/student/request-code").send({ email: "nobody@example.com" });
    expect(a.status).toBe(200); expect(b.status).toBe(200);
    expect(a.body).toEqual(b.body);
    expect(db.sent).toHaveLength(1);
    expect(db.sent[0].to).toBe("sara@example.com");
    expect(db.codes[0].code_hash).not.toContain(codeFromLastEmail()); // stored hashed
  });

  it("rejects a bad email", async () => {
    const r = await request(makeApp()).post("/api/student/request-code").send({ email: "not-an-email" });
    expect(r.status).toBe(400);
  });

  it("signs in with the right code, shows the student's orders, and logs out", async () => {
    db.enrolledEmails.add("sara@example.com");
    const agent = request.agent(makeApp());
    await agent.post("/api/student/request-code").send({ email: "sara@example.com" });
    expect((await agent.get("/api/student/me")).status).toBe(401);

    const ok = await agent.post("/api/student/verify").send({ email: "sara@example.com", code: codeFromLastEmail() });
    expect(ok.status).toBe(200);

    const me = await agent.get("/api/student/me");
    expect(me.status).toBe(200);
    expect(me.body.firstName).toBe("Sara");
    expect(me.body.orders[0]).toMatchObject({ courseSlug: "voiceover", remainingJOD: 116, cohort: { startDate: "2027-01-10" } });
    expect(me.body.orders[0].installments[0]).toMatchObject({ seq: 1, amountJOD: 100 });

    // A used code can't be used again
    const again = await request(makeApp()).post("/api/student/verify").send({ email: "sara@example.com", code: codeFromLastEmail() });
    expect(again.status).toBe(400);

    await agent.post("/api/student/logout");
    expect((await agent.get("/api/student/me")).status).toBe(401);
  });

  it("parallel guesses can't get past the 5-try limit", async () => {
    db.enrolledEmails.add("sara@example.com");
    const app = makeApp();
    await request(app).post("/api/student/request-code").send({ email: "sara@example.com" });
    const right = codeFromLastEmail();
    const wrongCode = right === "000000" ? "111111" : "000000";
    await Promise.all(Array.from({ length: 12 }, () => request(app).post("/api/student/verify").send({ email: "sara@example.com", code: wrongCode })));
    expect(db.codes.at(-1)!.attempts).toBe(5);
    expect((await request(app).post("/api/student/verify").send({ email: "sara@example.com", code: right })).status).toBe(400);
  });

  it("locks the code after 5 wrong tries", async () => {
    db.enrolledEmails.add("sara@example.com");
    const app = makeApp();
    await request(app).post("/api/student/request-code").send({ email: "sara@example.com" });
    const right = codeFromLastEmail();
    const wrongCode = right === "000000" ? "111111" : "000000";
    for (let i = 0; i < 5; i++) {
      expect((await request(app).post("/api/student/verify").send({ email: "sara@example.com", code: wrongCode })).status).toBe(400);
    }
    expect((await request(app).post("/api/student/verify").send({ email: "sara@example.com", code: right })).status).toBe(400);
  });
});
