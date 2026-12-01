import { describe, expect, it } from "vitest";
import { projectInput } from "../projectInput.js";

const base = { title: "Voice", studentName: "Student", audioUrl: "/api/graduation-projects/media/test", published: true };
const timed = { ...base, durationSeconds: 105, segments: [
  { label: "إخباري", startSeconds: 0 }, { label: "دوبلاج", startSeconds: 35 }, { label: "إعلاني", startSeconds: 70 },
] };
describe("voice sample segment validation", () => {
  it("keeps unannotated legacy records usable", () => {
    expect(projectInput.parse(base)).toMatchObject({ durationSeconds: null, segments: [], accent: "gold" });
  });
  it("persists exact timestamps without sorting or fabricating", () => {
    expect(projectInput.parse(timed).segments).toEqual(timed.segments);
  });
  it.each([
    { durationSeconds: null },
    { durationSeconds: 0 },
    { durationSeconds: 70 },
    { durationSeconds: 86401 },
    { accent: "invalid" },
    { segments: [{ label: "", startSeconds: 0 }] },
    { segments: [{ label: "First", startSeconds: 1 }] },
    { segments: [{ label: "First", startSeconds: -1 }] },
    { segments: [{ label: "First", startSeconds: 0 }, { label: "Second", startSeconds: 0 }] },
    { segments: [{ label: "First", startSeconds: 0 }, { label: "First ", startSeconds: 10 }] },
    { segments: [{ label: "First", startSeconds: 0 }, { label: "Second", startSeconds: 40 }, { label: "Third", startSeconds: 20 }] },
  ])("rejects invalid annotation %j", invalid => {
    expect(projectInput.safeParse({ ...timed, ...invalid }).success).toBe(false);
  });
  it("allows deleting all segments and clearing the duration together", () => {
    expect(projectInput.safeParse({ ...timed, segments: [], durationSeconds: null }).success).toBe(true);
  });
});
