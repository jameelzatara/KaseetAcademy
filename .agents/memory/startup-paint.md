---
name: Public startup visibility
description: Preserve a visible loading shell even when deployment assets arrive late.
---
The public startup shell must not depend on the main stylesheet or JavaScript download. Keep public auth and payment initialization off the initial render path.

**Why:** A fresh mobile-emulated production visit reproduced several seconds of blankness while the initial stylesheet and module downloaded; data requests began only after mounting. This did not establish an iOS-specific auth timeout or a confirmed Autoscale cold start.

**How to apply:** Check render-blocking CSS whenever changing the loader or HTML prerendering. Do not equate Chromium's iPhone user agent with real iOS Safari, or local timings with production before/after results.

Static asset compression and cache headers must be configured on the service actually serving the website, not just the separate API.

**Why:** API middleware cannot affect JS/CSS responses from an independently served frontend. The user requested compressed assets and immutable caching without changing deployment type or billing settings.

**How to apply:** Preserve HTML revalidation and one-year caching only for hashed assets; never put API/session responses under that immutable cache policy.

Lazy-loaded pages may lose native scroll restoration because the browser restores before the route has sufficient document height.

**Why:** A mobile-emulated Masterclass reload at the pricing section returned to zero even after removing explicit mount-time scroll resets. Saving the position and restoring after the route had sufficient height passed the same reload check.

**How to apply:** Preserve reload/history positions without overriding ordinary navigation, anchors, or user scrolling. Keep Instagram embeds bounded and inactive offscreen. The user subsequently reported Chrome iOS showing “Can't open this page” after homepage audio playback or while scrolling, and identified this as WebKit out-of-memory rather than a reload; no device-level memory trace was collected here.

For reported spontaneous reloads, investigate the published site across pages, not only the voice Masterclass. Scroll restoration is a mitigation, not evidence that the underlying reload is fixed.

**Why:** The user explicitly corrected both the site-wide scope and the goal: identify and stop involuntary loading/reloads, rather than merely return visitors to their prior position.

**How to apply:** Distinguish top-level document navigation from iframe loading and React rendering. Report confirmed causes separately from hypotheses, and do not claim a phone-specific cause from desktop mobile emulation alone.

Homepage memory optimizations must not change course pages, payments, or admin, and must preserve original uploaded media.

**Why:** The user explicitly scoped the iPhone memory fix to the homepage while preserving those other areas and the existing RTL design.

**How to apply:** Use homepage-only compressed previews and responsive derivatives rather than replacing originals; scope shared component behavior to the homepage.
