/**
 * Masterclass booking goes through the same one-screen /checkout page as the
 * courses (name + WhatsApp → Stripe), with cohort, mode and plan pre-selected.
 */

/** Masterclass landing pages, for "back" links and Stripe's cancel URL. */
export const MASTERCLASS_PAGES: Record<string, string> = {
  'masar-soti': '/masterclass-voice',
  'masar-elami': '/masterclass-elam',
  'masar-khataba': '/masterclass-khataba',
};

/** Voice masterclass USD plan — mirrors voiceMasterclassPlan() in the API (pricing.ts). */
export function voiceMasterclassAmounts(listUSD: number) {
  const deposit = Math.round(listUSD / 3);
  return { deposit, remaining: listUSD - deposit, full: Math.max(0, listUSD - 50), saving: 50 };
}

export function masterclassCheckoutUrl(
  courseSlug: string, mode: 'onsite' | 'live', cohortId: number, plan: 'deposit' | 'full' = 'deposit',
): string {
  return `/checkout?${new URLSearchParams({ course: courseSlug, cohort: String(cohortId), mode, plan })}`;
}
