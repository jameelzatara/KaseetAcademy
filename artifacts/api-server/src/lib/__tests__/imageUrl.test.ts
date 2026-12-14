import { describe, it, expect } from "vitest";
import { isValidImageUrl } from "../imageUrl";

describe("isValidImageUrl", () => {
  it("accepts full links and paths on this site", () => {
    expect(isValidImageUrl("https://kaseet.com/course-covers/presenter.jpg")).toBe(true);
    expect(isValidImageUrl("http://example.com/a.jpg")).toBe(true);
    expect(isValidImageUrl("/course-covers/presenter.jpg")).toBe(true);
  });
  it("rejects other hosts without a scheme, scripts and junk", () => {
    expect(isValidImageUrl("//evil.com/a.jpg")).toBe(false);
    expect(isValidImageUrl("javascript:alert(1)")).toBe(false);
    expect(isValidImageUrl("course-covers/a.jpg")).toBe(false);
    expect(isValidImageUrl("/a b.jpg")).toBe(false);
    expect(isValidImageUrl("/" + "a".repeat(2000))).toBe(false);
  });
});
