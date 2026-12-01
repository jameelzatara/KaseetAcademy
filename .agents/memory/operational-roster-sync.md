---
name: Cohort schedule authority
description: Why admin-managed cohort data must survive API restarts without being overwritten by startup defaults.
---

The database is the source of truth for cohort schedules, capacity, enrolment, registration state, and visibility. Startup roster data is a first-run backfill only and must use insert-only conflict handling.

**Why:** Staff now manage cohorts directly from the admin dashboard. Reapplying static roster values on every API start would silently erase their schedule and seat changes or recreate cohorts they intentionally removed.

**How to apply:** Seed only missing rows. Never reactivate, rewrite, or retire existing cohort rows during startup. Publish schedule changes through the admin/database path, preserve historical orders, and keep deleted cohorts as inactive tombstones when needed to prevent reseeding.

Checkout eligibility must use the same live roster as the course listing, never a bundled roster fallback.

**Why:** Admin-created or reopened cohorts can be bookable on the course page but absent or closed in bundled data, causing checkout to reject valid registrations before reaching Stripe.

**How to apply:** Wait for live cohort data before deciding availability; show a retryable error on load failure and an explicit unavailable message for invalid cohorts, rather than silently redirecting visitors home.