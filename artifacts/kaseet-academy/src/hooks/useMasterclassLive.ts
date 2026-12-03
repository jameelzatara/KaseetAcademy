/**
 * Live data for a masterclass page, everything the team edits in the admin panel:
 * price, hours and sessions (/api/courses/:slug) and the next bookable cohort per
 * mode (/api/cohorts/seats). Pages pass their own fallbacks so they still render
 * while loading or if a field hasn't been filled in the panel yet.
 */
import { useEffect, useState } from 'react';
import type { ModalCohort } from '@/components/PaymentModal';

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

function toCohort(c: SeatRow): MasterclassCohort {
  return {
    id: c.cohortId, startISO: c.start, startAr: arabicStartDate(c.start),
    days: c.days, timeAr: c.timeAr ?? '', trainer: c.trainer,
    remaining: c.remaining, capacity: c.capacity, enrolled: c.enrolled ?? Math.max(0, c.capacity - c.remaining),
    full: c.remaining <= 0 || !c.isOpen,
    running: c.status === 'running',
    endAr: c.end ? arabicStartDate(c.end) : undefined,
  };
}

/** Upcoming (not yet started) cohorts for a mode, soonest first. */
function upcomingFor(rows: SeatRow[], slug: string, mode: 'onsite' | 'live', status = 'open'): MasterclassCohort[] {
  return rows
    .filter((r) => r.courseSlug === slug && r.mode === mode && r.status === status)
    .sort((a, b) => a.start.localeCompare(b.start))
    .map(toCohort);
}

const EMPTY: MasterclassLive = {
  loading: true, onsitePriceJOD: null, livePriceUSD: null,
  hours: { onsite: null, live: null }, sessions: { onsite: null, live: null },
  next: { onsite: null, live: null },
  upcoming: { onsite: [], live: [] },
  running: { onsite: [], live: [] },
};

export function useMasterclassLive(slug: string): MasterclassLive {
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
          const onsite = upcomingFor(rows, slug, 'onsite'), live = upcomingFor(rows, slug, 'live');
          return {
            upcoming: { onsite, live },
            running: { onsite: upcomingFor(rows, slug, 'onsite', 'running'), live: upcomingFor(rows, slug, 'live', 'running') },
            // Booking goes to the soonest cohort that still has seats.
            next: { onsite: onsite.find((c) => !c.full) ?? null, live: live.find((c) => !c.full) ?? null },
          };
        })(),
      });
    }).catch(() => { if (!ctrl.signal.aborted) setState((s) => ({ ...s, loading: false })); });
    return () => ctrl.abort();
  }, [slug]);
  return state;
}
