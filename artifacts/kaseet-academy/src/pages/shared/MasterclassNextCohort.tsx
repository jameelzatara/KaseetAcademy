/**
 * Upcoming cohorts for one masterclass mode, from the admin panel's cohorts:
 * date, schedule, trainer, and how many people have already registered
 * ("مسجّل 7 من 10" with a fill bar). Full cohorts stay visible as "اكتملت".
 */
import type React from 'react';
import { CalendarDays, Clock, User, CheckCircle2, ArrowLeft, ArrowRight, Radio } from 'lucide-react';
import { OFF, F, FP } from './coursePageHelpers';
import type { MasterclassCohort } from '@/hooks/useMasterclassLive';
import { useLang } from '@/i18n/LanguageContext';
import { useTheme } from '@/theme/ThemeContext';

const MUT = 'var(--k-mut)';
const LT = 'var(--k-lt)';

function seatsLeft(n: number, isEn: boolean): string {
  if (isEn) return n === 1 ? '1 seat left' : `${n} seats left`;
  if (n === 1) return 'بقي مقعد واحد';
  if (n === 2) return 'بقي مقعدان';
  return n <= 10 ? `بقي ${n} مقاعد` : `بقي ${n} مقعداً`;
}

/** Accent colour used as text: gold/cyan/red/green are too pale on the light page, so darken them there only. */
function useAccentText() {
  const { isLight } = useTheme();
  return (c: string) => {
    if (!isLight) return c;
    if (c.toUpperCase() === '#FFC107') return 'var(--k-gold-text)';
    if (c === 'var(--k-honey)') return 'var(--k-honey-t)';
    return `color-mix(in srgb, ${c} 45%, #18202F)`;
  };
}

/** Callers pass gold for the in-person mode; outside the button that becomes honey. */
function paletteAccent(c: string): string {
  return c.toUpperCase() === '#FFC107' ? 'var(--k-honey)' : c;
}

