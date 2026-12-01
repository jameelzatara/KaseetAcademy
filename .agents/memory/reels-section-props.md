---
name: ReelsSection props
description: How to customise the shared ReelsSection component per page
---

`ReelsSection` (in `src/components/ReelsSection.tsx`) now accepts optional props:

- `badge?: string` — short pill label above the heading
- `heading?: ReactNode` — main heading; can include JSX (e.g. a `<span>` for gold accent)
- `description?: string` — subtext below the heading

Defaults match the homepage wording ("أصوات صنعناها معاً").

**Why:** MasarSotiPage needed a different reels title to avoid duplicate text with the homepage.

**How to apply:** Pass the props from the page component. `heading` is evaluated in the calling page's scope, so page-local constants (e.g. `GLD`) are in scope.

## Display decision

Reels should remain embedded Instagram videos, not be replaced by static local cover images. When visitors approach the section, every reel is mounted so the adjacent cards show their real videos too. The embeds must not show fallback/loading copy or an internal vertical scrollbar.

**Why:** The creator explicitly prefers the real playable videos, noticed missing side videos, and flagged the embed's desktop scroll controls as an error.

**How to apply:** Keep the IntersectionObserver gate for initial page speed, then mount every embedded reel together. Use `scrolling="no"` and do not overlay a static placeholder over an embed.
