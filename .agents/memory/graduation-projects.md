---
name: Graduation projects publishing
description: User intent for the public portfolio and restricted sound engineer role.
---

The sound engineer must see and manage only graduation projects, not orders, financial data, consultants, or course administration. Owners manage the engineer's account through staff accounts.

**Why:** The user explicitly requested a dedicated engineer admin that opens only graduation projects.

**How to apply:** Enforce this restriction server-side as well as in navigation. Re-check account activity and role on every protected request; do not treat every staff account as a consultant.

The voice bank belongs inside the existing Kaseet platform, never a separate app or subdomain. Engineer uploads should appear immediately without republishing the site.

**Why:** The user asked that engineer uploads appear immediately on the public page and provided four portrait assets plus a capsule-shaped voice-wave hero reference.

The latest supplied REPLIT_PROMPT.md supersedes the earlier immutable-HTML requirement: React rebuilding is permitted with visual fidelity to the public and admin references. The requested routes are /voices and /voices/admin; redirect the old portfolio route.

**Why:** The user requested implementing the entire updated archive, including persistent data and actual recordings.

**How to apply:** Preserve the supplied RTL Tajawal/Poppins design and sales WhatsApp number 962790234483. Remove fictional demo data, not real uploaded recordings merely because their owners share demo names. Unknown demographics/classifications remain unknown until the engineer supplies them.

**How to apply:** Use persistent object storage for uploaded media and the database for project metadata; keep public lists fresh on navigation, focus, and polling.

The portfolio targets clients hiring graduates, not just students listening. Graduation projects are a professional beginning, recorded and produced by Kaseet, not raw recordings or the end of training.

**Why:** The user explicitly corrected the marketing purpose and said scripts should come from Kaseet because of copyright concerns, not be described as student-selected.

**How to apply:** Keep a client-facing WhatsApp hiring CTA alongside listening. Avoid claims that students chose the scripts or that recordings are unprocessed. Hero portraits face right toward the Arabic copy, with clearly visible capsule outlines and no empty outlined capsule.

Voice cards are client-selection tools: student name and portrait lead, style badges seek to engineer-authored segment starts, and per-card request/share actions identify that exact student.

**Why:** The user explicitly requested segmented RTL playback and multi-style filtering so clients can audition the relevant performance without listening to the entire file.

**How to apply:** Never infer a student's portrait from decorative hero images or invent timestamps from their category tags. Use the actual media duration; the engineer supplies segment labels/start times and portraits. A style filter matches all students with that style, but only one audio recording may play at a time.

Portfolio analytics measures WhatsApp click intent, not a received enquiry or a completed sale. Use project IDs and performance-style labels, never graduate names or contact details.

**Why:** The user explicitly required this distinction to avoid overstating client demand and collecting personal data.

**How to apply:** Keep click counts separate from any future confirmed-enquiry or sales reporting; only count playback and sharing after the corresponding operation succeeds.

The homepage graduation section must faithfully match the supplied reference; do not redesign it. After the hero, the order is reels, courses, masterclasses, graduation projects, testimonials, consultation, FAQ.

**Why:** The original reference established the layout, gold accents, and Tajawal/Poppins typography. The user later explicitly requested matching the platform's shared square-grid background and coordinated box colors instead of the separate navy slab. This supersedes the original no-background-lines instruction; preserve layout and playback.

**How to apply:** Four expanding cards on desktop. Below 760px, show first-name tabs and exactly one full-width 470px card; changing the graduate stops playback and must not autoplay the next one. Homepage selection, descriptions, courses, and recordings belong in the voice-bank engineer editor. Audio loads only on play, waves use actual analyser data, playback advances and stops when leaving the section, and only one recording plays at a time. Do not invent five recordings, titles, or segment boundaries from a single combined recording.

Mobile voice-bank refinements apply below 720px, only to the public bank and its bottom-sheet profile; leave desktop, admin, and other pages unchanged.

**Why:** The user supplied separate mobile references and explicitly limited the visual-change scope, except for the homepage section reordering on both desktop and mobile.

**How to apply:** Image-first hero, full graduate names, rows containing only play/name-details/shortlist, profile-only share/request actions, internally scrolling filter rows, safe-area-aware bottom bar. Keep mobile text at least 14px and controls at least 44px; verify 360/375/390px widths before presenting mobile revisions.
