/**
 * Live data for a masterclass page, everything the team edits in the admin panel:
 * price, hours and sessions (/api/courses/:slug) and the next bookable cohort per
 * mode (/api/cohorts/seats). Pages pass their own fallbacks so they still render
 * while loading or if a field hasn't been filled in the panel yet.
 */
import { useEffect, useState } from 'react';
import type { ModalCohort } from '@/components/PaymentModal';
import { useLang, type Lang } from '@/i18n/LanguageContext';

export interface MasterclassCohort extends ModalCohort {
  remaining: number;
  capacity: number;
  enrolled: number;
  /** No seats left (or closed by the team) — shown as "اكتملت" social proof, not bookable. */
  full: boolean;
  /** Already started — shown as "شغّالة الآن" with its end date, never bookable. */
  running?: boolean;
  endAr?: string;
}

export interface MasterclassLive {
  loading: boolean;
  onsitePriceJOD: number | null;
  livePriceUSD: number | null;
  hours: { onsite: number | null; live: number | null };
  sessions: { onsite: number | null; live: number | null };
  next: { onsite: MasterclassCohort | null; live: MasterclassCohort | null };
  /** Every upcoming cohort per mode (full ones included), soonest first. */
  upcoming: { onsite: MasterclassCohort[]; live: MasterclassCohort[] };
  /** Cohorts already in progress per mode. */
  running: { onsite: MasterclassCohort[]; live: MasterclassCohort[] };
}

interface SeatRow {
  cohortId: number; courseSlug: string; mode: 'onsite' | 'live'; status: string;
  trainer: string; start: string; end: string | null; days: string; timeAr: string | null;
  capacity: number; enrolled: number; remaining: number; isOpen: boolean;
}

/** "الثلاثاء، 12 كانون الثاني" from 2027-01-12 (Amman calendar). */
export function arabicStartDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('ar-JO-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' });
}

/** Start date in the site language: "Tuesday, 12 January" in English. */
export function cohortDate(iso: string, lang: Lang): string {
  if (lang === 'ar') return arabicStartDate(iso);
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

/* Admin-panel cohort text is Arabic; these give an English reading of it. */
const DAY_EN: [RegExp, string][] = [
  [/(ال)?[أا]حد/g, 'Sunday'], [/(ال)?[اإ]ثنين/g, 'Monday'], [/(ال)?ثلاثاء/g, 'Tuesday'],
  [/(ال)?[أا]ربعاء/g, 'Wednesday'], [/(ال)?خميس/g, 'Thursday'], [/(ال)?جمعة/g, 'Friday'], [/(ال)?سبت/g, 'Saturday'],
];

/** "الأحد والثلاثاء والخميس" → "Sunday, Tuesday & Thursday". */
export function cohortDaysEn(s: string): string {
  if (!s) return s;
  let out = s;
  for (const [re, en] of DAY_EN) out = out.replace(re, en);
  const days = out.split(/\s*(?:،|,|-|\s+و|\s+)\s*/).map((x) => x.replace(/^و/, '').trim()).filter(Boolean);
  if (!days.length || days.some((d) => /[؀-ۿ]/.test(d))) return out.replace(/\s+و/g, ' &');
  return days.length === 1 ? days[0] : `${days.slice(0, -1).join(', ')} & ${days[days.length - 1]}`;
}

/** "5:00 عصراً – 7:00 مساءً" → "5:00 PM – 7:00 PM". */
export function cohortTimeEn(s: string): string {
  if (!s) return s;
  return s
    .replace(/\s*(صباح[اًا]{0,2})/g, ' AM')
    .replace(/\s*(ظهر[اًا]{0,2}|عصر[اًا]{0,2}|مساء[ًا]{0,2})/g, ' PM')
    .replace(/\s+/g, ' ')
    .trim();
}

const TRAINER_EN: Record<string, string> = {
  'رنا العزام': 'Rana Al-Azzam',
  'أ. رنا محمد العزام': 'Rana Al-Azzam',
  'عمر الدرابكة': 'Omar Al-Darabkeh',
  'يسار عبده': 'Yasar Abdo',
  'رامي أبو جبارة': 'Rami Abu Jbara',
};

/** Known trainer names in English; unknown names pass through unchanged. */
export function trainerNameEn(s: string): string {
  return TRAINER_EN[s?.trim()] ?? s;
}

function toCohort(c: SeatRow, lang: Lang): MasterclassCohort {
  const en = lang === 'en';
  return {
    id: c.cohortId, startISO: c.start, startAr: cohortDate(c.start, lang),
    days: en ? cohortDaysEn(c.days) : c.days,
    timeAr: en ? cohortTimeEn(c.timeAr ?? '') : c.timeAr ?? '',
    trainer: en ? trainerNameEn(c.trainer) : c.trainer,
    remaining: c.remaining, capacity: c.capacity, enrolled: c.enrolled ?? Math.max(0, c.capacity - c.remaining),
    full: c.remaining <= 0 || !c.isOpen,
    running: c.status === 'running',
    endAr: c.end ? cohortDate(c.end, lang) : undefined,
  };
}

/** Upcoming (not yet started) cohorts for a mode, soonest first. */
function upcomingFor(rows: SeatRow[], slug: string, mode: 'onsite' | 'live', lang: Lang, status = 'open'): MasterclassCohort[] {
  return rows
    .filter((r) => r.courseSlug === slug && r.mode === mode && r.status === status)
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((r) => toCohort(r, lang));
}

const EMPTY: MasterclassLive = {
  loading: true, onsitePriceJOD: null, livePriceUSD: null,
  hours: { onsite: null, live: null }, sessions: { onsite: null, live: null },
  next: { onsite: null, live: null },
  upcoming: { onsite: [], live: [] },
  running: { onsite: [], live: [] },
};

export function useMasterclassLive(slug: string): MasterclassLive {
  const { lang } = useLang();
  const [state, setState] = useState<MasterclassLive>(EMPTY);
  useEffect(() => {
    const ctrl = new AbortController();
    Promise.all([
      fetch(`/api/courses/${encodeURIComponent(slug)}`, { signal: ctrl.signal }).then((r) => (r.ok ? r.json() : null)),
      fetch('/api/cohorts/seats', { cache: 'no-store', signal: ctrl.signal }).then((r) => (r.ok ? r.json() : null)),
    ]).then(([courseRes, seatsRes]) => {
      const c = courseRes?.course ?? courseRes ?? {};
      const rows: SeatRow[] = Array.isArray(seatsRes?.seats) ? seatsRes.seats : [];
      setState({
        loading: false,
        onsitePriceJOD: c.onsitePriceJOD ?? null,
        livePriceUSD: c.livePriceUSD ?? null,
        hours: { onsite: c.onsiteHours ?? null, live: c.liveHours ?? null },
        sessions: { onsite: c.onsiteSessions ?? null, live: c.liveSessions ?? null },
        ...(() => {
          const onsite = upcomingFor(rows, slug, 'onsite', lang), live = upcomingFor(rows, slug, 'live', lang);
          return {
            upcoming: { onsite, live },
            running: { onsite: upcomingFor(rows, slug, 'onsite', lang, 'running'), live: upcomingFor(rows, slug, 'live', lang, 'running') },
            // Booking goes to the soonest cohort that still has seats.
            next: { onsite: onsite.find((c) => !c.full) ?? null, live: live.find((c) => !c.full) ?? null },
          };
        })(),
      });
    }).catch(() => { if (!ctrl.signal.aborted) setState((s) => ({ ...s, loading: false })); });
    return () => ctrl.abort();
  }, [slug, lang]);
  return state;
}
