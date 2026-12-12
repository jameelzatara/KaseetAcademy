/**
 * Shared building-blocks for the four new course detail pages.
 * CourseVoiceoverPage / CourseBasicsPage keep their own inline copies;
 * the de-duplication of those is a separate tracked task.
 */
import { useState } from 'react';
import type { CSSProperties } from 'react';
import {
  ChevronDown, Calendar, MapPin, Wifi,
  GraduationCap, ArrowLeft, ArrowRight, MessageCircle,
} from 'lucide-react';
import wajeezLogo from '@assets/optimized/wajeez-logo-96.webp';
import { useLang } from '@/i18n/LanguageContext';

/* ── Design tokens ──────────────────────────────────────── */
export const NAVY  = '#1D2738';                       // text on gold buttons — same in both themes
export const DARK  = 'var(--kh-dark, #161f2e)';
export const CARD  = 'var(--kh-card, #2a3549)';
export const CARD2 = 'var(--kh-card2, #313d54)';
export const GOLD  = '#FFC107';
export const OFF   = 'rgb(var(--k-fg) / 0.96)';
export const MUTED = 'rgb(var(--k-fg) / 0.62)';
export const F     = 'var(--font-ar)';
export const FP    = "'Poppins', sans-serif";
export const LBG   = '#F5F4F0';
export const DH    = '#1e293b';
export const DM    = '#475569';

const GOLD_T   = 'var(--k-gold-text)';
const ONLINE   = 'var(--kh-online, #8FA8C8)';          // cyan accent (darker teal in light)
/* Kaseet palette: gold is for call-to-action buttons; accents use teal (default) and honey (in-person). */
const TEAL     = 'var(--k-teal)';
const TEAL_T   = 'var(--k-teal-t)';
const HONEY    = 'var(--k-honey)';
const HONEY_T  = 'var(--k-honey-t)';
const mix      = (c: string, p: number) => `color-mix(in srgb, ${c} ${p}%, transparent)`;
const SUNK     = (a: number) => `var(--kh-sunk, rgba(0,0,0,${a}))`;

/**
 * Light-theme overrides only. In dark mode none of these vars exist, so every
 * `var(--kh-…, fallback)` above resolves to the original dark colour.
 */
const HELPERS_LIGHT_CSS = `
  html[data-theme='light'] {
    --kh-dark: #F1ECE1; --kh-card: #FFFFFF; --kh-card2: #FFFFFF;
    --kh-sunk: rgba(27,43,75,.05);
    --kh-online: #0E7490; --kh-on-online: #FFFFFF;
    --kh-inperson-bg: linear-gradient(160deg,#FFF6DC 0%,#FFFBF0 55%,#FFFFFF 100%);
    --kh-online-bg: linear-gradient(160deg,#E3F5F9 0%,#F2FBFD 55%,#FFFFFF 100%);
    --kh-inperson-panel: linear-gradient(180deg,#FFFBF0 0%,#FFF8E8 100%);
    --kh-online-panel: linear-gradient(180deg,#F2FBFD 0%,#EAF6F9 100%);
  }
`;

export const INNER: CSSProperties = {
  maxWidth: 1120,
  margin: '0 auto',
  padding: '0 clamp(16px,4vw,40px)',
};

/* ── WA helper ── */
export function waLink(phone: string, msg: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
}

/* ── Types ── */
export type ScheduleEntry = {
  id: string; group: string; course: string; instructor: string;
  days: string; time: string; month: string; day: string; status: string;
  batchNumber?: string; availableSeats?: number;
  registeredCount?: number; badgeDate?: string;
};

export type SessionItem = { title: string; desc: string; unit?: string };

/* ════════════════════════════════════════════════════════
   TINY SHARED COMPONENTS
════════════════════════════════════════════════════════ */
export function GoldDot() {
  return (
    <span style={{
      display: 'inline-block', width: 8, height: 8,
      borderRadius: '50%', background: TEAL,
      boxShadow: `0 0 6px ${mix(TEAL, 60)}`,
      flexShrink: 0, marginTop: 4,
    }} />
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 28 }}>
      <div style={{ width: 4, height: 28, background: TEAL, borderRadius: 4, flexShrink: 0 }} />
      <h2 style={{ fontFamily: F, fontWeight: 900, fontSize: 'clamp(20px,2.4vw,26px)', color: OFF, margin: 0 }}>
        {children}
      </h2>
    </div>
  );
}

export function LightSectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 28 }}>
      <div style={{ width: 4, height: 28, background: TEAL, borderRadius: 4, flexShrink: 0 }} />
      <h2 style={{ fontFamily: F, fontWeight: 900, fontSize: 'clamp(20px,2.4vw,26px)', color: DH, margin: 0 }}>
        {children}
      </h2>
    </div>
  );
}

