---
name: Analytics ownership
description: Prefer platform-managed publishing analytics; avoid reintroducing manual Umami injection.
---

Do not restore a manually injected Umami Cloud tracker or configure it through an application website-ID secret.

**Why:** During the engineer dashboard check, the observed HTTP 400 came from the external Umami gateway, not the voice-management API. Replit's publishing analytics supplies its own tracker when enabled; a second manually configured tracker can conflict with it.

**How to apply:** Keep custom-event calls optional and non-blocking. Manage analytics activation through Publishing settings, and verify live requests after the user publishes before asserting production errors are gone. Removing the manual tracker does not itself enable platform analytics.
