/**
 * sessionCustomerMeta — the short checkout form only asks for name + phone.
 * Stripe's hosted page collects the email; the order must still get it.
 */
import { describe, it, expect, vi } from "vitest";

vi.mock("@workspace/db", () => ({
  db: { select: vi.fn(), insert: vi.fn(), update: vi.fn() },
  pool: { query: vi.fn() },
  ordersTable: {},
  holdsTable: {},
}));
vi.mock("../../lib/stripeClient.js", () => ({
  getUncachableStripeClient: vi.fn(), getStripeSync: vi.fn(), getStripeCredentials: vi.fn(),
}));
vi.mock("../../lib/orderUtils.js", () => ({
  createHold: vi.fn(), setHoldSession: vi.fn(), releaseHoldBySession: vi.fn(),
  generateOrderId: vi.fn(), orderExistsForSession: vi.fn(), getCohortSeats: vi.fn(),
  createOrderWithSeat: vi.fn(),
}));
vi.mock("../../lib/email.js", () => ({ sendOrderConfirmation: vi.fn() }));
vi.mock("../../lib/whatsapp.js", () => ({ notifyOrderCompleted: vi.fn() }));

import { sessionCustomerMeta } from "../checkout.js";

type Details = { email: string | null; phone: string | null; name: string | null };
const session = (metadata: Record<string, string>, details: Partial<Details> | null) => ({
  metadata,
  customer_details: details
    ? ({ email: null, phone: null, name: null, address: null, tax_exempt: "none", tax_ids: [], ...details } as never)
    : null,
});

describe("sessionCustomerMeta", () => {
  it("takes the email Stripe collected when the form had none", () => {
    const meta = sessionCustomerMeta(session(
      { firstName: "محمد", phone: "962791234567", email: "" },
      { email: "buyer@example.com" },
    ));
    expect(meta.email).toBe("buyer@example.com");
    expect(meta.firstName).toBe("محمد");
    expect(meta.phone).toBe("962791234567");
  });

  it("never overwrites what the buyer typed on our form", () => {
    const meta = sessionCustomerMeta(session(
      { firstName: "Sara", lastName: "Ali", phone: "971501234567", email: "form@example.com" },
      { email: "stripe@example.com", phone: "+1 555 000 0000", name: "Someone Else" },
    ));
    expect(meta).toMatchObject({ firstName: "Sara", lastName: "Ali", phone: "971501234567", email: "form@example.com" });
  });

  it("fills missing name and phone from Stripe (digits only)", () => {
    const meta = sessionCustomerMeta(session({}, { name: "Lina Abu Saleh", phone: "+962 79 123 4567" }));
    expect(meta).toMatchObject({ firstName: "Lina", lastName: "Abu Saleh", phone: "962791234567" });
  });

  it("copes with sessions that have no metadata or customer details", () => {
    expect(sessionCustomerMeta({ metadata: null, customer_details: null })).toEqual({});
  });
});
