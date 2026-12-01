import { beforeEach, describe, expect, it, vi } from "vitest";
const query = vi.hoisted(() => vi.fn());
vi.mock("@workspace/db", () => ({ pool: { query } }));
import { requireStaff, requireProjectEditor, requireAdmin } from "../../middlewares/adminAuth.js";
import { mediaId, validMedia } from "../projectStorage.js";

beforeEach(() => query.mockReset());
async function check(guard: typeof requireAdmin, role: string, active = true) {
  query.mockResolvedValue({ rows: [{ role, is_active: active, name: "Test" }] });
  const req = { session: { consultantId: 1, isAdmin: true } } as any;
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn() } as any;
  const next = vi.fn();
  await guard(req, res, next);
  return { req, res, next };
}
describe("graduation project roles", () => {
  it("engineer may manage projects but not financial/staff endpoints or owner endpoints", async () => {
    expect((await check(requireProjectEditor, "sound_engineer")).next).toHaveBeenCalledOnce();
    expect((await check(requireStaff, "sound_engineer")).res.status).toHaveBeenCalledWith(403);
    expect((await check(requireAdmin, "sound_engineer")).res.status).toHaveBeenCalledWith(403);
  });
  it("consultants retain old access but cannot manage projects", async () => {
    expect((await check(requireStaff, "consultant")).next).toHaveBeenCalledOnce();
    expect((await check(requireProjectEditor, "consultant")).res.status).toHaveBeenCalledWith(403);
  });
  it("admin can manage projects; deactivated engineer loses access immediately", async () => {
    expect((await check(requireProjectEditor, "admin")).next).toHaveBeenCalledOnce();
    const result = await check(requireProjectEditor, "sound_engineer", false);
    expect(result.res.status).toHaveBeenCalledWith(401);
    expect(result.req.session.consultantId).toBeUndefined();
  });
});
describe("uploaded media validation", () => {
  it("allows bounded audio and raster images only", () => {
    expect(validMedia("audio/mpeg", 1000, true)).toBe(true);
    expect(validMedia("image/png", 1000, false)).toBe(true);
    expect(validMedia("image/svg+xml", 1000, false)).toBe(false);
    expect(validMedia("text/html", 1000, true)).toBe(false);
    expect(validMedia("audio/mpeg", 101 * 1024 * 1024, true)).toBe(false);
    expect(validMedia("audio/mpeg", 0, true)).toBe(false);
  });
  it("rejects external URLs and traversal before signing", () => {
    expect(mediaId("https://evil.example/file")).toBeNull();
    expect(mediaId("/api/graduation-projects/media/../../file")).toBeNull();
  });
});