export function AdvisorMini({ name, role, photo, href }: {
  name: string; role: string; photo: string; href: string;
}) {
  const { tr } = useLang();
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ position: 'relative', flexShrink: 0 }}>
        <img src={photo} alt={name} style={{
          width: 52, height: 52, borderRadius: '50%', objectFit: 'cover',
          objectPosition: 'center top', border: `2px solid ${mix(TEAL, 45)}`,
        }} />
        <span style={{
          position: 'absolute', bottom: 2, right: 2,
          width: 10, height: 10, borderRadius: '50%',
          background: '#22c55e', border: '2px solid #181325',
        }} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: F, fontWeight: 800, fontSize: 14, color: OFF, marginBottom: 2 }}>{name}</div>
        <div style={{ fontFamily: F, fontSize: 11.5, color: MUTED, marginBottom: 8 }}>{role}</div>
        <a href={href} target="_blank" rel="noopener noreferrer" style={{
          display: 'inline-flex', alignItems: 'center', gap: 5,
          background: GOLD, color: NAVY, fontFamily: F, fontWeight: 800,
          fontSize: 12, padding: '6px 14px', borderRadius: 8, textDecoration: 'none',
        }}>
          {tr('تواصل الآن', 'Contact now')} <MessageCircle size={12} style={{ display: 'inline-block', verticalAlign: 'middle', marginInlineStart: 3 }} />
        </a>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════
   COMPACT BATCH ROW
