/**
 * PaymentModal — Stripe Elements checkout for Kaseet masterclass pages.
 * RTL, phone = clean dial-code select + number input, email required, back button.
 */
import { useState, useEffect, useCallback, useRef, type CSSProperties } from 'react';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { getStripePromise } from '../lib/stripeClient';
import {
  Lock, ShieldCheck, CheckCircle2, X, AlertCircle,
  MapPin, Wifi, User, Phone, Mail, CalendarDays, ChevronDown,
} from 'lucide-react';
import {
  type CurrencyCode,
  CURRENCY_LIST, CURRENCY_NAMES, CURRENCY_NAMES_EN, CURRENCY_SYMBOLS, CURRENCY_SYMBOLS_EN, CURRENCY_RATES,
  convertPrice, formatPrice,
} from '../data/currency';
import { useExchangeRates } from '../hooks/useExchangeRates';
import { useCurrency } from '../context/CurrencyContext';
import { useLang } from '@/i18n/LanguageContext';
import { useTheme } from '@/theme/ThemeContext';

/* ── design tokens ─────────────────────────────────── */
// Modal-local CSS vars (--pm-*) are defined in the <style> block at the bottom:
// dark values are the original literals, light values are set under html[data-theme='light'].
const GLD   = '#FFC107';           // fills, borders, lucide icon props
const GLDT  = 'var(--pm-gold-t)';  // gold used as text
const BG    = 'var(--pm-bg)';
const CARD  = 'var(--pm-card)';
const CARD2 = 'var(--pm-card2)';
const CBR   = 'rgb(var(--k-w) / 0.08)';
// palette accents (2026-12): teal for this modal's UI; honey marks the in-person option; gold stays on the pay buttons and prices
const ACC   = '#4DBFAE';           // fills, borders, lucide icon props
const ACCT  = 'var(--k-teal-t)';   // as text
const AL    = 'rgba(77,191,174,0.38)';
const AS    = 'rgba(77,191,174,0.10)';
const HNY   = '#F2B350';
const HNYT  = 'var(--k-honey-t)';
const HL    = 'rgba(242,179,80,0.38)';
const HS    = 'rgba(242,179,80,0.10)';
const CYN   = 'var(--pm-cyn)';
const CL    = 'rgba(103,232,249,0.22)';
const CS    = 'rgba(103,232,249,0.07)';
const F     = 'var(--font-ar)';
const FP    = "'Plus Jakarta Sans', var(--font-ar)";
const MUT   = 'var(--k-mut)';
const OFF   = 'var(--pm-off)';
const LT    = 'var(--pm-lt)';
const ERR   = 'var(--pm-err)';
const GRN   = 'var(--pm-grn)';
/** Lucide `color` props can't take CSS vars — paint via currentColor instead. */
const ic = (c: string, style?: CSSProperties) => ({ color: 'currentColor', style: { color: c, ...style } });
const DEPOSIT_JOD = 50;
const DEPOSIT_USD = 70; // first live-mode instalment — must match checkout.ts DEPOSIT_USD_LIVE

/* ── country/dial-code list ─────────────────────────── */
/** `name` (Arabic) is the value sent to the server; `en` is display only. */
interface Country { code: string; dial: string; name: string; en: string; }
const COUNTRIES: Country[] = [
  { code:'JO', dial:'+962', name:'الأردن', en:'Jordan' },
  { code:'PS', dial:'+970', name:'فلسطين', en:'Palestine' },
  { code:'SA', dial:'+966', name:'السعودية', en:'Saudi Arabia' },
  { code:'AE', dial:'+971', name:'الإمارات', en:'UAE' },
  { code:'KW', dial:'+965', name:'الكويت', en:'Kuwait' },
  { code:'QA', dial:'+974', name:'قطر', en:'Qatar' },
  { code:'BH', dial:'+973', name:'البحرين', en:'Bahrain' },
  { code:'OM', dial:'+968', name:'عُمان', en:'Oman' },
  { code:'EG', dial:'+20',  name:'مصر', en:'Egypt' },
  { code:'SY', dial:'+963', name:'سوريا', en:'Syria' },
  { code:'LB', dial:'+961', name:'لبنان', en:'Lebanon' },
  { code:'IQ', dial:'+964', name:'العراق', en:'Iraq' },
  { code:'YE', dial:'+967', name:'اليمن', en:'Yemen' },
  { code:'LY', dial:'+218', name:'ليبيا', en:'Libya' },
  { code:'TN', dial:'+216', name:'تونس', en:'Tunisia' },
  { code:'DZ', dial:'+213', name:'الجزائر', en:'Algeria' },
  { code:'MA', dial:'+212', name:'المغرب', en:'Morocco' },
  { code:'SD', dial:'+249', name:'السودان', en:'Sudan' },
  { code:'SO', dial:'+252', name:'الصومال', en:'Somalia' },
  { code:'MR', dial:'+222', name:'موريتانيا', en:'Mauritania' },
  { code:'DJ', dial:'+253', name:'جيبوتي', en:'Djibouti' },
  { code:'TR', dial:'+90',  name:'تركيا', en:'Turkey' },
  { code:'DE', dial:'+49',  name:'ألمانيا', en:'Germany' },
  { code:'GB', dial:'+44',  name:'المملكة المتحدة', en:'United Kingdom' },
  { code:'US', dial:'+1',   name:'الولايات المتحدة', en:'United States' },
  { code:'CA', dial:'+1',   name:'كندا', en:'Canada' },
  { code:'AU', dial:'+61',  name:'أستراليا', en:'Australia' },
  { code:'FR', dial:'+33',  name:'فرنسا', en:'France' },
  { code:'SE', dial:'+46',  name:'السويد', en:'Sweden' },
  { code:'NL', dial:'+31',  name:'هولندا', en:'Netherlands' },
  { code:'BE', dial:'+32',  name:'بلجيكا', en:'Belgium' },
  { code:'IT', dial:'+39',  name:'إيطاليا', en:'Italy' },
  { code:'ES', dial:'+34',  name:'إسبانيا', en:'Spain' },
  { code:'PT', dial:'+351', name:'البرتغال', en:'Portugal' },
  { code:'GR', dial:'+30',  name:'اليونان', en:'Greece' },
  { code:'PL', dial:'+48',  name:'بولندا', en:'Poland' },
  { code:'AT', dial:'+43',  name:'النمسا', en:'Austria' },
  { code:'CH', dial:'+41',  name:'سويسرا', en:'Switzerland' },
  { code:'DK', dial:'+45',  name:'الدنمارك', en:'Denmark' },
  { code:'NO', dial:'+47',  name:'النرويج', en:'Norway' },
  { code:'FI', dial:'+358', name:'فنلندا', en:'Finland' },
  { code:'RU', dial:'+7',   name:'روسيا', en:'Russia' },
  { code:'UA', dial:'+380', name:'أوكرانيا', en:'Ukraine' },
  { code:'PK', dial:'+92',  name:'باكستان', en:'Pakistan' },
  { code:'IN', dial:'+91',  name:'الهند', en:'India' },
  { code:'BD', dial:'+880', name:'بنغلاديش', en:'Bangladesh' },
  { code:'MY', dial:'+60',  name:'ماليزيا', en:'Malaysia' },
  { code:'ID', dial:'+62',  name:'إندونيسيا', en:'Indonesia' },
  { code:'PH', dial:'+63',  name:'الفلبين', en:'Philippines' },
  { code:'SG', dial:'+65',  name:'سنغافورة', en:'Singapore' },
  { code:'TH', dial:'+66',  name:'تايلاند', en:'Thailand' },
  { code:'VN', dial:'+84',  name:'فيتنام', en:'Vietnam' },
  { code:'CN', dial:'+86',  name:'الصين', en:'China' },
  { code:'JP', dial:'+81',  name:'اليابان', en:'Japan' },
  { code:'KR', dial:'+82',  name:'كوريا الجنوبية', en:'South Korea' },
  { code:'NG', dial:'+234', name:'نيجيريا', en:'Nigeria' },
  { code:'GH', dial:'+233', name:'غانا', en:'Ghana' },
  { code:'KE', dial:'+254', name:'كينيا', en:'Kenya' },
  { code:'ZA', dial:'+27',  name:'جنوب أفريقيا', en:'South Africa' },
  { code:'ET', dial:'+251', name:'إثيوبيا', en:'Ethiopia' },
  { code:'BR', dial:'+55',  name:'البرازيل', en:'Brazil' },
  { code:'MX', dial:'+52',  name:'المكسيك', en:'Mexico' },
  { code:'AR', dial:'+54',  name:'الأرجنتين', en:'Argentina' },
  { code:'CO', dial:'+57',  name:'كولومبيا', en:'Colombia' },
  { code:'NZ', dial:'+64',  name:'نيوزيلندا', en:'New Zealand' },
  { code:'IR', dial:'+98',  name:'إيران', en:'Iran' },
  { code:'AF', dial:'+93',  name:'أفغانستان', en:'Afghanistan' },
  { code:'NP', dial:'+977', name:'نيبال', en:'Nepal' },
  { code:'LK', dial:'+94',  name:'سريلانكا', en:'Sri Lanka' },
];

/* ── Shared date/time parser ────────────────────────── */
interface EventDateTime { year: number; month: number; day: number; hour: number; min: number; }

