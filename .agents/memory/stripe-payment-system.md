---
name: Stripe Payment System
description: Full Stripe Elements embedded checkout for masterclass pages — architecture, endpoints, and env var requirements
---

## Architecture

Kaseet uses TWO Stripe flows in parallel:
- **Legacy**: `POST /checkout/session` → Stripe Checkout Session (redirect-based) — old courses
- **New (PaymentIntent)**: `POST /checkout/payment-intent` → Stripe Elements in-page modal — masterclass pages

## Masterclass Payment Flow (Task #117)

### Frontend
- `src/lib/stripeClient.ts` — fetches publishable key from `GET /api/checkout/config`, caches the Stripe promise
- `src/components/PaymentModal.tsx` — 3-step modal: form → Stripe Elements (PaymentElement) → success/polling
  - Step 1 (form): mode (onsite/live), plan (deposit/full), customer info
  - Step 2 (payment): `<Elements>` with night theme, gold accent, Tajawal font, Arabic locale
  - Step 3 (success/polling): polls `/api/checkout/pi-status` until order confirmed
  - Handles 3DS redirect return: detects `?payment_intent=xxx&redirect_status=succeeded` in URL
- All 3 masterclass pages import `PaymentModal` and open it via `setModalOpen(true)`

### API Endpoints (checkout.ts)
- `GET /checkout/config` → `{ publishableKey }` from `STRIPE_PUBLISHABLE_KEY` env var
- `POST /checkout/payment-intent` → creates PI with full metadata (customer, cohort, mode, plan, amounts); returns `{ clientSecret, paymentIntentId, orderId }`
- `GET /checkout/pi-status?pi_id=xxx` → checks DB first, then Stripe; calls `onPaymentIntentSucceeded()` if succeeded
- `payment_intent.succeeded` webhook event → `onPaymentIntentSucceeded(pi)` (same handler)

### onPaymentIntentSucceeded
Mirrors `onSessionCompleted` but reads PI metadata. Uses `pi.id` as `sessionId` for idempotency.
Calls `createOrderWithSeat`, then `notifyOrderCompleted` + `sendOrderConfirmation` (fire-and-forget).

### Cohort IDs (masterclass)
- 301: masar-soti onsite, 302: masar-soti live
- 303: masar-khataba onsite, 304: masar-khataba live
- 305: masar-elami onsite, 306: masar-elami live

### Pricing (pricing.ts)
- Voice Masterclass (masar-soti): both onsite and live use USD; $250 deposit plus two $250 payments ($750 total), or $700 full payment.
- masar-khataba: 500 JOD / $700 USD
- masar-elami: 700 JOD / $1000 USD
- Deposit for onsite: 50 JOD (DEPOSIT_JOD constant in currency.ts)

## Voice Masterclass pricing scope

Only the pricing card on /masterclass-voice and its checkout/accounting should change for this offer. Preserve other sections and every other course's pricing, especially basic voice-over. The user explicitly chose the same USD offer for both attendance modes.

**Why:** The user emphasized page-only scope and confirmed both online and in-person use $250 now/$500 remaining or $700 in full. Attendance mode therefore must not determine the currency for this Masterclass.

**How to apply:** Retain deposit/full metadata and USD balances without inventing JOD debt for onsite attendees. The first-session guarantee offers transfer to a future cohort or another course when contacted within 24 hours, not a refund.

## Stripe Key Source

Checkout reads the Stripe credentials from `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, and `STRIPE_WEBHOOK_SECRET` when those environment secrets are configured. The legacy Replit Stripe connection remains a compatibility fallback for older deployments.

**Why:** The active deployment is configured with explicit Live-mode Secrets, and a read-only Stripe balance request confirmed the secret is accepted. The environment keys must take priority so the browser and server use the same mode.

**How to apply:** Prefer `process.env` credentials, validate that the publishable and secret key modes match, and reject a mismatch rather than returning a broken Stripe configuration. Never print credential values in logs. Keep managed webhook setup restricted to production.

## Managed webhook lifecycle

Managed Stripe webhook setup must execute only when the API runs in production. Development may apply database migrations but must not invoke endpoint management.

**Why:** The Stripe sync library removes managed endpoints it sees as orphaned. A development restart can otherwise identify the production endpoint as stale, delete it, and register a development URL in its place.

**How to apply:** Keep `NODE_ENV=production` explicit in deployment configuration. Before a real purchase, confirm the published endpoint is registered in Stripe and points to the final published domain.

## Stripe Appearance (PaymentElement)
Night theme, primary color #FFC107 (gold), background #1A2535, Tajawal font, locale `ar`, border radius 12px.
