import { describe, it, expect } from "vitest";
import { normPhone } from "../phone.js";

describe("normPhone", () => {
  it("drops the trunk 0 after a country code", () => {
    expect(normPhone("9620791120227")).toBe("962791120227");
    expect(normPhone("+966 0501234567")).toBe("966501234567");
  });
  it("turns a local Jordanian number into the international form", () => {
    expect(normPhone("0791234567")).toBe("962791234567");
    expect(normPhone("079-123-4567")).toBe("962791234567");
  });
  it("handles 00 prefixes", () => {
    expect(normPhone("00962791234567")).toBe("962791234567");
    expect(normPhone("9620012016734326")).toBe("12016734326");
  });
  it("leaves clean numbers alone", () => {
    expect(normPhone("962791234567")).toBe("962791234567");
    expect(normPhone("447700900123")).toBe("447700900123");
    expect(normPhone("")).toBe("");
  });
});