function parseEventDateTime(cohortStartAr: string, cohortTimeAr: string, cohortStartISO?: string): EventDateTime | null {
  try {
    let year: number, month: number, day: number;

    if (cohortStartISO) {
      const parts = cohortStartISO.split('-').map(Number);
      if (parts.length !== 3 || parts.some(isNaN)) throw new Error('invalid ISO');
      [year, month, day] = parts;
    } else {
      const MONTHS: Record<string, number> = {
        'يناير':1,'فبراير':2,'مارس':3,'أبريل':4,'مايو':5,'يونيو':6,
        'يوليو':7,'أغسطس':8,'سبتمبر':9,'أكتوبر':10,'نوفمبر':11,'ديسمبر':12,
        'كانون الثاني':1,'شباط':2,'آذار':3,'نيسان':4,'أيار':5,'حزيران':6,
        'تموز':7,'آب':8,'أيلول':9,'تشرين الأول':10,'تشرين الثاني':11,'كانون الأول':12,
      };
      const dm = cohortStartAr.match(/(\d+)\s+([\u0600-\u06FF\s]+?)(?:\s+(\d{4}))?\s*$/);
      if (!dm) throw new Error('date parse failed');
      day   = parseInt(dm[1], 10);
      month = MONTHS[dm[2].trim()];
      if (!month) throw new Error('unknown month: ' + dm[2]);
      if (dm[3]) {
        year = parseInt(dm[3], 10);
      } else {
        const now = new Date();
        year = now.getFullYear();
        if (new Date(year, month - 1, day) < now) year++;
      }
    }

    // "6:00 مساءً" / "6:00 – 8:00 مساءً" / "07:00 م" → 24-hour start
    const tm = cohortTimeAr.match(/(\d+):(\d+)\s*(?:[–-]\s*\d+:\d+\s*)?(مساء[ًا]?|صباح[ًا]?|[مص])/);
    let hour = 18, min = 0;
    if (tm) {
      hour = parseInt(tm[1], 10);
      min  = parseInt(tm[2], 10);
      const pm = tm[3] && (tm[3].startsWith('مساء') || tm[3] === 'م');
      if (pm && hour < 12) hour += 12;
      if (!pm && hour === 12) hour = 0;
    }

    return { year, month, day, hour, min };
  } catch {
    return null;
  }
}

/* ── Google Calendar deep-link builder ─────────────── */
function buildGCalUrl({
  title, cohortStartAr, cohortTimeAr, cohortDays, details, location, cohortStartISO,
}: {
  title: string; cohortStartAr: string; cohortTimeAr: string;
  cohortDays: string; details: string; location: string;
  cohortStartISO?: string;
}): string {
  const base   = 'https://calendar.google.com/calendar/render?action=TEMPLATE&ctz=Asia%2FAmman';
  const params = new URLSearchParams({ text: title, details, location });

  const dt = parseEventDateTime(cohortStartAr, cohortTimeAr, cohortStartISO);
  if (dt) {
    const pad = (n: number) => String(n).padStart(2, '0');
    const fmt = (y: number, mo: number, d: number, h: number, m: number) =>
      `${y}${pad(mo)}${pad(d)}T${pad(h)}${pad(m)}00`;
    const { year, month, day, hour, min } = dt;
    params.set('dates', `${fmt(year, month, day, hour, min)}/${fmt(year, month, day, hour + 2, min)}`);
  }

  return `${base}&${params.toString()}`;
}

