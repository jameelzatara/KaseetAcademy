import type { Voice } from "@workspace/api-client-react";

export const PHONE = "962790234483";
export const PER_PAGE = 10;
export const NEW_MS = 30 * 864e5;
export const LOGO = "/voices-assets/logo.png";
export const HERO = "/voices-assets/hero-cutout.png";
export const SHARE_BASE = "https://kaseet.com/student-work";
export const CATEGORIES = ["وثائقي", "إخباري", "إعلاني", "بودكاست", "كتب صوتية", "أطفال", "تعليمي", "تقرير", "رد آلي", "دوبلاج"];
export const AGES = ["18–25", "20–30", "25–35", "30–40", "40–50", "50+"];
export const DIALECTS = ["فصحى", "أردنية", "خليجية", "مصرية", "شامية"];
export const UNCATEGORIZED = "غير مصنّف";

/** English labels for the fixed values the staff pick in the editor (stored in Arabic). */
const VALUE_EN: Record<string, string> = {
  "وثائقي": "Documentary", "إخباري": "News", "إعلاني": "Advertising", "بودكاست": "Podcasting",
  "كتب صوتية": "Audiobooks", "أطفال": "Children", "تعليمي": "Educational", "تقرير": "Reports",
  "رد آلي": "IVR / phone systems", "دوبلاج": "Dubbing",
  "فصحى": "Standard Arabic", "أردنية": "Jordanian", "خليجية": "Gulf", "مصرية": "Egyptian", "شامية": "Levantine",
  "أنثى": "Female", "ذكر": "Male",
  [UNCATEGORIZED]: "Uncategorised",
};
/** Show a stored (Arabic) category / dialect / gender value in the visitor's language. Free text passes through. */
export const tv = (v: string | null | undefined, en: boolean) => {
  const s = (v ?? "").trim();
  return en ? VALUE_EN[s] ?? s : s;
};

export const wa = (text: string) => "https://wa.me/" + PHONE + "?text=" + encodeURIComponent(text);
export const rec = (n: number, en = false) =>
  en
    ? (n === 0 ? "No recordings" : n === 1 ? "1 recording" : n + " recordings")
    : n === 0 ? "لا تسجيلات" : n === 1 ? "تسجيل واحد" : n === 2 ? "تسجيلان" : n <= 10 ? n + " تسجيلات" : n + " تسجيلاً";
export const fmt = (s: number | null | undefined) => {
  if (s == null || !isFinite(s) || s < 0) return "--:--";
  const r = Math.floor(s);
  return Math.floor(r / 60) + ":" + String(r % 60).padStart(2, "0");
};
export const isNew = (v: Voice, now = Date.now()) => now - Date.parse(v.added) < NEW_MS;
export const sortVoices = (list: Voice[]) => {
  const now = Date.now();
  return [...list].sort(
    (a, b) =>
      Number(b.featured) - Number(a.featured) ||
      Number(isNew(b, now)) - Number(isNew(a, now)) ||
      Date.parse(b.added) - Date.parse(a.added),
  );
};
export const catOf = (c: string | null | undefined) => (c && c.trim() ? c : UNCATEGORIZED);

/** Turn a persisted objectPath into a browser-loadable URL. */
export const mediaUrl = (p: string | null | undefined) => {
  if (!p) return "";
  if (/^(https?:|blob:|data:)/.test(p)) return p;
  if (p.startsWith("/objects/")) return "/api/storage" + p;
  return p;
};

export const sortedSamples = (v: Voice) => [...v.samples].sort((a, b) => a.sortOrder - b.sortOrder);

export function errMsg(e: unknown, fallback = "حدث خطأ غير متوقع."): string {
  const d = (e as { data?: unknown } | null)?.data;
  if (d && typeof d === "object" && "error" in d && typeof (d as { error: unknown }).error === "string")
    return (d as { error: string }).error;
  return fallback;
}

export async function jsonFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, {
    credentials: "include",
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  let body: unknown = null;
  try { body = await r.json(); } catch { /* empty */ }
  if (!r.ok) {
    const msg = body && typeof body === "object" && "error" in body ? String((body as { error: unknown }).error) : "";
    const err = new Error(msg || "HTTP " + r.status) as Error & { status: number };
    err.status = r.status;
    throw err;
  }
  return body as T;
}
