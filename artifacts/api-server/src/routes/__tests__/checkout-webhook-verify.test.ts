/**
 * verifyStripeWebhook — signature verification against several endpoint secrets.
 *
 * kaseet.com/api/stripe/webhook can be registered twice in Stripe (a manual
 * endpoint and the stripe-sync managed one), each signing with its own secret.
 * A delivery must be accepted if it matches STRIPE_WEBHOOK_SECRET *or* any
 * managed secret of the current account, and rejected otherwise.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import Stripe from "stripe";

const mockQuery = vi.hoisted(() => vi.fn());
vi.mock("@workspace/db", () => ({
  db: { select: vi.fn(), insert: vi.fn(), update: vi.fn() },
  pool: { query: mockQuery },
  ordersTable: {},
  holdsTable: {},
}));

const mockProcessEvent = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const mockGetAccountId = vi.hoisted(() => vi.fn().mockResolvedValue("acct_live"));
vi.mock("../../lib/stripeClient.js", () => ({
  getUncachableStripeClient: vi.fn(async () => new Stripe("sk_test_dummy")),
  getStripeSync: vi.fn(async () => ({
    getAccountId: mockGetAccountId,
    processEvent: mockProcessEvent,
  })),
  getStripeCredentials: vi.fn(),
}));

vi.mock("../../lib/orderUtils.js", () => ({
  createHold: vi.fn(), setHoldSession: vi.fn(), releaseHoldBySession: vi.fn(),
  generateOrderId: vi.fn(), orderExistsForSession: vi.fn(), getCohortSeats: vi.fn(),
  createOrderWithSeat: vi.fn(),
}));
vi.mock("../../lib/email.js", () => ({ sendOrderConfirmation: vi.fn() }));
vi.mock("../../lib/whatsapp.js", () => ({ notifyOrderCompleted: vi.fn() }));

import { verifyStripeWebhook } from "../checkout.js";

const CONFIGURED = "whsec_configured_secret";
const MANAGED = "whsec_managed_live_secret";

const payload = JSON.stringify({
  id: "evt_test_1",
  object: "event",
  type: "payment_intent.succeeded",
  livemode: true,
  data: { object: { id: "pi_1", object: "payment_intent" } },
});

function sign(secret: string): string {
  return Stripe.webhooks.generateTestHeaderString({ payload, secret });
}

describe("verifyStripeWebhook", () => {
  beforeEach(() => {
    process.env.STRIPE_WEBHOOK_SECRET = CONFIGURED;
    mockQuery.mockResolvedValue({ rows: [{ secret: MANAGED }] });
    mockProcessEvent.mockClear();
  });
  afterEach(() => {
    delete process.env.STRIPE_WEBHOOK_SECRET;
  });

  it("accepts a delivery signed with STRIPE_WEBHOOK_SECRET", async () => {
    const event = await verifyStripeWebhook(Buffer.from(payload), sign(CONFIGURED));
    expect(event.id).toBe("evt_test_1");
    expect(mockProcessEvent).toHaveBeenCalledOnce();
  });

  it("accepts a delivery signed with the managed endpoint secret", async () => {
    const event = await verifyStripeWebhook(Buffer.from(payload), sign(MANAGED));
    expect(event.type).toBe("payment_intent.succeeded");
    expect(mockProcessEvent).toHaveBeenCalledOnce();
  });

  it("only loads managed secrets for the current Stripe account", async () => {
    await verifyStripeWebhook(Buffer.from(payload), sign(MANAGED));
    expect(mockQuery).toHaveBeenCalledWith(expect.stringContaining("account_id = $1"), ["acct_live"]);
  });

  it("rejects a delivery signed with an unknown secret", async () => {
    await expect(
      verifyStripeWebhook(Buffer.from(payload), sign("whsec_someone_else")),
    ).rejects.toThrow();
    expect(mockProcessEvent).not.toHaveBeenCalled();
  });

  it("works with only managed secrets when STRIPE_WEBHOOK_SECRET is unset", async () => {
    delete process.env.STRIPE_WEBHOOK_SECRET;
    const event = await verifyStripeWebhook(Buffer.from(payload), sign(MANAGED));
    expect(event.id).toBe("evt_test_1");
  });

  it("throws when no secret is available at all", async () => {
    delete process.env.STRIPE_WEBHOOK_SECRET;
    mockQuery.mockResolvedValue({ rows: [] });
    await expect(
      verifyStripeWebhook(Buffer.from(payload), sign(MANAGED)),
    ).rejects.toThrow(/No Stripe webhook secret/);
  });
});