/* ── Apple Calendar .ics data-URI builder ───────────── */
function buildIcsDataUri({
  title, cohortStartAr, cohortTimeAr, details, location, cohortStartISO,
}: {
  title: string; cohortStartAr: string; cohortTimeAr: string;
  details: string; location: string; cohortStartISO?: string;
}): string {
  const dt = parseEventDateTime(cohortStartAr, cohortTimeAr, cohortStartISO);
  const pad = (n: number) => String(n).padStart(2, '0');

  let dtstart = '', dtend = '';
  if (dt) {
    const { year, month, day, hour, min } = dt;
    const fmt = (y: number, mo: number, d: number, h: number, m: number) =>
      `${y}${pad(mo)}${pad(d)}T${pad(h)}${pad(m)}00`;
    dtstart = fmt(year, month, day, hour, min);
    dtend   = fmt(year, month, day, hour + 2, min);
  } else {
    // Fallback: today + 2h
    const now = new Date();
    const fmt = (d: Date) =>
      `${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    dtstart = fmt(now);
    const end = new Date(now.getTime() + 7200000);
    dtend = fmt(end);
  }

  const uid = `kaseet-${Date.now()}@kaseet.com`;
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kaseet Academy//AR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTART;TZID=Asia/Amman:${dtstart}`,
    `DTEND;TZID=Asia/Amman:${dtend}`,
    `SUMMARY:${title}`,
    `DESCRIPTION:${details.replace(/\n/g, '\\n')}`,
    `LOCATION:${location}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
}

/* ── Outlook Web deep-link builder ──────────────────── */
function buildOutlookUrl({
  title, cohortStartAr, cohortTimeAr, details, location, cohortStartISO,
}: {
  title: string; cohortStartAr: string; cohortTimeAr: string;
  details: string; location: string; cohortStartISO?: string;
}): string {
  const base   = 'https://outlook.live.com/calendar/deeplink/compose';
  const params = new URLSearchParams({ subject: title, body: details, location });

  const dt = parseEventDateTime(cohortStartAr, cohortTimeAr, cohortStartISO);
  if (dt) {
    const pad = (n: number) => String(n).padStart(2, '0');
    const isoLocal = (y: number, mo: number, d: number, h: number, m: number) =>
      `${y}-${pad(mo)}-${pad(d)}T${pad(h)}:${pad(m)}:00`;
    const { year, month, day, hour, min } = dt;
    params.set('startdt', isoLocal(year, month, day, hour, min));
    params.set('enddt',   isoLocal(year, month, day, hour + 2, min));
  }

  return `${base}?${params.toString()}`;
}

/** Voice masterclass USD plan (same for both modes): a third now, or the full price minus $50. Mirrors the server. */
export { voiceMasterclassAmounts } from '@/lib/masterclassCheckout';
import { voiceMasterclassAmounts } from '@/lib/masterclassCheckout';

/** One bookable cohort for a mode (masterclass pages pass these from the live seats API). */
export interface ModalCohort {
  id: number;
  startAr: string;
  startISO?: string;
  days: string;
  timeAr: string;
  trainer: string;
}

/* ── prop / state types ─────────────────────────────── */
export interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  courseSlug: string;
  courseTitle: string;
  cohortIdOnsite: number;
  cohortIdLive: number;
  cohortStartAr: string;
  cohortDays: string;
  cohortTimeAr: string;
  cohortTrainer: string;
  cohortStartISOOnsite?: string; // YYYY-MM-DD — onsite cohort start date (Jordan time) for Google Calendar
  cohortStartISOLive?: string;   // YYYY-MM-DD — live cohort start date (Jordan time) for Google Calendar
  priceJOD: number;
  priceUSD: number;
  initialMode?: 'onsite' | 'live';
  initialPlan?: 'deposit' | 'full';
  /** Per-mode cohorts. When given, they override the single-cohort props above; a null mode can't be booked. */
  cohorts?: { onsite: ModalCohort | null; live: ModalCohort | null };
}

type Step = 'form' | 'payment' | 'polling' | 'pending' | 'success' | 'error';

interface FormState {
  firstName: string;
  lastName: string;
  dialCode: string;
  phoneNumber: string;
  email: string;
  country: string;
  city: string;
  mode: 'onsite' | 'live';
  plan: 'full' | 'deposit';
}

/* ── helpers ────────────────────────────────────────── */
const selectBase: CSSProperties = {
  flex: 1, appearance: 'none' as const, background: 'transparent',
  border: 'none', outline: 'none', fontFamily: F, fontSize: 14,
  color: OFF, cursor: 'pointer',
};

/* ── Progress stepper ──────────────────────────────── */
function Stepper({ step }: { step: Step }) {
  const { tr } = useLang();
  const current = step === 'form' ? 1 : step === 'payment' ? 2 : 3;
  // Steps 1→2→3 in DOM order; direction is inherited (step 1 on the right in Arabic, on the left in English)
  const steps = [tr('بياناتك', 'Your details'), tr('الدفع', 'Payment'), tr('تم الحجز', 'Booked')];
  return (
    <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 24 }}>
      {steps.map((label, i) => {
        const idx   = i + 1;
        const done  = idx < current;
        const active = idx === current;
        return (
          <div key={label} style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <div style={{
                width: 30, height: 30, borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: done ? GRN : active ? ACC : 'rgb(var(--k-w) / .08)',
                border: `2px solid ${done ? GRN : active ? ACC : CBR}`,
                transition: 'all .3s',
              }}>
                {done
                  ? <CheckCircle2 size={14} color="#0F1A2E" strokeWidth={2.5} />
                  : <span style={{ fontFamily: FP, fontSize: 11, fontWeight: 800, color: active ? '#0F1A2E' : MUT }}>{idx}</span>
                }
              </div>
              <span style={{ fontFamily: F, fontSize: 11, color: active ? ACCT : done ? GRN : MUT, fontWeight: active ? 700 : 400 }}>{label}</span>
            </div>
            {i < steps.length - 1 && (
              <div style={{ width: 44, height: 2, background: i + 1 < current ? GRN : CBR, margin: '0 6px', marginBottom: 18, transition: 'background .3s' }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ── Currency picker (inside modal) ───────────────── */
function CurrencyPicker({
  value, onChange,
}: { value: CurrencyCode; onChange: (c: CurrencyCode) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { isEn } = useLang();
  const SYM = isEn ? CURRENCY_SYMBOLS_EN : CURRENCY_SYMBOLS;

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-block' }}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 5,
          background: 'rgb(var(--k-w) / 0.06)', border: `1px solid ${CBR}`,
          borderRadius: 8, paddingBlock: 4, paddingInlineStart: 10, paddingInlineEnd: 6,
          fontFamily: F, fontSize: 12, fontWeight: 700, color: LT,
          cursor: 'pointer', outline: 'none',
        }}
      >
        {SYM[value] === value ? value : `${SYM[value]} ${value}`}
        <ChevronDown size={11} {...ic(MUT)} />
      </button>

      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 6px)', insetInlineEnd: 0, zIndex: 200,
          background: CARD, border: `1px solid ${CBR}`,
          borderRadius: 12, overflow: 'hidden',
          boxShadow: '0 16px 40px rgb(var(--k-shadow) / 0.6)',
          minWidth: 200, maxHeight: 320, overflowY: 'auto',
        }}>
          {CURRENCY_LIST.map(c => (
            <button
              key={c}
              type="button"
              onClick={() => { onChange(c); setOpen(false); }}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                width: '100%', background: c === value ? AS : 'transparent',
                border: 'none', borderBottom: `1px solid rgb(var(--k-w) / 0.05)`,
                padding: '10px 14px', cursor: 'pointer',
                fontFamily: F, fontSize: 13, color: c === value ? ACCT : LT,
                fontWeight: c === value ? 700 : 400,
                textAlign: 'start',
              }}
            >
              <span style={{ color: MUT, fontWeight: 600, direction: 'ltr' }}>{SYM[c] === c ? c : `${c} ${SYM[c]}`}</span>
              {isEn ? CURRENCY_NAMES_EN[c] : CURRENCY_NAMES[c]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Order summary card ────────────────────────────── */
function OrderSummary({
  courseTitle, mode, cohortStartAr, cohortDays, priceJOD, priceUSD, plan,
  displayCurrency, onCurrencyChange, liveRates, voiceMasterclassUSD = false,
}: {
  courseTitle: string; mode: 'onsite' | 'live';
  cohortStartAr: string; cohortDays: string;
  priceJOD: number; priceUSD: number; plan: 'full' | 'deposit';
  displayCurrency: CurrencyCode; onCurrencyChange: (c: CurrencyCode) => void;
  liveRates?: Partial<Record<CurrencyCode, number>>;
  voiceMasterclassUSD?: boolean;
}) {
  const { tr, lang } = useLang();
  const isOnsite = mode === 'onsite';
  const accentT  = isOnsite ? HNYT : CYN;

  // For LIVE, the authoritative price is priceUSD (what Stripe charges).
  // Derive a JOD base from priceUSD so all currency conversions stay consistent.
  const usdRate = liveRates?.['USD'] ?? CURRENCY_RATES['USD'];
  const baseJOD = isOnsite ? priceJOD : priceUSD / usdRate;

  // For LIVE+USD show the exact Stripe charge amount, not a rounded conversion.
  const dispFull = (!isOnsite && displayCurrency === 'USD')
    ? formatPrice(priceUSD, 'USD', lang)
    : formatPrice(convertPrice(baseJOD, displayCurrency, liveRates), displayCurrency, lang);

  const dispDeposit     = formatPrice(convertPrice(DEPOSIT_JOD, displayCurrency, liveRates), displayCurrency, lang);
  const dispRemain      = formatPrice(convertPrice(priceJOD - DEPOSIT_JOD, displayCurrency, liveRates), displayCurrency, lang);
  const dispDepositLive = formatPrice(DEPOSIT_USD, 'USD', lang);
  const dispRemainLive  = `$${priceUSD - DEPOSIT_USD}`;

  // Is the display currency different from what Stripe will actually charge?
  const isApprox = isOnsite
    ? displayCurrency !== 'JOD'
    : displayCurrency !== 'USD';

  const vm = voiceMasterclassAmounts(priceUSD);
  const charge = voiceMasterclassUSD ? (plan === 'deposit' ? `$${vm.deposit}` : `$${vm.full}`) : plan === 'deposit'
    ? (isOnsite ? dispDeposit : dispDepositLive)
    : dispFull;

  return (
    <div style={{
      background: isOnsite ? HS : CS, border: `1px solid ${isOnsite ? HL : CL}`,
      borderRadius: 14, padding: '14px 16px', marginBottom: 16,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: F, fontWeight: 800, fontSize: 14, color: OFF, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{courseTitle}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 4 }}>
            {isOnsite ? <MapPin size={11} {...ic(accentT)} strokeWidth={2.5} /> : <Wifi size={11} {...ic(accentT)} strokeWidth={2.5} />}
            <span style={{ fontFamily: F, fontSize: 12, color: accentT, fontWeight: 700 }}>
              {isOnsite ? tr('حضوري · استوديو كاسيت', 'In-person · Kaseet Studio') : tr('أونلاين مباشر', 'Live online · interactive')}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 3 }}>
            <CalendarDays size={11} {...ic(MUT)} strokeWidth={2} />
            <span style={{ fontFamily: F, fontSize: 11.5, color: MUT }}>{tr('يبدأ', 'Starts')} {cohortStartAr} · {cohortDays}</span>
          </div>
        </div>
        <div style={{ flexShrink: 0, textAlign: 'end' }}>
          {/* currency picker */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 6 }}>
            <CurrencyPicker value={displayCurrency} onChange={onCurrencyChange} />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
            {isApprox && <span style={{ fontFamily: F, fontSize: 10, color: MUT, fontWeight: 600 }}>≈</span>}
            <div style={{ fontFamily: FP, fontSize: 22, fontWeight: 800, color: accentT, lineHeight: 1 }}>{charge}</div>
          </div>
          {plan === 'deposit' && (
            <div style={{ fontFamily: F, fontSize: 11, color: MUT, marginTop: 3 }}>
              + {voiceMasterclassUSD ? `$${vm.remaining}` : isOnsite ? dispRemain : dispRemainLive} {tr('لاحقاً على دفعتين', 'later, in two instalments')}
            </div>
          )}
          {isApprox && (
            <div style={{ fontFamily: F, fontSize: 10, color: MUT, marginTop: 2, textAlign: 'start' }}>
              {tr('الشحن الفعلي:', 'Actual charge:')} {voiceMasterclassUSD ? charge : isOnsite ? `${priceJOD} JOD` : `$${priceUSD}`}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Simple text field — icon absolute at the reading start (right in Arabic, left in English) ── */
function Field({
  icon, placeholder, value, onChange, type = 'text', inputDir, required,
}: {
  icon: React.ReactNode; placeholder: string; value: string;
  onChange: (v: string) => void; type?: string; inputDir?: string; required?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const { dir } = useLang();
  const rtl = dir === 'rtl';
  return (
    <div style={{
      position: 'relative',
      background: CARD2, border: `1.5px solid ${focused ? ACC : CBR}`,
      borderRadius: 12, transition: 'border-color .2s',
    }}>
      {/* icon pinned to the reading start */}
      <span style={{
        position: 'absolute', insetInlineStart: 14, top: '50%', transform: 'translateY(-50%)',
        color: focused ? ACC : MUT, display: 'flex', pointerEvents: 'none',
        transition: 'color .2s',
      }}>
        {icon}
      </span>
      <input
        type={type}
        placeholder={placeholder + (required ? ' *' : '')}
        value={value}
        onChange={e => onChange(e.target.value)}
        dir={inputDir ?? dir}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          width: '100%', background: 'transparent', border: 'none', outline: 'none',
          fontFamily: F, fontSize: 14, color: OFF,
          /* physical sides: the input may be dir="ltr" (email) while the icon follows the page */
          padding: rtl ? '12px 42px 12px 14px' : '12px 14px 12px 42px',
          textAlign: rtl ? 'right' : 'left', boxSizing: 'border-box',
        } as CSSProperties}
      />
    </div>
  );
}

/* ── Phone field: dial-code select (left) + number input (right) ── */
function PhoneField({
  dialCode, phoneNumber, onDialChange, onNumberChange,
}: {
  dialCode: string; phoneNumber: string;
  onDialChange: (v: string) => void; onNumberChange: (v: string) => void;
}) {
  const [focused, setFocused] = useState(false);
  const { tr, isEn } = useLang();
  return (
    /* LTR container: code on LEFT, number+icon on RIGHT */
    <div style={{
      display: 'flex', alignItems: 'stretch', direction: 'ltr',
      background: CARD2, border: `1.5px solid ${focused ? ACC : CBR}`,
      borderRadius: 12, overflow: 'hidden', transition: 'border-color .2s',
    }}>
      {/* dial-code selector — LEFT */}
      <div style={{ borderRight: `1px solid ${CBR}`, flexShrink: 0 }}>
        <select
          value={dialCode}
          onChange={e => onDialChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            height: '100%', background: 'transparent', border: 'none', outline: 'none',
            fontFamily: FP, fontSize: 13, fontWeight: 700, color: LT,
            padding: '0 10px', cursor: 'pointer', direction: 'ltr', minWidth: 80,
          } as CSSProperties}
        >
          {COUNTRIES.map(c => (
            <option key={c.code} value={c.dial} style={{ background: CARD2, color: OFF, direction: 'ltr' }}>
              {c.dial}   {isEn ? c.en : c.name}
            </option>
          ))}
        </select>
      </div>

      {/* number input — icon pinned to the RIGHT of this sub-section */}
      <div style={{ position: 'relative', flex: 1 }}>
        <input
          type="tel"
          placeholder={tr('رقم الجوال *', 'Mobile number *')}
          value={phoneNumber}
          onChange={e => onNumberChange(e.target.value)}
          dir="ltr"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            width: '100%', background: 'transparent', border: 'none', outline: 'none',
            fontFamily: FP, fontSize: 14, color: OFF,
            padding: '12px 40px 12px 12px',
            boxSizing: 'border-box',
          } as CSSProperties}
        />
        <Phone
          size={14}
          {...ic(focused ? ACC : MUT, { position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', transition: 'color .2s' })}
        />
      </div>
    </div>
  );
}

/* ── Country select — icon absolute RIGHT ──────────── */
function CountrySelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [focused, setFocused] = useState(false);
  const { isEn } = useLang();
  return (
    <div style={{
      position: 'relative',
      background: CARD2, border: `1.5px solid ${focused ? ACC : CBR}`,
      borderRadius: 12, transition: 'border-color .2s',
    }}>
      <MapPin
        size={15}
        {...ic(focused ? ACC : MUT, { position: 'absolute', insetInlineStart: 14, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', transition: 'color .2s' })}
      />
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          width: '100%', appearance: 'none' as const, background: 'transparent',
          border: 'none', outline: 'none', fontFamily: F, fontSize: 14,
          color: OFF, cursor: 'pointer',
          paddingBlock: 12, paddingInlineStart: 42, paddingInlineEnd: 14,  /* start padding for icon */
          textAlign: 'start', boxSizing: 'border-box',
        } as CSSProperties}
      >
        {COUNTRIES.map(c => (
          <option key={c.code} value={c.name} style={{ background: CARD2, color: OFF }}>
            {isEn ? c.en : c.name}
          </option>
        ))}
      </select>
    </div>
  );
}

/* ── Stripe payment form ────────────────────────────── */
function StripePaymentForm({
  priceJOD, priceUSD, plan, mode, onSuccess, onError, onBack, voiceMasterclassUSD = false,
}: {
  priceJOD: number; priceUSD: number;
  voiceMasterclassUSD?: boolean;
  plan: 'full' | 'deposit'; mode: 'onsite' | 'live';
  onSuccess: () => void; onError: (msg: string) => void; onBack: () => void;
}) {
  const stripe   = useStripe();
  const elements = useElements();
  const [paying, setPaying] = useState(false);
  const [payErr, setPayErr] = useState<string | null>(null);
  const [ready, setReady]   = useState(false);
  const { tr } = useLang();

  const vmAmounts = voiceMasterclassAmounts(priceUSD);
  const chargeLabel = voiceMasterclassUSD ? (plan === 'deposit' ? `$${vmAmounts.deposit}` : `$${vmAmounts.full}`) : mode === 'live'
    ? (plan === 'deposit' ? `$${DEPOSIT_USD}` : `$${priceUSD}`)
    : plan === 'deposit' ? tr(`${DEPOSIT_JOD} ديناراً`, `${DEPOSIT_JOD} JOD`) : tr(`${priceJOD} ديناراً`, `${priceJOD} JOD`);

  const handlePay = async () => {
    if (!stripe || !elements) return;
    setPaying(true); setPayErr(null);
    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: window.location.href.split('?')[0] + '?payment_return=1' },
      redirect: 'if_required',
    });
    if (error) {
      const msg = error.message ?? tr('حدث خطأ غير متوقع — حاول مجدداً.', 'Something unexpected went wrong. Please try again.');
      setPayErr(msg); setPaying(false); onError(msg);
    } else {
      onSuccess();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* security bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: AS, border: `1px solid ${AL}`, borderRadius: 12, padding: '12px 14px' }}>
        <Lock size={15} color={ACC} style={{ flexShrink: 0 }} />
        <div>
          <div style={{ fontFamily: F, fontWeight: 700, fontSize: 13.5, color: OFF }}>{tr('دفع آمن عبر Stripe', 'Secure payment via Stripe')}</div>
          <div style={{ fontFamily: F, fontSize: 12, color: MUT }}>{tr('بياناتك مشفَّرة ولا تمرّ بخوادمنا إطلاقاً', 'Your details are encrypted and never touch our servers')}</div>
        </div>
      </div>

      {/* stripe element area */}
      <div style={{ minHeight: 160 }}>
        <PaymentElement onReady={() => setReady(true)} options={{ layout: 'tabs' }} />
      </div>

      {payErr && (
        <div style={{ display: 'flex', gap: 9, background: 'rgba(248,113,113,.08)', border: '1px solid rgba(248,113,113,.25)', borderRadius: 10, padding: '10px 14px' }}>
          <AlertCircle size={16} {...ic(ERR, { flexShrink: 0, marginTop: 1 })} />
          <span style={{ fontFamily: F, fontSize: 13.5, color: ERR }}>{payErr}</span>
        </div>
      )}

      {/* pay button */}
      <button
        onClick={handlePay}
        disabled={paying || !ready}
        style={{
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          width: '100%', background: (paying || !ready) ? 'var(--pm-gold-off)' : GLD, color: '#0F1A2E',
          fontFamily: FP, fontWeight: 800, fontSize: 16, padding: '15px 24px',
          borderRadius: 14, border: 'none', cursor: (paying || !ready) ? 'not-allowed' : 'pointer',
          boxShadow: (paying || !ready) ? 'none' : '0 8px 24px rgba(255,193,7,.28)',
          transition: 'all .2s',
        }}
      >
        <Lock size={15} />
        {paying ? tr('جاري المعالجة...', 'Processing...') : tr(`ادفع ${chargeLabel} وثبّت مقعدك`, `Pay ${chargeLabel} and lock in your seat`)}
      </button>

      {/* back button */}
      <button
        onClick={onBack}
        disabled={paying}
        style={{
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          width: '100%', background: 'transparent', color: MUT,
          fontFamily: F, fontWeight: 600, fontSize: 13.5, padding: '10px 16px',
          borderRadius: 10, border: `1px solid ${CBR}`, cursor: paying ? 'not-allowed' : 'pointer',
          transition: 'all .2s',
        }}
      >
        {tr('← العودة وتعديل البيانات', '← Back to edit your details')}
      </button>

      {/* assurances */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        {[
          tr('يصلك تأكيد التسجيل فور الدفع على بريدك', 'Your enrolment confirmation lands in your inbox right after payment'),
          tr('مقعدك محجوز لك وحدك', 'Your seat is reserved just for you'),
        ].map(line => (
          <div key={line} style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: F, fontSize: 12.5, color: LT }}>
            <CheckCircle2 size={13} color={ACC} style={{ flexShrink: 0 }} /> {line}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── main modal ────────────────────────────────────── */
export default function PaymentModal({
  isOpen, onClose,
  courseSlug, courseTitle,
  cohortIdOnsite: cohortIdOnsiteProp, cohortIdLive: cohortIdLiveProp,
  cohortStartAr: cohortStartArProp, cohortDays: cohortDaysProp, cohortTimeAr: cohortTimeArProp, cohortTrainer: cohortTrainerProp,
  cohortStartISOOnsite: cohortStartISOOnsiteProp, cohortStartISOLive: cohortStartISOLiveProp,
  priceJOD, priceUSD,
  initialMode = 'onsite',
  initialPlan = 'deposit',
  cohorts,
}: PaymentModalProps) {
  const { tr, isEn, dir } = useLang();
  const { isLight } = useTheme();
  const voiceMasterclassUSD = courseSlug === 'masar-soti';
  const vm = voiceMasterclassAmounts(priceUSD);
  const [step, setStep]         = useState<Step>('form');
  const [form, setForm]         = useState<FormState>({
    firstName: '', lastName: '', dialCode: '+962', phoneNumber: '',
    email: '', country: 'الأردن', city: '', mode: initialMode, plan: initialPlan,
  });
  // Cohort details follow the mode chosen inside the modal (masterclasses pass one per mode).
  const modeCohort = cohorts ? cohorts[form.mode] : undefined;
  const cohortIdOnsite = cohorts ? (cohorts.onsite?.id ?? null) : cohortIdOnsiteProp;
  const cohortIdLive = cohorts ? (cohorts.live?.id ?? null) : cohortIdLiveProp;
  const cohortStartAr = modeCohort?.startAr ?? cohortStartArProp;
  const cohortDays = modeCohort?.days ?? cohortDaysProp;
  const cohortTimeAr = modeCohort?.timeAr ?? cohortTimeArProp;
  const cohortTrainer = modeCohort?.trainer ?? cohortTrainerProp;
  const cohortStartISOOnsite = cohorts ? cohorts.onsite?.startISO : cohortStartISOOnsiteProp;
  const cohortStartISOLive = cohorts ? cohorts.live?.startISO : cohortStartISOLiveProp;
  const modeOpen = (m: 'onsite' | 'live') => !cohorts || Boolean(cohorts[m]);
  // Display-only start date: English reads the ISO date when we have one; the Arabic text is still what's sent to the server.
  const startLabel = (ar: string, iso?: string) => {
    if (!isEn || !iso) return ar;
    const d = new Date(`${iso}T12:00:00`);
    return isNaN(d.getTime()) ? ar : d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  };
  const cohortStartLabel = startLabel(cohortStartAr, form.mode === 'live' ? cohortStartISOLive : cohortStartISOOnsite);
  const [loading, setLoading]   = useState(false);
  const [formErr, setFormErr]   = useState<string | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);

  // ── Discount ───────────────────────────────────────────
  const [discountInput,    setDiscountInput]    = useState('');
  const [discountCode,     setDiscountCode]     = useState('');
  const [discountLabel,    setDiscountLabel]    = useState('');
  const [discountChecking, setDiscountChecking] = useState(false);
  const [discountErr,      setDiscountErr]      = useState('');
  const [discountedTotalUSD, setDiscountedTotalUSD] = useState<number | null>(null);
  const [discountedTotalJOD, setDiscountedTotalJOD] = useState<number | null>(null);
  const [piId, setPiId]         = useState<string | null>(null);
  const [orderId, setOrderId]   = useState<string | null>(null);
  const [paidAmount, setPaidAmount]   = useState<number>(0);
  const [paidCurrency, setPaidCurrency] = useState<string>('JOD');
  const [remaining, setRemaining]     = useState<number>(0);
  // Currency is shared with the Navbar via CurrencyContext (persisted to localStorage there).
  const { currency: displayCurrency, setCurrency: setDisplayCurrency } = useCurrency();
  const { rates: liveRates } = useExchangeRates();

  /* reset on open */
  useEffect(() => {
    if (!isOpen) return;
    const params = new URLSearchParams(window.location.search);
    const retPi  = params.get('payment_intent');
    const retSt  = params.get('redirect_status');
    if (retPi && retSt === 'succeeded') {
      setPiId(retPi); setStep('polling'); pollOrder(retPi);
    } else {
      setStep('form'); setClientSecret(null); setPiId(null);
      setOrderId(null); setFormErr(null); setLoading(false);
      setForm(f => ({ ...f, mode: initialMode, plan: initialPlan }));
      // reset discount
      setDiscountInput(''); setDiscountCode(''); setDiscountLabel('');
      setDiscountErr(''); setDiscountedTotalUSD(null); setDiscountedTotalJOD(null);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  /* lock body scroll */
  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  const pollOrder = useCallback(async (piId: string) => {
    setStep('polling');
    try {
      for (let i = 0; i < 18; i++) {
        await new Promise(r => setTimeout(r, 1500));
        const res  = await fetch(`/api/checkout/pi-status?pi_id=${encodeURIComponent(piId)}`);
        if (!res.ok) continue;
        const data = await res.json() as {
          status: string;
          order?: { id: string; paidJOD: number; remainingJOD: number; totalUSD: number; mode: string; plan: string };
        };
        if (data.status === 'paid_full' || data.status === 'deposit_paid') {
          if (data.order) {
            setOrderId(data.order.id);
            // Recover the exact mode from the confirmed order so the success screen
            // (including the Google Calendar link) reflects the actual enrolment.
            if (data.order.mode === 'live' || data.order.mode === 'onsite') {
              setForm(f => ({ ...f, mode: data.order!.mode as 'onsite' | 'live' }));
            }
            if (voiceMasterclassUSD) {
              const paid = data.order.plan === 'deposit' ? vm.deposit : vm.full;
              setPaidAmount(paid); setPaidCurrency('USD'); setRemaining(data.order.plan === 'deposit' ? 500 : 0);
            }
            else if (data.order.mode === 'live') { setPaidAmount(data.order.totalUSD); setPaidCurrency('USD'); setRemaining(0); }
            else { setPaidAmount(data.order.paidJOD); setPaidCurrency('JOD'); setRemaining(data.order.remainingJOD); }
          }
          setStep('success'); return;
        }
        if (data.status === 'failed' || data.status === 'refunded') { setStep('error'); return; }
      }
      setStep('pending');
    } catch { setStep('pending'); }
  }, []);

  // Effective prices after discount
  const effectivePriceUSD = discountedTotalUSD ?? priceUSD;
  const effectivePriceJOD = discountedTotalJOD ?? priceJOD;

  const applyDiscountCode = async () => {
    const code = discountInput.trim().toUpperCase();
    if (!code) return;
    setDiscountChecking(true); setDiscountErr('');
    try {
      const res = await fetch('/api/checkout/validate-discount', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, courseSlug, mode: form.mode }),
      });
      const data = await res.json() as { ok?: boolean; totalUSD?: number; totalJOD?: number; label?: string; error?: string };
      if (!res.ok || !data.ok) {
        setDiscountErr(data.error ?? tr('الكود غير صالح', 'This code isn’t valid'));
        setDiscountCode(''); setDiscountLabel('');
        setDiscountedTotalUSD(null); setDiscountedTotalJOD(null);
      } else {
        setDiscountCode(code);
        setDiscountedTotalUSD(data.totalUSD ?? null);
        setDiscountedTotalJOD(data.totalJOD ?? null);
        setDiscountLabel(data.label ?? '');
        setDiscountErr('');
      }
    } catch {
      setDiscountErr(tr('تعذّر التحقق من الكود', 'We couldn’t check this code'));
    }
    setDiscountChecking(false);
  };

  const removeDiscount = () => {
    setDiscountCode(''); setDiscountLabel(''); setDiscountErr('');
    setDiscountedTotalUSD(null); setDiscountedTotalJOD(null); setDiscountInput('');
  };

  const handleFormSubmit = async () => {
    const fullPhone = (form.dialCode + form.phoneNumber.trim()).replace(/\s+/g, '');
    if (!form.firstName.trim()) { setFormErr(tr('اكتب اسمك', 'Please enter your name')); return; }
    const [firstName, ...restName] = form.firstName.trim().split(/\s+/);
    if (!form.phoneNumber.trim()) { setFormErr(tr('رقم الجوال إلزامي', 'Mobile number is required')); return; }
    if (!form.email.trim()) { setFormErr(tr('البريد الإلكتروني إلزامي', 'Email is required')); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) { setFormErr(tr('البريد الإلكتروني غير صحيح', 'That email address doesn’t look right')); return; }
    const cohortId = form.mode === 'onsite' ? cohortIdOnsite : cohortIdLive;
    if (!cohortId) { setFormErr(tr('لا توجد دفعة مفتوحة لهذا النمط حالياً. اختر النمط الآخر أو راسلنا على واتساب.', 'There’s no open cohort for this format right now. Choose the other format or message us on WhatsApp.')); return; }
    setFormErr(null); setLoading(true);
    try {
      const res = await fetch('/api/checkout/payment-intent', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cohortId, courseSlug, mode: form.mode,
          plan: form.plan,
          cohortStartAr, cohortDays, cohortTimeAr, cohortTrainer,
          cohortPlatform: form.mode === 'onsite' ? 'استوديو كاسيت' : 'Google Meet',
          customer: {
            firstName, lastName: restName.join(' ') || undefined,
            phone: fullPhone, email: form.email.trim(), country: form.country || 'الأردن',
            city: form.city.trim() || undefined,
          },
          ...(discountCode ? { discountCode } : {}),
        }),
      });
      const data = await res.json() as { clientSecret?: string; paymentIntentId?: string; orderId?: string; error?: string; message?: string };
      if (!res.ok || !data.clientSecret) { setFormErr((data.error === 'CAP_REACHED' ? data.message : data.error) ?? tr('حدث خطأ — حاول مجدداً', 'Something went wrong. Please try again.')); setLoading(false); return; }
      setClientSecret(data.clientSecret);
      setPiId(data.paymentIntentId ?? null);
      setOrderId(data.orderId ?? null);
      // Use effective (discounted) amounts for success screen
      if (voiceMasterclassUSD) { setPaidAmount(form.plan === 'deposit' ? vm.deposit : vm.full); setPaidCurrency('USD'); setRemaining(form.plan === 'deposit' ? vm.remaining : 0); }
      else if (form.mode === 'live' && form.plan === 'deposit') { setPaidAmount(DEPOSIT_USD); setPaidCurrency('USD'); setRemaining(effectivePriceUSD - DEPOSIT_USD); }
      else if (form.mode === 'live') { setPaidAmount(effectivePriceUSD); setPaidCurrency('USD'); setRemaining(0); }
      else if (form.plan === 'deposit') { setPaidAmount(DEPOSIT_JOD); setPaidCurrency('JOD'); setRemaining(effectivePriceJOD - DEPOSIT_JOD); }
      else { setPaidAmount(effectivePriceJOD); setPaidCurrency('JOD'); setRemaining(0); }
      setStep('payment');
    } catch {
      setFormErr(tr('تعذّر الاتصال بالخادم — تحقق من اتصالك وحاول مجدداً', 'We couldn’t reach the server. Check your connection and try again.'));
    }
    setLoading(false);
  };

  const handlePaySuccess = useCallback(() => { if (piId) pollOrder(piId); }, [piId, pollOrder]);
  const handleBack = useCallback(() => { setStep('form'); setClientSecret(null); }, []);

  // Stripe renders in an iframe: it needs literal colours, so pick them per theme (dark = original values).
  const stripeAppearance = isLight
    ? {
        theme: 'stripe' as const,
        variables: { colorPrimary: '#17796B', colorBackground: '#FFFFFF', colorText: '#18202F', colorDanger: '#C2453C', fontFamily: 'var(--font-ar)', borderRadius: '12px', spacingUnit: '4px' },
      }
    : {
        theme: 'night' as const,
        variables: { colorPrimary: ACC, colorBackground: '#1A2535', colorText: '#FFFFFF', colorDanger: '#C2453C', fontFamily: 'var(--font-ar)', borderRadius: '12px', spacingUnit: '4px' },
      };

  if (!isOpen) return null;

  const isOnsite = form.mode === 'onsite';

  return (
    <>
      {/* overlay: backdrop + centering container */}
      <div
        className="ka-modal-overlay"
        onClick={onClose}
        dir={dir}
        style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          background: 'rgba(0,0,0,0.80)', backdropFilter: 'blur(6px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: 20,
        }}
      >
        {/* card */}
        <div
          className="ka-modal-card"
          onClick={e => e.stopPropagation()}
          style={{
            background: BG, border: `1px solid ${CBR}`, borderRadius: 20,
            width: '100%', maxWidth: 520, maxHeight: '85vh',
            display: 'flex', flexDirection: 'column',
            boxShadow: '0 40px 100px rgb(var(--k-shadow) / 0.75)',
            overflow: 'hidden',
          }}
        >
          {/* fixed header */}
          <div style={{
            flexShrink: 0, background: BG, borderBottom: `1px solid ${CBR}`,
            padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 34, height: 34, borderRadius: 10, background: AS, border: `1px solid ${AL}`, display: 'grid', placeContent: 'center', flexShrink: 0 }}>
                <Lock size={15} color={ACC} />
              </div>
              <div>
                <div style={{ fontFamily: FP, fontSize: 14.5, fontWeight: 800, color: OFF }}>{tr('حجز مقعد في الماستركلاس', 'Book your Masterclass seat')}</div>
                <div style={{ fontFamily: F, fontSize: 11.5, color: MUT, marginTop: 1 }}>{tr('دفع آمن عبر Stripe', 'Secure payment via Stripe')}</div>
              </div>
            </div>
            <button onClick={onClose} style={{ background: 'rgb(var(--k-w) / .06)', border: `1px solid ${CBR}`, cursor: 'pointer', color: MUT, padding: 7, borderRadius: 9, display: 'flex', flexShrink: 0, transition: 'background .2s' }} aria-label={tr('إغلاق', 'Close')}>
              <X size={18} />
            </button>
          </div>

          {/* scrollable body — thin scrollbar */}
          <div className="ka-modal-body" style={{ flex: 1, overflowY: 'auto', padding: '22px 20px 28px' }}>

            {(step === 'form' || step === 'payment' || step === 'success') && <Stepper step={step} />}

            {/* ── STEP 1: FORM ── */}
            {step === 'form' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

                {/* ① أسلوب التعلّم */}
                <div>
                  <SectionLabel>{tr('① أسلوب التعلّم', '① How you’ll learn')}</SectionLabel>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {/* حضوري */}
                    <ModeCard
                      selected={form.mode === 'onsite'}
                      accent={HNY}
                      accentBg={HS}
                      accentBorder={HL}
                      onClick={() => { if (modeOpen('onsite')) setForm(f => ({ ...f, mode: 'onsite' })); }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                        <MapPin size={13} {...ic(form.mode === 'onsite' ? HNY : MUT)} strokeWidth={2.2} />
                        <span style={{ fontFamily: F, fontSize: 14.5, fontWeight: 800, color: form.mode === 'onsite' ? OFF : LT }}>{tr('حضوري', 'In-person')}</span>
                      </div>
                      <div style={{ fontFamily: F, fontSize: 11.5, color: MUT, marginTop: 2 }}>{tr('استوديو كاسيت · عمّان', 'Kaseet Studio · Amman')} · {modeOpen('onsite') ? startLabel(cohorts?.onsite?.startAr ?? cohortStartArProp, cohorts ? cohorts.onsite?.startISO : cohortStartISOOnsiteProp) : tr('الموعد القادم يُعلن قريباً', 'Next date announced soon')}</div>
                      <div slot="price" style={{ fontFamily: FP, fontSize: 20, fontWeight: 700, color: form.mode === 'onsite' ? HNYT : LT, lineHeight: 1 }}>{voiceMasterclassUSD ? priceUSD : priceJOD}<span style={{ fontFamily: F, fontSize: 11, color: MUT, display: 'block' }}>{voiceMasterclassUSD ? 'USD' : 'JOD'}</span></div>
                    </ModeCard>

                    {/* مباشر تفاعلي */}
                    <ModeCard
                      selected={form.mode === 'live'}
                      accent={CYN}
                      accentBg={CS}
                      accentBorder={CL}
                      onClick={() => { if (modeOpen('live')) setForm(f => ({ ...f, mode: 'live', plan: 'deposit' })); }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                        <Wifi size={13} {...ic(form.mode === 'live' ? CYN : MUT)} strokeWidth={2.2} />
                        <span style={{ fontFamily: F, fontSize: 14.5, fontWeight: 800, color: form.mode === 'live' ? OFF : LT }}>{tr('أونلاين مباشر', 'Live online')}</span>
                      </div>
                      <div style={{ fontFamily: F, fontSize: 11.5, color: MUT, marginTop: 2 }}>{tr('أونلاين مباشر من أي مكان', 'Join from anywhere')} · {modeOpen('live') ? startLabel(cohorts?.live?.startAr ?? cohortStartArProp, cohorts ? cohorts.live?.startISO : cohortStartISOLiveProp) : tr('الموعد القادم يُعلن قريباً', 'Next date announced soon')}</div>
                      <div slot="price" style={{ fontFamily: FP, fontSize: 20, fontWeight: 700, color: form.mode === 'live' ? CYN : LT, lineHeight: 1 }}>${priceUSD}<span style={{ fontFamily: F, fontSize: 11, color: MUT, display: 'block' }}>USD</span></div>
                    </ModeCard>
                  </div>
                </div>

                {/* ② خطّة الدفع — تظهر للحضوري والمباشر */}
                <div>
                  <SectionLabel>{tr('② خطّة الدفع', '② Payment plan')}</SectionLabel>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <PlanCard selected={form.plan === 'deposit'} onClick={() => setForm(f => ({ ...f, plan: 'deposit' }))}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                        <span style={{ fontFamily: F, fontSize: 14.5, fontWeight: 800, color: form.plan === 'deposit' ? OFF : LT }}>{tr('تقسيط مريح', 'Easy instalments')}</span>
                        <span style={{ fontFamily: F, fontSize: 10.5, fontWeight: 700, background: ACC, color: '#0F1A2E', padding: '2px 8px', borderRadius: 999 }}>{tr('موصى به', 'Recommended')}</span>
                      </div>
                      <div style={{ fontFamily: F, fontSize: 13, color: LT, lineHeight: 1.7 }}>
                        {isEn
                          ? (voiceMasterclassUSD ? <>Pay <strong style={{ color: GLDT }}>$250</strong> now · the remaining $500 in two instalments</> : isOnsite
                            ? <>Pay <strong style={{ color: GLDT }}>{DEPOSIT_JOD} JOD</strong> now · the remaining {priceJOD - DEPOSIT_JOD} JOD in two instalments</>
                            : <>Pay <strong style={{ color: GLDT }}>${DEPOSIT_USD}</strong> now · the remaining ${priceUSD - DEPOSIT_USD} in two instalments</>)
                          : (voiceMasterclassUSD ? <>ادفع <strong style={{ color: GLDT }}>250$</strong> الآن · والباقي 500$ على دفعتين</> : isOnsite
                            ? <>ادفع <strong style={{ color: GLDT }}>{DEPOSIT_JOD} ديناراً</strong> الآن · والباقي {priceJOD - DEPOSIT_JOD} على دفعتين</>
                            : <>ادفع <strong style={{ color: GLDT }}>${DEPOSIT_USD}</strong> الآن · والباقي ${priceUSD - DEPOSIT_USD} على دفعتين</>)}
                      </div>
                      <div style={{ display: 'flex', gap: 12, marginTop: 6, flexWrap: 'wrap' }}>
                        {[tr('بلا فوائد', 'No interest'), tr('بلا رسوم إضافية', 'No extra fees')].map(t => (
                          <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 4, fontFamily: F, fontSize: 11.5, color: MUT }}>
                            <CheckCircle2 size={11} {...ic(GRN)} /> {t}
                          </div>
                        ))}
                      </div>
                    </PlanCard>

                    <PlanCard selected={form.plan === 'full'} onClick={() => setForm(f => ({ ...f, plan: 'full' }))}>
                      <div style={{ fontFamily: F, fontSize: 14.5, fontWeight: 800, color: form.plan === 'full' ? OFF : LT }}>{tr('دفعة واحدة', 'One payment')}</div>
                      <div style={{ fontFamily: F, fontSize: 12.5, color: MUT, marginTop: 2 }}>
                        {voiceMasterclassUSD ? tr('ادفع كاملاً 700$ ووفّر 50$', 'Pay $700 in full and save $50') : isOnsite ? tr(`${priceJOD} دينار كاملة`, `${priceJOD} JOD in full`) : tr(`$${priceUSD} دولار كاملاً`, `$${priceUSD} in full`)}
                      </div>
                    </PlanCard>
                  </div>
                </div>

                {/* بياناتك */}
                <div>
                  <SectionLabel>{tr('③ بياناتك', '③ Your details')}</SectionLabel>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <Field icon={<User size={15} />} placeholder={tr('الاسم الكامل', 'Full name')} value={form.firstName} onChange={v => setForm(f => ({ ...f, firstName: v }))} required />
                    <PhoneField
                      dialCode={form.dialCode}
                      phoneNumber={form.phoneNumber}
                      onDialChange={v => {
                        const c = COUNTRIES.find(x => x.dial === v);
                        setForm(f => ({ ...f, dialCode: v, country: c?.name ?? f.country }));
                      }}
                      onNumberChange={v => setForm(f => ({ ...f, phoneNumber: v }))}
                    />
                    <Field icon={<Mail size={15} />} placeholder={tr('البريد الإلكتروني', 'Email')} value={form.email} onChange={v => setForm(f => ({ ...f, email: v }))} type="email" inputDir="ltr" required />
                  </div>
                </div>

                {/* ملخص + خطأ + زر */}
                <OrderSummary voiceMasterclassUSD={voiceMasterclassUSD} courseTitle={courseTitle} mode={form.mode} cohortStartAr={cohortStartLabel} cohortDays={cohortDays} priceJOD={effectivePriceJOD} priceUSD={effectivePriceUSD} plan={form.plan} displayCurrency={displayCurrency} onCurrencyChange={setDisplayCurrency} liveRates={liveRates} />

                {/* ④ كود الخصم */}
                <div hidden={voiceMasterclassUSD}>
                  <div style={{ fontFamily: F, fontSize: 13, fontWeight: 700, color: MUT, marginBottom: 8 }}>{tr('④ كود الخصم (اختياري)', '④ Discount code (optional)')}</div>
                  {discountCode ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(74,222,128,0.08)', border: '1px solid rgba(74,222,128,0.28)', borderRadius: 12, padding: '11px 14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <CheckCircle2 size={15} {...ic(GRN, { flexShrink: 0 })} />
                        <div>
                          <span style={{ fontFamily: F, fontSize: 13.5, fontWeight: 800, color: OFF }}>{discountCode}</span>
                          {discountLabel && <span style={{ display: 'block', fontFamily: F, fontSize: 12, color: GRN }}>{discountLabel}</span>}
                        </div>
                      </div>
                      <button onClick={removeDiscount} aria-label={tr('إزالة كود الخصم', 'Remove discount code')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: MUT, padding: 4, display: 'flex' }}>
                        <X size={15} />
                      </button>
                    </div>
                  ) : (
                    <div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <div style={{ position: 'relative', flex: 1 }}>
                          <input
                            value={discountInput}
                            onChange={e => { setDiscountInput(e.target.value.toUpperCase()); setDiscountErr(''); }}
                            onKeyDown={e => e.key === 'Enter' && applyDiscountCode()}
                            placeholder={tr('أدخل كود الخصم', 'Enter discount code')}
                            dir="ltr"
                            style={{ width: '100%', background: CARD2, border: `1.5px solid ${discountErr ? 'rgba(248,113,113,.5)' : CBR}`, borderRadius: 12, outline: 'none', fontFamily: F, fontSize: 14, color: OFF, padding: '11px 14px', boxSizing: 'border-box', letterSpacing: 1 }}
                          />
                        </div>
                        <button
                          onClick={applyDiscountCode}
                          disabled={discountChecking || !discountInput.trim()}
                          style={{ padding: '11px 18px', background: discountChecking || !discountInput.trim() ? 'rgb(var(--k-w) / 0.06)' : GLD, color: discountChecking || !discountInput.trim() ? MUT : '#0F1A2E', border: 'none', borderRadius: 12, fontFamily: F, fontWeight: 700, fontSize: 14, cursor: discountChecking || !discountInput.trim() ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap', flexShrink: 0, transition: 'all .2s' }}
                        >
                          {discountChecking ? '…' : tr('تطبيق', 'Apply')}
                        </button>
                      </div>
                      {discountErr && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: F, fontSize: 12.5, color: ERR, marginTop: 6 }}>
                          <AlertCircle size={13} {...ic(ERR, { flexShrink: 0 })} />{discountErr}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {formErr && (
                  <div style={{ display: 'flex', gap: 10, background: 'rgba(248,113,113,.08)', border: '1px solid rgba(248,113,113,.28)', borderRadius: 12, padding: '12px 14px' }}>
                    <AlertCircle size={18} {...ic(ERR, { flexShrink: 0, marginTop: 1 })} />
                    <span style={{ fontFamily: F, fontSize: 13.5, color: ERR, lineHeight: 1.5 }}>{formErr}</span>
                  </div>
                )}

                <div>
                  <button
                    onClick={handleFormSubmit}
                    disabled={loading}
                    style={{
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 9,
                      width: '100%', background: loading ? 'var(--pm-gold-off)' : GLD, color: '#0F1A2E',
                      fontFamily: FP, fontWeight: 800, fontSize: 16, padding: '15px 24px',
                      borderRadius: 14, border: 'none', cursor: loading ? 'not-allowed' : 'pointer',
                      boxShadow: loading ? 'none' : '0 8px 26px rgba(255,193,7,.30)', transition: 'all .2s',
                    }}
                  >
                    <Lock size={15} />
                    {loading ? tr('جاري التحضير...', 'Getting things ready...') : tr('متابعة للدفع', 'Continue to payment')}
                  </button>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
                    <span style={{ fontFamily: F, fontSize: 11, color: MUT, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Lock size={10} {...ic(MUT)} /> {tr('مشفّر 100% عبر Stripe', '100% encrypted via Stripe')}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <svg width="30" height="10" viewBox="0 0 48 16"><rect width="48" height="16" rx="3" fill="#1A1F71"/><text x="50%" y="12" textAnchor="middle" fontFamily="Arial" fontWeight="bold" fontSize="11" fill="#fff">VISA</text></svg>
                      <svg width="20" height="13" viewBox="0 0 34 22"><circle cx="12" cy="11" r="11" fill="#EB001B"/><circle cx="22" cy="11" r="11" fill="#F79E1B"/><path d="M17 4.3a11 11 0 0 1 0 13.4A11 11 0 0 1 17 4.3z" fill="#FF5F00"/></svg>
                      <svg width="34" height="12" viewBox="0 0 50 20"><rect width="50" height="20" rx="4" fill="#000"/><text x="50%" y="14.5" textAnchor="middle" fontFamily="'-apple-system',sans-serif" fontWeight="600" fontSize="10" fill="#fff">Apple Pay</text></svg>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── STEP 2: STRIPE ── */}
            {step === 'payment' && clientSecret && (
              <Elements stripe={getStripePromise()} options={{ clientSecret, locale: isEn ? 'en' : 'ar', appearance: stripeAppearance }}>
                <StripePaymentForm voiceMasterclassUSD={voiceMasterclassUSD} priceJOD={priceJOD} priceUSD={priceUSD} plan={form.plan} mode={form.mode} onSuccess={handlePaySuccess} onError={() => setStep('error')} onBack={handleBack} />
              </Elements>
            )}

            {/* ── POLLING ── */}
            {(step === 'polling' || (step === 'payment' && !clientSecret)) && (
              <div style={{ textAlign: 'center', padding: '48px 0' }}>
                <div style={{ width: 46, height: 46, borderRadius: '50%', border: `3px solid ${CBR}`, borderTopColor: ACC, margin: '0 auto 18px', animation: 'spin 1s linear infinite' }} />
                <div style={{ fontFamily: F, fontSize: 15, fontWeight: 700, color: OFF }}>{tr('جاري تأكيد الدفع…', 'Confirming your payment…')}</div>
                <div style={{ fontFamily: F, fontSize: 13, color: MUT, marginTop: 6 }}>{tr('قد يستغرق لحظة — لا تغلق هذه النافذة', 'This may take a moment. Please keep this window open.')}</div>
              </div>
            )}

            {/* ── SUCCESS ── */}
            {step === 'success' && (
              <div style={{ textAlign: 'center', padding: '12px 0' }}>
                <div style={{ width: 68, height: 68, borderRadius: '50%', background: 'rgba(74,222,128,.10)', border: `2px solid rgba(74,222,128,.35)`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                  <CheckCircle2 size={30} {...ic(GRN)} strokeWidth={2} />
                </div>
                <div style={{ fontFamily: FP, fontSize: 22, fontWeight: 800, color: OFF, marginBottom: 4 }}>{tr('تمّ تثبيت مقعدك! 🎉', 'Your seat is locked in! 🎉')}</div>
                <div style={{ fontFamily: F, fontSize: 14, color: MUT, marginBottom: 22 }}>{tr('مرحباً بك في ماستركلاس كاسيت', 'Welcome to the Kaseet Masterclass')}</div>
                {orderId && <div style={{ fontFamily: F, fontSize: 12.5, color: MUT, marginBottom: 18 }}>{tr('رقم الطلب:', 'Order no.:')} <span style={{ color: ACCT, fontWeight: 700 }}>{orderId}</span></div>}
                <div style={{ background: CARD, border: `1px solid ${CBR}`, borderRadius: 14, padding: '16px 18px', textAlign: 'start', marginBottom: 18 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                    {[
                      { icon: <CalendarDays size={14} color={ACC} />, text: tr(`يبدأ ${cohortStartAr} · ${cohortDays} · ${cohortTimeAr}`, `Starts ${cohortStartLabel} · ${cohortDays} · ${cohortTimeAr}`) },
                      { icon: <User size={14} color={ACC} />, text: tr(`المدرّب: ${cohortTrainer}`, `Trainer: ${cohortTrainer}`) },
                      ...(paidAmount > 0 ? [{ icon: <CheckCircle2 size={14} {...ic(GRN)} />, text: tr(`المدفوع: ${paidAmount} ${paidCurrency}${remaining > 0 ? ` · المتبقّي: ${remaining} JOD` : ''}`, `Paid: ${paidAmount} ${paidCurrency}${remaining > 0 ? ` · Remaining: ${remaining} JOD` : ''}`) }] : []),
                    ].map(({ icon, text }) => (
                      <div key={text} style={{ display: 'flex', alignItems: 'center', gap: 9, fontFamily: F, fontSize: 13.5, color: LT }}>{icon} {text}</div>
                    ))}
                  </div>
                </div>
                <div style={{ fontFamily: F, fontSize: 13, color: MUT, lineHeight: 1.8, marginBottom: 22 }}>
                  {tr(<>📧 أرسلنا إيصال الدفع وتفاصيل التسجيل إلى بريدك.<br />لم يصلك؟ تفقّد مجلد الرسائل غير المرغوب فيها.</>,
                      <>📧 We’ve emailed your payment receipt and enrolment details.<br />Can’t find it? Check your spam folder.</>)}
                </div>
                {/* Calendar buttons */}
                {(() => {
                  const calTitle    = tr(`كاسيت أكاديمي — ${courseTitle}`, `Kaseet Academy — ${courseTitle}`);
                  const calDetails  = tr(`دورة ${courseTitle} · ${cohortDays} · ${cohortTimeAr}\nالمدرّب: ${cohortTrainer}\nكاسيت أكاديمي — kaseet.com`, `Course: ${courseTitle} · ${cohortDays} · ${cohortTimeAr}\nTrainer: ${cohortTrainer}\nKaseet Academy — kaseet.com`);
                  const calLocation = form.mode === 'onsite' ? tr('استوديو كاسيت، شارع باريس، عمّان', 'Kaseet Studio, Paris Street, Amman') : tr('Google Meet (الرابط يُرسَل عبر البريد)', 'Google Meet (link sent by email)');
                  const calISO      = form.mode === 'live' ? cohortStartISOLive : cohortStartISOOnsite;
                  const calArgs     = { title: calTitle, cohortStartAr, cohortTimeAr, cohortDays, details: calDetails, location: calLocation, cohortStartISO: calISO };

                  const btnBase: CSSProperties = {
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                    fontFamily: F, fontSize: 13, fontWeight: 700,
                    borderRadius: 10, padding: '9px 14px',
                    textDecoration: 'none', cursor: 'pointer', flex: '1 1 0', minWidth: 0,
                    border: '1px solid',
                  };

                  return (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 14 }}>
                      {/* Google Calendar */}
                      <a
                        href={buildGCalUrl(calArgs)}
                        target="_blank" rel="noopener noreferrer"
                        style={{ ...btnBase, color: '#4285F4', background: 'rgba(66,133,244,0.08)', borderColor: 'rgba(66,133,244,0.28)' }}
                      >
                        {/* Google "G" icon */}
                        <svg width="14" height="14" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
                          <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
                          <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/>
                          <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
                        </svg>
                        Google
                      </a>

                      {/* Apple Calendar — .ics download */}
                      <a
                        href={buildIcsDataUri(calArgs)}
                        download="kaseet-masterclass.ics"
                        style={{ ...btnBase, color: OFF, background: 'rgb(var(--k-w) / 0.06)', borderColor: 'rgb(var(--k-w) / 0.18)' }}
                      >
                        {/* Apple icon */}
                        <svg width="13" height="14" viewBox="0 0 814 1000" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                          <path d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76 0-103.7 40.8-165.9 40.8s-105-57.8-155.5-127.4C46 790.9 0 663.3 0 541.8c0-207.1 134.5-316.7 267.3-316.7 100.6 0 184.7 66.8 246.3 66.8 59.2 0 152.4-70.8 269.7-70.8zm-137.8-127.4c45.4-55.1 74.8-131.4 74.8-207.7 0-10.3-.6-20.7-2.6-29.7-70.8 2.6-154.9 47.4-206.1 110.7-40.2 48.7-76 125-76 202.6 0 11.6 2 23.2 2.6 27.1 4.5.6 11.6 1.9 18.7 1.9 64.1 0 142.8-42.8 188.6-104.9z"/>
                        </svg>
                        Apple
                      </a>

                      {/* Outlook Web */}
                      <a
                        href={buildOutlookUrl(calArgs)}
                        target="_blank" rel="noopener noreferrer"
                        style={{ ...btnBase, color: '#0078D4', background: 'rgba(0,120,212,0.08)', borderColor: 'rgba(0,120,212,0.28)' }}
                      >
                        {/* Outlook icon */}
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <rect x="1" y="4" width="14" height="16" rx="2" fill="#0078D4"/>
                          <rect x="7" y="9" width="4" height="4" rx="1" fill="white"/>
                          <path d="M15 8h7v3l-3.5 2.5L15 11V8z" fill="#0078D4"/>
                          <rect x="15" y="11" width="7" height="9" rx="1" fill="#0078D4" opacity="0.7"/>
                          <path d="M15 11l3.5 2.5L22 11" stroke="white" strokeWidth="1" fill="none"/>
                        </svg>
                        Outlook
                      </a>
                    </div>
                  );
                })()}

                <button onClick={onClose} style={{ fontFamily: F, fontSize: 14, fontWeight: 700, color: ACCT, background: AS, border: `1px solid ${AL}`, borderRadius: 10, padding: '10px 32px', cursor: 'pointer' }}>{tr('إغلاق', 'Close')}</button>
              </div>
            )}

            {/* ── PENDING ── */}
            {step === 'pending' && (
              <div style={{ textAlign: 'center', padding: '32px 0' }}>
                <div style={{ width: 68, height: 68, borderRadius: '50%', background: AS, border: `2px solid ${AL}`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                  <ShieldCheck size={30} color={ACC} />
                </div>
                <div style={{ fontFamily: FP, fontSize: 19, fontWeight: 800, color: OFF, marginBottom: 8 }}>{tr('الدفع قيد المعالجة', 'Payment processing')}</div>
                <div style={{ fontFamily: F, fontSize: 13.5, color: LT, lineHeight: 1.85, maxWidth: 340, marginInline: 'auto', marginBottom: 20 }}>
                  {tr('تلقّينا طلبك — سنُرسل إليك إيصال التسجيل فور تأكيد الدفع. عادةً لا يتجاوز ذلك دقيقة واحدة.', 'We’ve received your order and will send your enrolment receipt as soon as the payment is confirmed. This usually takes under a minute.')}
                </div>
                {orderId && <div style={{ fontFamily: F, fontSize: 12.5, color: MUT, marginBottom: 18 }}>{tr('رقم الطلب:', 'Order no.:')} <span style={{ color: ACCT, fontWeight: 700 }}>{orderId}</span></div>}
                <div style={{ background: CARD, border: `1px solid ${CBR}`, borderRadius: 12, padding: '14px 18px', textAlign: 'start', marginBottom: 24 }}>
                  <div style={{ fontFamily: F, fontSize: 13, color: MUT }}>{tr('لم يصلك إيصال خلال 5 دقائق؟ تواصل معنا:', 'No receipt within 5 minutes? Get in touch:')}</div>
                  <a href={tr('https://wa.me/962771052222?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%D8%8C%20%D9%84%D9%85%20%D9%8A%D8%B5%D9%84%D9%86%D9%8A%20%D8%A5%D9%8A%D8%B5%D8%A7%D9%84%20%D8%A8%D8%B9%D8%AF%20%D8%A7%D9%84%D8%AF%D9%81%D8%B9', `https://wa.me/962771052222?text=${encodeURIComponent('Hi, I paid but haven’t received a receipt yet')}`)} target="_blank" rel="noopener noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 8, fontFamily: F, fontSize: 13.5, fontWeight: 700, color: '#25D366', textDecoration: 'none' }}>
                    {tr('واتساب كاسيت', 'Kaseet on WhatsApp')} (<bdi dir="ltr">+962 77 105 2222</bdi>)
                  </a>
                </div>
                <button onClick={onClose} style={{ fontFamily: F, fontSize: 14, fontWeight: 700, color: ACCT, background: AS, border: `1px solid ${AL}`, borderRadius: 10, padding: '10px 32px', cursor: 'pointer' }}>{tr('إغلاق', 'Close')}</button>
              </div>
            )}

            {/* ── ERROR ── */}
            {step === 'error' && (
              <div style={{ textAlign: 'center', padding: '32px 0' }}>
                <div style={{ width: 68, height: 68, borderRadius: '50%', background: 'rgba(248,113,113,.10)', border: '2px solid rgba(248,113,113,.30)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                  <AlertCircle size={30} {...ic(ERR)} />
                </div>
                <div style={{ fontFamily: FP, fontSize: 18, fontWeight: 800, color: ERR, marginBottom: 10 }}>{tr('تعذّر إتمام الدفع', 'We couldn’t complete the payment')}</div>
                <div style={{ fontFamily: F, fontSize: 14, color: MUT, marginBottom: 24, lineHeight: 1.8 }}>{tr('يرجى المحاولة مرة أخرى أو التواصل مع المستشارة عبر واتساب.', 'Please try again, or reach your advisor on WhatsApp.')}</div>
                <button onClick={() => setStep('form')} style={{ fontFamily: F, fontSize: 14, fontWeight: 700, color: ACCT, background: AS, border: `1px solid ${AL}`, borderRadius: 10, padding: '11px 32px', cursor: 'pointer' }}>{tr('حاول مجدداً', 'Try again')}</button>
              </div>
            )}

          </div>{/* end scrollable body */}
        </div>{/* end card */}
      </div>{/* end overlay */}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }

        /* modal-local theme vars — dark values are the original literals */
        .ka-modal-overlay {
          --pm-bg: #0D1117; --pm-card: #131B27; --pm-card2: #1A2535;
          --pm-off: #f8fafc; --pm-lt: #CBD5E1; --pm-gold-t: #FFC107; --pm-gold-off: #5a4a10;
          --pm-cyn: #67e8f9; --pm-err: #f87171; --pm-grn: #4ade80;
        }
        html[data-theme='light'] .ka-modal-overlay {
          --pm-bg: #FFFFFF; --pm-card: #F7F3EA; --pm-card2: #FBF8F1;
          --pm-off: #18202F; --pm-lt: #3B4860; --pm-gold-t: #8A6200; --pm-gold-off: #E9DBB0;
          --pm-cyn: #0E7490; --pm-err: #DC2626; --pm-grn: #15803D;
        }

        /* placeholder colour for all inputs */
        .ka-modal-overlay input::placeholder { color: var(--k-mut) !important; }
        .ka-modal-overlay select option { background: var(--pm-card2) !important; color: var(--pm-off) !important; }

        /* thin, styled scrollbar for the modal body */
        .ka-modal-body::-webkit-scrollbar { width: 4px; }
        .ka-modal-body::-webkit-scrollbar-track { background: transparent; }
        .ka-modal-body::-webkit-scrollbar-thumb { background: rgba(77,191,174,0.30); border-radius: 4px; }
        .ka-modal-body::-webkit-scrollbar-thumb:hover { background: rgba(77,191,174,0.50); }
        .ka-modal-body { scrollbar-width: thin; scrollbar-color: rgba(77,191,174,0.30) transparent; }

        /* mobile: keep centered, slightly taller */
        @media (max-width: 600px) {
          .ka-modal-overlay { padding: 12px !important; }
          .ka-modal-card { max-height: 92dvh !important; }
        }
      `}</style>
    </>
  );
}

/* ── Mode card (radio-style) ────────────────────────── */
function ModeCard({
  selected, accent, accentBg, accentBorder, onClick, children,
}: {
  selected: boolean; accent: string; accentBg: string; accentBorder: string;
  onClick: () => void; children: React.ReactNode;
}) {
  // Split price from content
  const kids = Array.isArray(children) ? children : [children];
  const priceEl = kids.find((k: any) => k?.props?.slot === 'price');
  const rest     = kids.filter((k: any) => k?.props?.slot !== 'price');

  return (
    <button
      onClick={onClick}
      style={{
        width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
        background: selected ? accentBg : CARD,
        border: `2px solid ${selected ? accent : CBR}`,
        borderRadius: 14, padding: '14px 16px', cursor: 'pointer',
        transition: 'all .2s', textAlign: 'start',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
        <div style={{
          width: 20, height: 20, borderRadius: '50%', flexShrink: 0,
          border: `2px solid ${selected ? accent : MUT}`,
          background: selected ? accent : 'transparent',
          display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all .2s',
        }}>
          {selected && <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#0F1A2E' }} />}
        </div>
        <div style={{ textAlign: 'start', minWidth: 0 }}>{rest}</div>
      </div>
      {priceEl && <div style={{ flexShrink: 0, textAlign: 'end' }}>{priceEl}</div>}
    </button>
  );
}

/* ── Plan card (radio-style) ────────────────────────── */
function PlanCard({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: '100%', background: selected ? AS : CARD,
        border: `2px solid ${selected ? ACC : CBR}`,
        borderRadius: 14, padding: '14px 16px', cursor: 'pointer',
        transition: 'all .2s', textAlign: 'start',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
        <div style={{
          width: 20, height: 20, borderRadius: '50%', flexShrink: 0, marginTop: 2,
          border: `2px solid ${selected ? ACC : MUT}`,
          background: selected ? ACC : 'transparent',
          display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all .2s',
        }}>
          {selected && <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#0F1A2E' }} />}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
      </div>
    </button>
  );
}

/* ── Section label ──────────────────────────────────── */
function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontFamily: 'var(--font-ar)', fontSize: 13, fontWeight: 700, color: LT, marginBottom: 10 }}>
      {children}
    </div>
  );
}
