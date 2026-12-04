/**
 * Digits only, international form: 00962… → 962…, local 07… → 9627…,
 * and the trunk 0 typed after a country code is dropped (9620796… → 962796…).
 * Kept in step with normPhone in the admin front end (pages/admin/api.ts).
 */
const TRUNK_ZERO_CODES = ["962", "966", "971", "970", "972", "961", "963", "964", "965", "968", "973", "974", "967", "20", "212", "213", "216", "218", "249"];

export function normPhone(phone: string | null | undefined): string {
  let d = (phone ?? "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (/^07\d{8}$/.test(d)) return "962" + d.slice(1);
  const cc = TRUNK_ZERO_CODES.find((c) => d.startsWith(c + "0"));
  if (!cc) return d;
  // A foreign number typed with its 00 prefix after our code (9620012016…) → 12016…
  if (d.startsWith(cc + "00")) return d.slice(cc.length + 2);
  return cc + d.slice(cc.length + 1);
}