════════════════════════════════════════════════════════ */
export function CompactBatchRow({ batch, accent, waHref }: {
  batch: ScheduleEntry; accent: string; waHref: string;
}) {
  const { tr } = useLang();
  const isGold     = accent === GOLD;
  const tint       = isGold ? HONEY : accent;   // gold stays on the button only
  const accentText = isGold ? HONEY_T : accent;
  const isActive   = batch.status === 'active';
  const capacity   = (batch.registeredCount ?? 0) + (batch.availableSeats ?? 0);
  const fillPct    = capacity > 0
    ? Math.round((batch.registeredCount ?? 0) / capacity * 100)
    : (isActive ? 82 : 35);
  const seatsLabel = batch.availableSeats !== undefined
    ? tr(`${batch.availableSeats} متاحة`, `${batch.availableSeats} left`)
    : (isActive ? tr('جارية', 'Running') : tr('10 متاحة', '10 left'));
  const hasDay = batch.day && batch.day !== '--';

  return (
    <div style={{
      display: 'flex', alignItems: 'stretch',
      background: mix(tint, 4),
      border: `1px solid ${mix(tint, 16)}`,
      borderRadius: 14, overflow: 'hidden',
    }}>
      {/* Date badge */}
      <div style={{
        width: 60, flexShrink: 0, background: SUNK(0.22),
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', padding: '10px 4px', gap: 2,
      }}>
        {batch.batchNumber ? (
          <>
            <span style={{ fontFamily: FP, fontWeight: 900, fontSize: 13, color: 'var(--k-strong)', lineHeight: 1 }}>{batch.batchNumber}</span>
            <span style={{ fontFamily: F, fontSize: 9, color: 'rgb(var(--k-fg) / 0.50)', lineHeight: 1.3, textAlign: 'center' }}>{batch.badgeDate || batch.month || tr('قريباً', 'Soon')}</span>
          </>
        ) : hasDay ? (
          <>
            <span style={{ fontFamily: F, fontSize: 9, color: 'rgb(var(--k-fg) / 0.45)' }}>{batch.month}</span>
            <span style={{ fontFamily: FP, fontWeight: 900, fontSize: 22, color: 'var(--k-strong)', lineHeight: 1 }}>{batch.day}</span>
          </>
        ) : (
          <span style={{ fontFamily: F, fontSize: 9.5, fontWeight: 700, color: 'rgb(var(--k-fg) / 0.45)', textAlign: 'center', lineHeight: 1.4 }}>
            {batch.month || tr('قريباً', 'Soon')}
          </span>
        )}
      </div>

      {/* Info */}
      <div style={{ flex: 1, minWidth: 0, padding: '10px 14px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 4 }}>
        <div style={{ fontFamily: F, fontWeight: 800, fontSize: 13.5, color: OFF, lineHeight: 1.25 }}>{batch.group}</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          {batch.instructor && <span style={{ fontFamily: F, fontSize: 11.5, color: MUTED }}>{batch.instructor}</span>}
          {batch.days && batch.days !== '-' && batch.days !== 'سيتم التحديد' && (
            <>
              <span style={{ color: 'rgb(var(--k-w) / 0.20)' }}>·</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontFamily: F, fontSize: 11.5, color: MUTED }}>
                <Calendar size={10} color="currentColor" strokeWidth={2} />
                {batch.days}
              </span>
            </>
          )}
          {batch.time && (
            <>
              <span style={{ color: 'rgb(var(--k-w) / 0.20)' }}>·</span>
              <span style={{ fontFamily: F, fontSize: 11, color: 'rgb(var(--k-fg) / 0.45)' }}>{batch.time}</span>
            </>
          )}
        </div>
      </div>

      {/* Seats + CTA */}
      <div style={{
        width: 148, flexShrink: 0,
        borderInlineStart: '1px solid rgb(var(--k-w) / 0.06)',
        padding: '10px 12px', background: SUNK(0.18),
        display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 8,
      }}>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <span style={{ fontFamily: F, fontSize: 9.5, color: 'rgb(var(--k-fg) / 0.42)' }}>{tr('المقاعد', 'Seats')}</span>
            <span style={{ fontFamily: FP, fontWeight: 700, fontSize: 9.5, color: isActive ? '#4ade80' : accentText }}>
              {seatsLabel}
            </span>
          </div>
          <div style={{ height: 4, borderRadius: 99, background: 'rgb(var(--k-w) / 0.10)', overflow: 'hidden' }}>
            <div style={{ height: '100%', borderRadius: 99, width: `${fillPct}%`, background: isActive ? '#4ade80' : tint }} />
          </div>
        </div>
        {isActive ? (
          <span style={{
            display: 'block', textAlign: 'center', fontFamily: F, fontWeight: 700,
            fontSize: 10.5, color: '#4ade80', background: 'rgba(34,197,94,0.10)',
            border: '1px solid rgba(34,197,94,0.22)', borderRadius: 7, padding: '5px 8px',
          }}>
            {tr('مقاعد ممتلئة', 'Fully booked')}
          </span>
        ) : (
          <a href={waHref} target="_blank" rel="noopener noreferrer"
            onClick={e => e.stopPropagation()}
            style={{
              display: 'block', textAlign: 'center', fontFamily: F, fontWeight: 700,
              fontSize: 10.5, color: isGold ? '#0d1125' : 'var(--kh-on-online, #051520)',
              background: accent, borderRadius: 7, padding: '5px 8px', textDecoration: 'none',
            }}>
            {tr('سجل الآن', 'Enrol now')}
          </a>
        )}
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════
   TRACK CARD 2  (accordion)
════════════════════════════════════════════════════════ */
export function TrackCard2({
  variant, activeBatches, upcomingBatches, expanded, onToggle,
  price, priceStrike, waPhone, waMsg,
}: {
  variant: 'inperson' | 'online';
  activeBatches: ScheduleEntry[];
  upcomingBatches: ScheduleEntry[];
  expanded: boolean;
  onToggle: () => void;
  price: string;
  priceStrike?: string;
  waPhone: string;
  waMsg: string;
}) {
  const { tr, isEn } = useLang();
  const isInperson = variant === 'inperson';
  const accent     = isInperson ? GOLD : ONLINE;
  const accentText = isInperson ? HONEY_T : ONLINE;
  const tint       = isInperson ? HONEY : ONLINE;   // gold stays on the booking button only
  const total      = activeBatches.length + upcomingBatches.length;
  const cardBg     = isInperson
    ? 'var(--kh-inperson-bg, linear-gradient(160deg,#1A1205 0%,#141008 55%,#100E0E 100%))'
    : 'var(--kh-online-bg, linear-gradient(160deg,#060C1A 0%,#08101E 55%,#0E1626 100%))';

  const href = waLink(waPhone, waMsg);

  return (
    <div style={{
      borderRadius: 'var(--k-radius)', overflow: 'hidden',
      border: `1px solid ${expanded ? mix(tint, 52) : 'var(--k-card-line)'}`,
      boxShadow: expanded
        ? `0 0 0 1px ${mix(tint, 10)},0 24px 56px rgb(var(--k-shadow) / 0.40)`
        : '0 8px 28px rgb(var(--k-shadow) / 0.28)',
      transition: 'border-color 0.3s,box-shadow 0.3s',
    }}>
      <style>{HELPERS_LIGHT_CSS}</style>
      <div style={{ height: 3, background: `linear-gradient(90deg,transparent 0%,${mix(tint, 85)} 50%,transparent 100%)` }} />

      <button onClick={onToggle} style={{
        width: '100%', border: 'none', cursor: 'pointer',
        padding: 'clamp(20px,2.5vw,28px)', background: cardBg,
        display: 'flex', flexDirection: 'column', gap: 0,
        textAlign: 'start',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 5,
            background: mix(tint, 12), border: `1px solid ${mix(tint, 38)}`,
            color: accentText, borderRadius: 999, fontFamily: F, fontWeight: 700, fontSize: 12, padding: '5px 14px',
          }}>
            <span style={{ width: 5, height: 5, borderRadius: '50%', background: tint, display: 'inline-block' }} />
            {isInperson ? tr('الأعمق تأثيراً', 'Deepest impact') : tr('الأكثر مرونة', 'Most flexible')}
          </span>
          <div style={{
            width: 44, height: 44, borderRadius: 12,
            background: mix(tint, 12), border: `1px solid ${mix(tint, 30)}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            color: accentText,
          }}>
            {isInperson ? <MapPin size={21} color="currentColor" strokeWidth={2.2} /> : <Wifi size={21} color="currentColor" strokeWidth={2.2} />}
          </div>
        </div>

        <h3 style={{ fontFamily: F, fontWeight: 900, fontSize: 'clamp(30px,3.8vw,40px)', color: 'var(--k-strong)', margin: '0 0 6px', lineHeight: 1.1 }}>
          {isInperson ? tr('حضوري', 'In-person') : tr('أونلاين مباشر', 'Live online')}
        </h3>
        <div style={{ fontFamily: F, fontWeight: 700, fontSize: 14, color: accentText, marginBottom: 14 }}>
          {isInperson ? tr('تعلّم وجهاً لوجه', 'Learn face to face') : tr('تعلّم من أي مكان', 'Learn from anywhere')}
        </div>
        <p style={{ fontFamily: F, fontSize: 13.5, color: MUTED, lineHeight: 1.75, margin: '0 0 22px', textAlign: 'start' }}>
          {isInperson
            ? tr('تفاعل مباشر مع المدرب في بيئة تدريبية احترافية تُشعل الدافعية وتُسرّع النمو', 'Work directly with your trainer in a professional studio that fuels motivation and speeds up your progress')
            : tr('مرونة كاملة في الوقت والمكان دون التنازل عن جودة التدريب أو عمق التفاعل', 'Full flexibility on time and place, without compromising on training quality or real interaction')}
        </p>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: MUTED }}>
            <Calendar size={13} color="currentColor" strokeWidth={2} />
            <span style={{ fontFamily: F, fontSize: 12.5, color: MUTED }}>{tr(`${total} شعبة متاحة`, `${total} group${total === 1 ? '' : 's'} available`)}</span>
          </div>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            background: expanded ? mix(tint, 15) : 'rgb(var(--k-w) / 0.07)',
            border: `1px solid ${expanded ? mix(tint, 38) : 'rgb(var(--k-w) / 0.12)'}`,
            borderRadius: 99, padding: '6px 12px', transition: 'all 0.2s',
          }}>
            <span style={{ fontFamily: F, fontWeight: 700, fontSize: 12, color: expanded ? accentText : MUTED }}>
              {expanded ? tr('إخفاء المواعيد', 'Hide dates') : tr('عرض المواعيد', 'Show dates')}
            </span>
            <ChevronDown size={14} color="currentColor" strokeWidth={2.5}
              style={{ color: expanded ? accentText : MUTED, transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.3s', flexShrink: 0 }} />
          </div>
        </div>
      </button>

      {expanded && (
        <div style={{
          background: isInperson
            ? 'var(--kh-inperson-panel, linear-gradient(180deg,#0E0A04 0%,#0a0804 100%))'
            : 'var(--kh-online-panel, linear-gradient(180deg,#050A14 0%,#060a12 100%))',
          borderTop: `1px solid ${mix(tint, 15)}`,
          padding: 'clamp(16px,2.5vw,24px)',
        }}>
          {activeBatches.length > 0 && (
            <div style={{ marginBottom: upcomingBatches.length > 0 ? 22 : 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <div style={{ width: 3, height: 14, background: '#4ade80', borderRadius: 4 }} />
                <span style={{ fontFamily: F, fontWeight: 800, fontSize: 12.5, color: '#4ade80' }}>{tr('الدورات الفعالة حالياً', 'Running now')}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {activeBatches.map(b => <CompactBatchRow key={b.id} batch={b} accent={accent} waHref={href} />)}
              </div>
            </div>
          )}

          {upcomingBatches.length > 0 && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <div style={{ width: 3, height: 14, background: tint, borderRadius: 4 }} />
                <span style={{ fontFamily: F, fontWeight: 800, fontSize: 12.5, color: accentText }}>{tr('الدورات القادمة', 'Upcoming')}</span>
                <span style={{ fontFamily: FP, fontSize: 11, fontWeight: 700, background: mix(tint, 12), border: `1px solid ${mix(tint, 30)}`, color: accentText, borderRadius: 999, padding: '2px 8px' }}>
                  {upcomingBatches.length}
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {upcomingBatches.map(b => <CompactBatchRow key={b.id} batch={b} accent={accent} waHref={href} />)}
              </div>
            </div>
          )}

          {/* Price + CTA */}
          <div style={{ marginTop: 22, padding: '16px 18px', background: SUNK(0.32), borderRadius: 14, border: `1px solid ${mix(tint, 15)}` }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <div>
                <div style={{ fontFamily: F, fontSize: 11, color: MUTED, marginBottom: 3 }}>{tr('السعر بعد الخصم', 'Discounted price')}</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 7 }}>
                  <span style={{ fontFamily: FP, fontWeight: 900, fontSize: 24, color: GOLD_T }}>{price}</span>
                  {priceStrike && (
                    <span style={{ fontFamily: FP, fontSize: 13, color: 'rgb(var(--k-fg) / 0.28)', textDecoration: 'line-through' }}>{priceStrike}</span>
                  )}
                </div>
              </div>
              <span style={{ fontFamily: F, fontSize: 11, fontWeight: 700, color: HONEY_T, background: mix(HONEY, 10), border: `1px solid ${mix(HONEY, 30)}`, borderRadius: 8, padding: '5px 11px' }}>
                {tr('بإمكانية التقسيط', 'Instalments available')}
              </span>
            </div>
            <a href={href} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%',
              boxSizing: 'border-box', background: accent,
              color: isInperson ? NAVY : 'var(--kh-on-online, #0a1020)',
              border: 'none', borderRadius: 12, fontFamily: F, fontWeight: 800, fontSize: 14.5,
              padding: '13px 20px', cursor: 'pointer', textDecoration: 'none',
            }}>
              {tr('احجز مقعدك', 'Book your seat')} {isEn
                ? <ArrowRight size={14} style={{ display: 'inline-block', verticalAlign: 'middle', marginInlineStart: 4 }} />
                : <ArrowLeft size={14} style={{ display: 'inline-block', verticalAlign: 'middle', marginInlineStart: 4 }} />}
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════
   PARTNER BAR
════════════════════════════════════════════════════════ */
export function PartnerBar({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const { tr } = useLang();
  return (
    <div style={{ marginTop: 20, borderRadius: 14, overflow: 'hidden', border: '1px solid rgb(var(--k-w) / 0.08)' }}>
      <style>{HELPERS_LIGHT_CSS}</style>
      <button onClick={onToggle} style={{
        width: '100%', background: CARD2, border: 'none', cursor: 'pointer',
        display: 'flex', alignItems: 'center', padding: '14px 20px', gap: 10, justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <GraduationCap size={17} color={TEAL} strokeWidth={2} />
          <span style={{ fontFamily: F, fontWeight: 700, fontSize: 13.5, color: OFF }}>{tr('المؤسسات التعليمية الشريكة', 'Partner institutions')}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, flexShrink: 0 }}>
          <span style={{ fontFamily: F, fontWeight: 700, fontSize: 12, background: mix(TEAL, 14), border: `1px solid ${mix(TEAL, 38)}`, color: TEAL_T, borderRadius: 999, padding: '3px 11px' }}>1</span>
          <ChevronDown size={15} color="currentColor" strokeWidth={2.5} style={{ color: MUTED, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.3s' }} />
        </div>
      </button>
      {open && (
        <div style={{ background: DARK, padding: '16px 20px', borderTop: '1px solid rgb(var(--k-w) / 0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '10px 14px', background: 'rgb(var(--k-w) / 0.04)', borderRadius: 10, border: '1px solid rgb(var(--k-w) / 0.07)' }}>
            <img src={wajeezLogo} alt={tr('وجيز', 'Wajeez')} style={{ width: 44, height: 44, borderRadius: 10, flexShrink: 0, objectFit: 'cover' }} />
            <div>
              <div style={{ fontFamily: F, fontWeight: 700, fontSize: 13.5, color: OFF }}>{tr('تطبيق وجيز', 'Wajeez app')}</div>
              <div style={{ fontFamily: F, fontSize: 12, color: MUTED, marginTop: 2 }}>{tr('أكبر منصة صوتية بالشرق الأوسط — شريك اعتماد رسمي لشهادات البرنامج', 'The largest audio platform in the Middle East — official accreditation partner for the programme’s certificates')}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
