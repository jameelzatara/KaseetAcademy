/** Voice masterclass USD plan is now driven by the admin panel's live price. */
import { describe, it, expect, vi } from "vitest";

vi.mock("@workspace/db", () => ({ pool: { query: vi.fn() } }));

import { voiceMasterclassInstallments, voiceMasterclassPlan } from "../pricing.js";

describe("voice masterclass plan", () => {
  it("matches today's prices at $750: $250 now, or $700 in full", () => {
    expect(voiceMasterclassPlan(750, "deposit")).toEqual({ totalUSD: 750, chargeUSD: 250 });
    expect(voiceMasterclassPlan(750, "full")).toEqual({ totalUSD: 700, chargeUSD: 700 });
  });

  it("follows a new price set in the admin panel", () => {
    expect(voiceMasterclassPlan(900, "deposit")).toEqual({ totalUSD: 900, chargeUSD: 300 });
    expect(voiceMasterclassPlan(900, "full")).toEqual({ totalUSD: 850, chargeUSD: 850 });
  });

  it("splits instalments that always add up to the total", () => {
    const now = "2026-12-03T00:00:00.000Z";
    const i = voiceMasterclassInstallments(800, "deposit", now);
    expect(i.map((x) => x.amountUSD)).toEqual([267, 267, 266]);
    expect(i.reduce((s, x) => s + (x.amountUSD ?? 0), 0)).toBe(800);
    expect(i[0].paidAt).toBe(now);
    expect(i[1].paidAt).toBeNull();
    expect(voiceMasterclassInstallments(700, "full", now)).toEqual([
      { seq: 1, amountJOD: 0, amountUSD: 700, method: "stripe", paidAt: now },
    ]);
  });
});
