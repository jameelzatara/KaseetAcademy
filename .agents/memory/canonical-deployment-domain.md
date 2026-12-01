---
name: Canonical deployment domain
description: How Kaseet handles the unavoidable Replit default deployment URL alongside kaseet.com.
---

Replit's default `*.replit.app` deployment domain cannot be disconnected from the Domains screen. Treat `kaseet.com` as canonical and permanently redirect ordinary legacy-host traffic there; retain the Stripe webhook path so third-party event delivery is not accidentally interrupted.

**Why:** The default Replit domain is platform-managed even after the custom domain is verified. Redirecting prevents duplicate public branding and preserves old shared links without disrupting payment processing.

**How to apply:** If the generated Replit hostname changes, update the legacy-host allowlist and re-test an HTTPS redirect plus the production webhook route after publishing.