import { describe, expect, it } from "vitest";
import { parseTime, toMMSS, validateSegments } from "../../kaseet-academy/src/pages/admin/sections/SegmentEditor";
import { projectInput } from "../src/lib/projectInput";

describe("engineer segment editor and server agreement", () => {
  const base = { title: "Test", studentName: "Test", audioUrl: "/api/graduation-projects/media/test" };
  it("captures playback at whole-second precision without rounding forward", () => {
    expect(toMMSS(12.8)).toBe("0:12");
    expect(parseTime(toMMSS(125.9))).toBe(125);
  });
  it.each(["1:60", "-1", "", "NaN", "9".repeat(400)])("rejects invalid manual time %s", time => {
    expect(parseTime(time)).toBeNull();
  });
  it("does not mutate rows while validating or formatting a preview", () => {
    const rows = Object.freeze([Object.freeze({ label: "First", time: "0:00" }), Object.freeze({ label: "Second", time: "0:12" })]);
    expect(validateSegments([...rows], 30)).toEqual([
      { label: "First", startSeconds: 0 }, { label: "Second", startSeconds: 12 },
    ]);
    expect(rows[1].time).toBe("0:12");
  });
  it.each([
    ["First", 0, "Second", 12, 30, true],
    ["First", 1, "Second", 12, 30, false],
    ["First", 0, "Second", 0, 30, false],
    ["First", 0, "First ", 12, 30, false],
    ["First", 0, "Second", 30, 30, false],
    ["First", 0, "Second", 31, 30, false],
    ["First", 0, "Second", 12, null, false],
    ["First", 0, "Second", 12, Infinity, false],
  ] as const)("agrees with the API on %j/%j/%j/%j duration %j", (first, a, second, b, durationSeconds, valid) => {
    const segments = [{ label: first, startSeconds: a }, { label: second, startSeconds: b }];
    const rows = segments.map(s => ({ label: s.label, time: toMMSS(s.startSeconds) }));
    expect(typeof validateSegments(rows, durationSeconds) !== "string").toBe(valid);
    expect(projectInput.safeParse({ ...base, durationSeconds, segments }).success).toBe(valid);
  });
  it("rejects descending timestamps without silently sorting them", () => {
    const rows = [{ label: "First", time: "0:00" }, { label: "Second", time: "0:20" }, { label: "Third", time: "0:10" }];
    expect(typeof validateSegments(rows, 30)).toBe("string");
    expect(rows.map(r => r.time)).toEqual(["0:00", "0:20", "0:10"]);
  });
});
