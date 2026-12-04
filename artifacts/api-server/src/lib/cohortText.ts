/**
 * Cohort days/time are typed by hand in the admin panel, so the same thing arrives
 * spelled many ways ("احد ثلاثاء خميس", "اثنين -اربعاء", "6:00-8:00 مساءا").
 * These helpers give one spelling on save and on display. They never guess:
 * a time with no صباحاً/ظهراً/مساءً stays without one.
 */

const DAYS: [RegExp, string][] = [
  [/^(ال)?[اأ]حد$/, "الأحد"],
  [/^(ال)?[اأإ]ثنين$/, "الاثنين"],
  [/^(ال)?ثلاثاء$/, "الثلاثاء"],
  [/^(ال)?[اأ]ربعاء$/, "الأربعاء"],
  [/^(ال)?خميس$/, "الخميس"],
  [/^(ال)?جمعة$/, "الجمعة"],
  [/^(ال)?سبت$/, "السبت"],
];

/** "احد ثلاثاء خميس" → "الأحد والثلاثاء والخميس". Unknown text is returned trimmed, untouched. */
export function normDaysAr(input: string | null | undefined): string {
  const raw = (input ?? "").trim();
  if (!raw) return raw;
  const parts = raw.split(/\s*(?:،|,|-|–|\/|\s)\s*/).map((p) => p.replace(/^و(?=ال|[اأإ]?[ثحخجسر])/, "")).filter(Boolean);
  const days = parts.map((p) => DAYS.find(([re]) => re.test(p))?.[1]);
  if (!days.length || days.some((d) => !d)) return raw;
  return days.join(" و");
}

/** "6:00-8:00 مساءا" → "6:00 – 8:00 مساءً". */
export function normTimeAr(input: string | null | undefined): string | null {
  if (input == null) return null;
  let t = input.trim();
  if (!t) return null;
  t = t
    // Only a standalone word: "الظهر" / "المساء" are left alone.
    .replace(/(?<=^|\s)مساء[ًا]{0,2}(?=\s|$)/g, "مساءً")
    .replace(/(?<=^|\s)صباح[ًا]{0,2}(?=\s|$)/g, "صباحاً")
    .replace(/(?<=^|\s)ظهر[ًا]{0,2}(?=\s|$)/g, "ظهراً")
    .replace(/\s*[-–—]\s*/g, " – ")
    .replace(/\s{2,}/g, " ");
  return t;
}