function CohortCard({ c, color: ctaColor, isNext, onBook }: { c: MasterclassCohort; color: string; isNext: boolean; onBook?: (c: MasterclassCohort) => void }) {
  const { tr, isEn } = useLang();
  // Gold is kept for the enrol button only; the card's accents use honey (the masterclass colour).
  const color = paletteAccent(ctaColor);
  const txt = useAccentText();
  const bookable = !c.full && !c.running;
  const pct = c.capacity > 0 ? Math.min(100, Math.round((c.enrolled / c.capacity) * 100)) : 0;
  const line = (icon: React.ReactNode, text: React.ReactNode) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      {icon}
      <span style={{ fontFamily: F, fontSize: 13, color: LT }}>{text}</span>
    </div>
  );
  const ic = { size: 13, color: c.full ? '#8A97AE' : color, strokeWidth: 2, style: { flexShrink: 0 } } as const;
  const Arrow = isEn ? ArrowRight : ArrowLeft;
  return (
    <div style={{
      borderRadius: 14, padding: '12px 14px', display: 'grid', gap: 7,
      background: c.full ? 'rgb(var(--k-w) / .025)' : 'var(--k-card)',
      border: `1px solid ${isNext ? `color-mix(in srgb, ${color} 60%, transparent)` : 'var(--k-card-line)'}`,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        {c.running
          ? line(<CalendarDays {...ic} />, <><span style={{ color: MUT, marginInlineEnd: 4 }}>{tr('تنتهي', 'Ends')}</span><strong style={{ color: OFF }}>{c.endAr ?? c.startAr}</strong></>)
          : line(<CalendarDays {...ic} />, <><span style={{ color: MUT, marginInlineEnd: 4 }}>{tr('يبدأ', 'Starts')}</span><strong style={{ color: c.full ? LT : OFF }}>{c.startAr}</strong></>)}
        {c.running ? (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: F, fontSize: 11.5, fontWeight: 800, color: txt('#f87171'), background: 'rgba(248,113,113,.10)', border: '1px solid rgba(248,113,113,.3)', borderRadius: 999, padding: '2px 9px', whiteSpace: 'nowrap' }}>
            <Radio size={12} /> {tr('شغّالة الآن', 'Running now')}
          </span>
        ) : c.full ? (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: F, fontSize: 11.5, fontWeight: 800, color: txt('#4ade80'), background: 'rgba(74,222,128,.10)', border: '1px solid rgba(74,222,128,.3)', borderRadius: 999, padding: '2px 9px', whiteSpace: 'nowrap' }}>
            <CheckCircle2 size={12} /> {tr('اكتملت', 'Fully booked')}
          </span>
        ) : isNext ? (
          <span style={{ fontFamily: F, fontSize: 11.5, fontWeight: 800, color: txt(color), background: `color-mix(in srgb, ${color} 12%, transparent)`, border: `1px solid color-mix(in srgb, ${color} 38%, transparent)`, borderRadius: 999, padding: '2px 9px', whiteSpace: 'nowrap' }}>
            {tr('الحجز مفتوح', 'Booking open')}
          </span>
        ) : null}
      </div>
      {line(<Clock {...ic} />, `${c.days}${c.timeAr ? ` · ${c.timeAr}` : ''}`)}
      {c.trainer && line(<User {...ic} />, c.trainer)}
      {/* Enrolment: real numbers from the seats table */}
      <div style={{ display: 'grid', gap: 5, marginTop: 2 }}>
        <div style={{ height: 6, borderRadius: 999, background: 'rgb(var(--k-w) / .08)', overflow: 'hidden' }}>
          <div style={{ width: `${pct}%`, height: '100%', borderRadius: 999, background: c.full ? '#4ade80' : c.running ? '#f87171' : color }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: F, fontSize: 12.5 }}>
          <span style={{ color: LT }}>
            {tr(
              <>مسجّل <b style={{ fontFamily: FP, color: OFF }}>{c.enrolled}</b> من {c.capacity}</>,
              <><b style={{ fontFamily: FP, color: OFF }}>{c.enrolled}</b> of {c.capacity} enrolled</>,
            )}
          </span>
          {bookable && <span style={{ color: txt(c.remaining <= 3 ? '#f87171' : color), fontWeight: 700 }}>{seatsLeft(c.remaining, isEn)}</span>}
        </div>
      </div>
      {bookable && onBook && (
        <button type="button" onClick={() => onBook(c)}
          style={{ marginTop: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', boxSizing: 'border-box', background: ctaColor, color: '#0f172a', fontFamily: F, fontWeight: 800, fontSize: 14.5, padding: '11px 16px', borderRadius: 11, border: 'none', cursor: 'pointer' }}>
          {tr('سجّل الآن في هذه الدفعة', 'Enrol in this cohort')} <Arrow size={14} />
        </button>
      )}
    </div>
  );
}

export default function MasterclassNextCohort({ list, running = [], color, onBook }: {
  list: MasterclassCohort[];
  /** Cohorts already in progress (shown last, not bookable). */
  running?: MasterclassCohort[];
  color: string;
  /** Opens checkout with this cohort, mode and price pre-selected. */
  onBook?: (c: MasterclassCohort) => void;
}) {
  const { tr } = useLang();
  if (!list.length && !running.length) {
    return (
      <div style={{ display: 'grid', gap: 9 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <CalendarDays size={14} color={paletteAccent(color)} strokeWidth={2} style={{ flexShrink: 0 }} />
          <span style={{ fontFamily: F, fontSize: 13, color: LT }}>
            {tr(<>الموعد القادم <strong style={{ color: OFF }}>يُعلن قريباً</strong></>, <>Next start date <strong style={{ color: OFF }}>announced soon</strong></>)}
          </span>
        </div>
        <span style={{ fontFamily: F, fontSize: 13, color: MUT }}>{tr('سجّل اهتمامك ونخبرك أوّلاً عند فتح الحجز', 'Register your interest and be the first to know when booking opens')}</span>
      </div>
    );
  }
  const nextId = list.find((c) => !c.full)?.id;
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {list.map((c) => <CohortCard key={c.id} c={c} color={color} isNext={c.id === nextId} onBook={onBook} />)}
      {!list.length && (
        <span style={{ fontFamily: F, fontSize: 13, color: LT }}>
          {tr(<>الدفعة القادمة <strong style={{ color: OFF }}>تُعلن قريباً</strong></>, <>Next cohort <strong style={{ color: OFF }}>announced soon</strong></>)}
        </span>
      )}
      {running.map((c) => <CohortCard key={c.id} c={c} color={color} isNext={false} />)}
    </div>
  );
}
