// ── Unified site statistics — single source of truth ─────
// Any number that appears on the site MUST be read from here.
// Update here only — never hardcode numbers elsewhere.

export const STATS = {
  students:       5000,  // طالب مسجل
  courses:         700,  // دورة تدريبية
  trainingHours:  8500,  // ساعة تدريب مباشر
  googleRating:    5.0,  // تقييم Google
  googleReviews:   151,  // عدد المراجعات (Google Maps, Dec 2026)
  googleMapsUrl: 'https://maps.app.goo.gl/WmBQBMA6f3nbb6gn7',
} as const;
