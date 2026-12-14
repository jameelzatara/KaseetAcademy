/**
 * CoursePageLayout — القالب المشترك لصفحات دورات كاسيت أكاديمي
 *
 * مبدأ التصميم: الفاتح للقراءة · الغامق للفعل
 * غيّر هنا مرة واحدة ← يتغير في كل الصفحات
 */

import { useState, useEffect, useMemo } from 'react';
import {
  MapPin, Wifi, Video, Clock, Users, Award, CalendarDays, Globe, Download,
  CreditCard, Lock, PlayCircle, Mic, GraduationCap, Printer, ChevronDown,
  MessageCircle, ArrowLeft, ArrowRight, Share2, ShieldCheck, User, Play, FileText, Star,
} from 'lucide-react';
import testimonialsData from '../data/testimonials.json';
import ShareModal from './ShareModal';
import LocalPrice from './LocalPrice';
import SiteFooter from './SiteFooter';
import PageBreadcrumb from './PageBreadcrumb';
import { Link } from 'wouter';
import { Player, GRAD_REELS, cover as reelCover, coverSet, type Reel } from './ReelPlayer';
import { useLang } from '@/i18n/LanguageContext';
import { STATS } from '../data/stats';

type Tr = ReturnType<typeof useLang>['tr'];

/* ── Design tokens ──────────────────────────────────────────── */
/* Content sections follow the site theme: dark in dark mode, cream in light mode (values in KA_THEME_CSS). */
const CREAM      = 'var(--ka-cream)';
const CREAM_CARD = 'var(--ka-ccard)';
const INK        = 'var(--ka-ink)';
const INK2       = 'var(--ka-ink2)';
const CHIP       = 'var(--ka-chip)';
const TEAL_TEXT  = 'var(--ka-teal-text)';                // teal as text: light in dark mode, deep in light mode
const OK_TEXT    = 'var(--ka-ok)';
const ON_GOLD    = '#18202F';                              // text on gold/honey buttons, both themes
/* Dark "action" panels (cohorts, advisors, graduation) — themed below; cards use var(--k-card) */
const CANVAS     = 'var(--k-bg)';
const SUNK       = 'var(--ka-sunk, rgba(0,0,0,.18))';
const GOLD       = '#FFC107';                              // call-to-action buttons only
const TEAL       = '#3E5A80';
const F          = 'var(--font-ar)';
const FP         = "'Poppins', sans-serif";
const OFF        = 'rgb(var(--k-fg) / 0.92)';
const MUTED      = 'rgb(var(--k-fg) / 0.58)';
const CREAM_LINE = 'var(--ka-cline)';
const WAJIZ_GREEN = '#009688';
const ONSITE_BG  = 'linear-gradient(135deg,color-mix(in srgb, var(--k-honey) 16%, transparent) 0%,color-mix(in srgb, var(--k-honey) 7%, transparent) 100%)';
const ONLINE_BG  = 'linear-gradient(135deg,rgba(62,90,128,.13) 0%,rgba(62,90,128,.07) 100%)';

/* ── Kaseet palette ──
   Page accent (teal / coral / honey) is set once on .ka-course-page; CohortsSection used on its
   own (GenericCoursePage) falls back to teal. The in-person mode reads as honey, live remote as teal.
   *_INK = accent readable as text on the content sections (bright in dark mode, deep in light mode). */
const ACC        = 'var(--ka-acc, var(--k-teal))';
const ACC_T      = 'var(--ka-acc-t, var(--k-teal-t))';
const ACC_INK    = 'var(--ka-acc-ink, #3E5A80)';
const accMix     = (p: number) => `color-mix(in srgb, ${ACC} ${p}%, transparent)`;
const HONEY      = 'var(--k-honey)';
const HONEY_INK  = 'var(--ka-honey-ink)';
const honeyMix   = (p: number) => `color-mix(in srgb, var(--k-honey) ${p}%, transparent)`;

export type CourseAccent = 'teal' | 'coral' | 'honey';
const ACCENT_VARS: Record<CourseAccent, React.CSSProperties> = {
  teal:  { ['--ka-acc' as string]: 'var(--k-teal)',  ['--ka-acc-t' as string]: 'var(--k-teal-t)',  ['--ka-acc-ink-l' as string]: '#3E5A80' },
  coral: { ['--ka-acc' as string]: 'var(--k-coral)', ['--ka-acc-t' as string]: 'var(--k-coral-t)', ['--ka-acc-ink-l' as string]: '#8A6200' },
  honey: { ['--ka-acc' as string]: 'var(--k-honey)', ['--ka-acc-t' as string]: 'var(--k-honey-t)', ['--ka-acc-ink-l' as string]: '#9A6410' },
};

const WRAP: React.CSSProperties = {
  maxWidth: 1180, margin: '0 auto',
  paddingInline: 'clamp(16px,4vw,48px)',
};

/** Light/dark values for the dark "action" panels. Dark = the original colours. */
const KA_THEME_CSS = `
  :root, html[data-theme='dark'] {
    --ka-card: #22303F; --ka-card-hi: #2B3B4E; --ka-panel: #1A2533; --ka-sunk: rgba(0,0,0,.18);
    --ka-teal-text: #C9D6E8; --ka-gold-soft: #FFE29A;
    --ka-grad-h: #F8F5ED; --ka-grad-p: #B8C2CF;
    --ka-panel-line: transparent; --ka-panel-shadow: 0 16px 48px rgba(24,32,47,.22);
    --ka-cream: #1A2533; --ka-ccard: #212E41; --ka-ink: #F8F5ED; --ka-ink2: #B8C2CF;
    --ka-cline: rgba(255,255,255,.09); --ka-chip: rgba(255,255,255,.07); --ka-honey-ink: var(--k-honey); --ka-on-honey: #18202F; --ka-ok: #4ADE80;
  }
  :root .ka-course-page, html[data-theme='dark'] .ka-course-page { --ka-acc-ink: var(--ka-acc); }
  html[data-theme='light'] {
    --ka-card: #FFFFFF; --ka-card-hi: #FFFFFF; --ka-panel: #FFFFFF; --ka-sunk: rgba(27,43,75,.05);
    --ka-teal-text: #3E5A80; --ka-gold-soft: #8A6200;
    --ka-grad-h: #18202F; --ka-grad-p: #3B4860;
    --ka-panel-line: rgba(24,32,47,.10); --ka-panel-shadow: 0 12px 34px rgba(24,32,47,.08);
    --ka-cream: #F4EFE4; --ka-ccard: #FFFFFF; --ka-ink: #18202F; --ka-ink2: #56617A;
    --ka-cline: rgba(24,32,47,.10); --ka-chip: rgba(24,32,47,.07); --ka-honey-ink: #9A6410; --ka-on-honey: #FFFFFF; --ka-ok: #15803D;
  }
  html[data-theme='light'] .ka-course-page { --ka-acc-ink: var(--ka-acc-ink-l); }
  /* Online cohorts on the dark theme: navy on navy is unreadable, so date, badges and bar turn light blue. */
  html:not([data-theme='light']) .ka-cohort--teal { --ka-acc: #8FB0DC; --ka-acc-t: #C9D6E8; }
`;

/** "دفعة واحدة متاحة" / "دفعتان متاحتان" / "3 دفعات متاحة" / "11 دفعة متاحة". */
function cohortCountLabel(n: number, isEn = false): string {
  if (isEn) {
    if (n === 0) return 'No open cohorts right now';
    return n === 1 ? '1 cohort available' : `${n} cohorts available`;
  }
  if (n === 0) return 'لا دفعات مفتوحة حالياً';
  if (n === 1) return 'دفعة واحدة متاحة';
  if (n === 2) return 'دفعتان متاحتان';
  return n <= 10 ? `${n} دفعات متاحة` : `${n} دفعة متاحة`;
}

/* ── English overlays for schedule data that arrives in Arabic from the API ── */
const EN_NAMES: Record<string, string> = {
  'رنا العزام': 'Rana Al-Azzam',
  'رنا محمد العزام': 'Rana Al-Azzam',
  'يسار عبده': 'Yasar Abdo',
  'عمر الدرابكة': 'Omar Al-Darabkeh',
};
const EN_DAYS: [RegExp, string][] = [
  [/السبت/, 'Sat'], [/الأحد|الاحد/, 'Sun'], [/الاثنين|الإثنين/, 'Mon'], [/الثلاثاء/, 'Tue'],
  [/الأربعاء|الاربعاء/, 'Wed'], [/الخميس/, 'Thu'], [/الجمعة/, 'Fri'],
];
const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function enName(name: string): string {
  return EN_NAMES[name.trim()] ?? name;
}
/** 'الاثنين والأربعاء' → 'Mon & Wed'; unknown text passes through. */
function enDays(days: string): string {
  const found = days.split(/[،,]|\s+و|\s+/).map(part => EN_DAYS.find(([re]) => re.test(part))?.[1]).filter(Boolean) as string[];
  if (found.length === 0) return days;
  return found.length === 2 ? found.join(' & ') : found.join(', ');
}
/** '18:00-20:00' → '6:00 PM – 8:00 PM' */
function enTime(t24: string | null, fallback: string | null): string | null {
  if (!t24) return fallback;
  const fmt = (hm: string) => {
    const [h, m = '00'] = hm.trim().split(':');
    const hh = parseInt(h, 10);
    if (Number.isNaN(hh)) return hm.trim();
    return `${((hh + 11) % 12) + 1}:${m} ${hh >= 12 ? 'PM' : 'AM'}`;
  };
  const parts = t24.split('-');
  return parts.length === 2 ? `${fmt(parts[0])} – ${fmt(parts[1])}` : t24;
}
function enPlatform(p: string): string {
  return p.replace('استوديو كاسيت', 'Kaseet Studio').replace(/عمّان|عمان/, 'Amman');
}
/** '2026-08-05' → 'Aug 5' */
function toEnglishDate(iso?: string): string {
  const [, m, d] = (iso ?? '').split('-');
  if (!m || !d) return '';
  return `${EN_MONTHS[parseInt(m, 10) - 1] ?? ''} ${parseInt(d, 10)}`.trim();
}

function waLink(phone: string, msg: string) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
}

/* ── Cohort type ────────────────────────────────────────────── */
type Cohort = {
  id: number; course: string; mode: string; status: 'open' | 'running';
  trainer: string; start: string; end: string;
  start_ar: string; end_ar: string; days: string;
  time_24: string | null; time_ar: string | null; platform: string;
  enrolled: number | null; capacity: number; remaining: number | null; fill: number | null;
  isOpen?: boolean;
  level?: 'advanced';
  track?: 'documentary' | 'dubbing' | 'ivr-ads';
};

const TRACK_LABELS: Record<string, { ar: string; en: string }> = {
  documentary: { ar: 'التعليق الوثائقي', en: 'Documentary narration' },
  dubbing: { ar: 'الدوبلاج', en: 'Dubbing' },
  'ivr-ads': { ar: 'الرد الآلي والإعلانات', en: 'IVR & commercials' },
};

/* ── Public types ───────────────────────────────────────────── */
export type BadgeType = 'achieve' | 'cert' | 'qual';

export interface ModeConfig {
  key: string;
  label: string;
  icon: 'map-pin' | 'wifi' | 'video';
  platform: string;
  price: string;
  currency?: string;
  strikePrice?: string;
  cohortFilter: string;   // mode value in cohorts.json: 'onsite' | 'live'
  badgeSeats?: string;
  badgeMeetings?: string;
  badgeHours?: string;
  brochure?: { href: string; label: string; style?: 'gold' | 'teal' };
  waPhone: string;
  waMessage: string;
  accentStyle: 'gold' | 'teal';
  currencyNote?: string;
  guaranteeNote?: string;
}

export interface AdvisorConfig  { name: string; role: string; img: string; href: string; }
export interface GoalConfig     { icon: React.ReactNode; title: string; text: string; }
export interface OutcomeConfig  { n?: string; icon?: React.ReactNode; title: string; text: string; }
export interface LectureConfig  { title: string; desc: string; }

export interface CurriculumModeConfig {
  key: string; label: string; icon: 'map-pin' | 'wifi';
  lectures: LectureConfig[];
  note: string; gradNote?: string;
  accentStyle: 'gold' | 'teal';
}

export interface AdmissionConfig {
  title: string;
  subtitle: string;
  body: string;
  acceptedLabel: string;
  acceptedText: string;
  practiceLabel: string;
  practiceText: string;
  note: string;
}

export interface TrackConfig {
  slug: string;
  title: string;
  description?: string;
  hours: string;
  status: 'available' | 'soon';
}

export interface TrainerConfig {
  img: string; name: string; title: string; bio: string;
  /** Full profile page; with `compactPage` the bio moves there and a link shows instead. */
  href?: string;
  badges: { label: string; type: BadgeType }[];
}

/** A real moment from a lesson, shown after the curriculum (plays from Instagram). */
export interface InClassConfig {
  reels: { reel: Reel; label: [string, string] }[];
  title: [string, string];
  text: [string, string];
  tag: [string, string];
}

export interface CoursePageLayoutProps {
  inClass?: InClassConfig;
  courseSlug: string;
  /** Page accent colour from the Kaseet palette (default teal). */
  accent?: CourseAccent;
  cohortCourseSlug?: string;
  cohortLevel?: 'beginner' | 'advanced';
  /** Shows advanced voiceover cohorts on the dedicated Online LIVE page only. */
  showAdvancedCohorts?: boolean;
  title: string;
  categoryBadge: string;
  levelBadge?: string;
  description: string;
  heroImage: string;
  heroImagePosition?: string;
  showBackLink?: boolean;
  modes: ModeConfig[];
  defaultModeKey?: string;
  heroTrainers: { img: string; name: string }[];
  installmentStyle?: 'green' | 'muted';
  shareTitle: string;
  shareDescription: string;
  programDescription: string;
  advisors: AdvisorConfig[];
  goals: GoalConfig[];
  outcomes: OutcomeConfig[];
  admission?: AdmissionConfig;
  graduationProject?: {
    /** Heading; defaults to the in-studio one. */
    title?: string;
    intro?: string;
    sessions?: { num: string; title: string; body: string }[];
    finalOutput?: string;
  };
  curriculumModes: CurriculumModeConfig[];
  /** Per-mode replacements (e.g. live students record their demo at home), keyed by mode key. */
  /** Answers next to the booking table, per mode: how payment works and the questions people hesitate on. */
  bookingHelp?: Record<string, { pay?: string; faq?: { q: string; a: string }[] }>;
  /** Written Google reviews (ids from data/testimonials.json) known to be about THIS course. */
  reviewIds?: string[];
  /** Shorter page: goal titles only, trainer bios behind a link, no student-work block. */
  compactPage?: boolean;
  modeContent?: Record<string, {
    outcomes?: OutcomeConfig[];
    graduationProject?: CoursePageLayoutProps['graduationProject'];
    programDescription?: string;
    goals?: GoalConfig[];
    tracks?: CoursePageLayoutProps['tracks'];
    trainers?: TrainerConfig[];
  }>;
  tracks?: {
    title: string;
    subtitle: string;
    intro: string;
    items: TrackConfig[];
  };
  trainers: TrainerConfig[];
}

type LiveCourseSettings = {
  nameAr: string;
  shortDescription: string | null;
  onsiteEnabled: boolean;
  onsitePriceJOD: number | null;
  onsiteHours: number | null;
  onsiteSessions: number | null;
  onsiteCapacity: number | null;
  liveEnabled: boolean;
  livePriceUSD: number | null;
  liveHours: number | null;
  liveSessions: number | null;
  liveCapacity: number | null;
};

function applyLiveModeSettings(mode: ModeConfig, course: LiveCourseSettings, tr: Tr): ModeConfig | null {
  const isOnsite = mode.cohortFilter === 'onsite';
  const isLive = mode.cohortFilter === 'live';
  if (!isOnsite && !isLive) return mode;
  if (isOnsite ? !course.onsiteEnabled : !course.liveEnabled) return null;

  const price = isOnsite ? course.onsitePriceJOD : course.livePriceUSD;
  const hours = isOnsite ? course.onsiteHours : course.liveHours;
  const sessions = isOnsite ? course.onsiteSessions : course.liveSessions;
  const capacity = isOnsite ? course.onsiteCapacity : course.liveCapacity;

  return {
    ...mode,
    price: price == null ? mode.price : String(price),
    badgeSeats: capacity == null ? mode.badgeSeats : tr(`${capacity} مقاعد ${isOnsite ? 'حضوري' : 'عن بُعد'}`, `${capacity} ${isOnsite ? 'in-person' : 'online'} seats`),
    badgeMeetings: sessions == null ? mode.badgeMeetings : tr(`${sessions} محاضرات`, `${sessions} sessions`),
    badgeHours: hours == null ? mode.badgeHours : tr(`${hours} ساعة`, `${hours} hours`),
  };
}

/* ══════════════════════════════════════════════════════════════
   § FillBar
   ══════════════════════════════════════════════════════════════ */
function FillBar({ fill, remaining }: { fill: number | null; remaining: number | null }) {
  const { tr } = useLang();
  const f = fill ?? 0; const r = remaining ?? 0;
  const hot = r <= 3 && r > 0; const full = r === 0;
  const left = r === 1 ? tr('باقي مقعد واحد', '1 seat left') : r === 2 ? tr('باقي مقعدان', '2 seats left')
    : r <= 10 ? tr(`باقي ${r} مقاعد`, `${r} seats left`) : tr(`باقي ${r} مقعداً`, `${r} seats left`);
  return (
    <div className="ka-fill" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6, flexShrink: 0 }}>
    {!full && remaining != null && (
      <span style={{ fontFamily: F, fontWeight: 800, fontSize: 12, lineHeight: 1, color: hot ? 'var(--k-honey-t, #FFB547)' : ACC_T, whiteSpace: 'nowrap' }}>{left}</span>
    )}
    <div className="ka-fill-bar" style={{ width: 120, height: 6, borderRadius: 999, background: 'rgb(var(--k-w) / .10)', overflow: 'hidden', flexShrink: 0 }}>
      <div style={{
        height: '100%', width: `${f}%`, borderRadius: 999, transition: 'width .5s',
        background: full ? 'rgb(var(--k-w) / .22)' : hot ? 'linear-gradient(90deg,var(--k-honey),var(--k-coral))' : ACC,
      }} />
    </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   § CohortRow
   ══════════════════════════════════════════════════════════════ */
/** One refund promise for every course (matches /refund-policy). */

function CohortRow({ c, onRegister, accentStyle, currencyNote, guaranteeNote, requiresEvaluation = false }: {
  c: Cohort; onRegister: (id: number) => void; accentStyle: 'gold' | 'teal';
  currencyNote?: string; guaranteeNote?: string; requiresEvaluation?: boolean;
}) {
  const { tr, isEn } = useLang();
  const isOpen = c.status === 'open'; const isRunning = c.status === 'running';
  const r = c.remaining ?? 0;
  const hot = r <= 3 && r > 0; const full = r === 0;
  const soldOut = full || c.isOpen === false;
  const canRegister = isOpen && !soldOut;
  const isOnline = c.mode !== 'onsite';
  // One booking colour everywhere: the gold button means "book" for in-person and online alike.
  const btnBg    = GOLD;
  const btnColor = ON_GOLD;
  const btnShadow = '0 4px 16px rgba(255,193,7,.35)';

  const dayNum = new Date(c.start).getDate().toString();
  const monthMap: Record<string, string> = {
    '01':'يناير','02':'فبراير','03':'مارس','04':'أبريل','05':'مايو','06':'يونيو',
    '07':'يوليو','08':'أغسطس','09':'سبتمبر','10':'أكتوبر','11':'نوفمبر','12':'ديسمبر',
  };
  const monthLabel = isEn
    ? (EN_MONTHS[parseInt(c.start.split('-')[1], 10) - 1] ?? '')
    : (monthMap[c.start.split('-')[1]] ?? '');
  const startLabel = isEn ? toEnglishDate(c.start) : c.start_ar;
  const endLabel   = isEn ? toEnglishDate(c.end) : c.end_ar;
  const trackLabel = c.track ? TRACK_LABELS[c.track]?.[isEn ? 'en' : 'ar'] : undefined;

  return (
    <div className={accentStyle === 'teal' ? 'ka-cohort--teal' : undefined} style={{ background: 'var(--k-card)', borderRadius: 16, border: `1px solid ${isOpen ? accMix(38) : 'var(--k-card-line)'}`, padding: 'clamp(14px,2vw,20px)', opacity: isRunning ? 0.72 : 1 }}>
      <div className="ka-cohort-inner" style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
        {/* Date box */}
        <div style={{ width: 56, height: 56, borderRadius: 12, flexShrink: 0, background: isOpen ? accMix(12) : 'rgb(var(--k-w) / .06)', border: `1px solid ${isOpen ? accMix(38) : 'rgb(var(--k-w) / .10)'}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontFamily: FP, fontWeight: 700, fontSize: 20, color: isOpen ? ACC_T : 'rgb(var(--k-fg) / .55)', lineHeight: 1 }}>{dayNum}</span>
          <span style={{ fontFamily: F, fontSize: 11, color: isOpen ? `color-mix(in srgb, ${ACC_T} 70%, transparent)` : 'rgb(var(--k-fg) / .40)', lineHeight: 1, marginTop: 2 }}>{monthLabel}</span>
        </div>
        {/* Info */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
            <span style={{ fontFamily: F, fontWeight: 700, fontSize: 14, color: OFF }}>{tr('الدفعة', 'Cohort')} #{c.id}</span>
            {isOpen && <span style={{ background: accMix(14), border: `1px solid ${accMix(38)}`, color: ACC_T, borderRadius: 999, fontFamily: F, fontWeight: 700, fontSize: 11, padding: '2px 10px' }}>{tr('تبدأ قريباً', 'Starting soon')}</span>}
            {c.level === 'advanced' && <span style={{ background: 'rgba(62,90,128,.16)', border: '1px solid rgba(62,90,128,.38)', color: 'var(--ka-teal-text, #C9D6E8)', borderRadius: 999, fontFamily: F, fontWeight: 700, fontSize: 11, padding: '2px 10px' }}>{tr('متقدم', 'Advanced')}</span>}
            {trackLabel && <span style={{ background: honeyMix(10), border: `1px solid ${honeyMix(30)}`, color: 'var(--k-honey-t)', borderRadius: 999, fontFamily: F, fontWeight: 700, fontSize: 11, padding: '2px 10px' }}>{trackLabel}</span>}
            {isRunning && <span style={{ background: 'rgb(var(--k-w) / .08)', border: '1px solid rgb(var(--k-w) / .14)', color: 'rgb(var(--k-fg) / .55)', borderRadius: 999, fontFamily: F, fontWeight: 700, fontSize: 11, padding: '2px 10px', display: 'inline-flex', alignItems: 'center', gap: 5 }}><PlayCircle size={11} strokeWidth={1.8} /> {tr('جارية الآن', 'In progress')}</span>}
            {isOpen && !soldOut && <span style={{ background: accMix(10), color: ACC_T, borderRadius: 999, fontFamily: F, fontWeight: 700, fontSize: 11, padding: '2px 10px', border: `1px solid ${accMix(28)}` }}>{tr('متاح التسجيل', 'Enrolment open')}</span>}
            {soldOut && <span style={{ background: 'rgb(var(--k-w) / .06)', color: 'rgb(var(--k-fg) / .45)', borderRadius: 999, fontFamily: F, fontWeight: 700, fontSize: 11, padding: '2px 10px', border: '1px solid rgb(var(--k-w) / .10)', display: 'inline-flex', alignItems: 'center', gap: 4 }}><Lock size={11} strokeWidth={1.8} /> {tr('نفذت المقاعد', 'Sold out')}</span>}
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: F, fontSize: 11.5, color: 'rgb(var(--k-fg) / .58)' }}>
              {isOnline ? <Video size={12} strokeWidth={1.8} /> : <MapPin size={12} strokeWidth={1.8} />}{isEn ? enPlatform(c.platform) : c.platform}
            </span>
          </div>
          <div style={{ fontFamily: F, fontSize: 12.5, color: 'rgb(var(--k-fg) / .52)', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
            <span>{tr(`من ${startLabel} إلى ${endLabel}`, `${startLabel} – ${endLabel}`)}</span>
            <span style={{ color: 'rgb(var(--k-fg) / .25)' }}>·</span>
            <span>{isEn ? enDays(c.days) : c.days}</span>
            <span style={{ color: 'rgb(var(--k-fg) / .25)' }}>·</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><Clock size={11} strokeWidth={1.8} />{isEn ? enTime(c.time_24, c.time_ar) : c.time_ar}</span>
            <span style={{ color: 'rgb(var(--k-fg) / .25)' }}>·</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><User size={11} strokeWidth={1.8} />{isEn ? enName(c.trainer) : c.trainer}</span>
          </div>
        </div>
        {/* Register */}
        {canRegister && (
          <div className="ka-cohort-register" style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
            {(currencyNote || guaranteeNote) && (
              <div style={{ textAlign: 'start', maxWidth: 210 }}>
                {currencyNote && (
                  <div style={{ fontFamily: F, fontSize: 10.5, color: MUTED, lineHeight: 1.5 }}>{currencyNote}</div>
                )}
                {guaranteeNote && (
                  <div style={{ fontFamily: F, fontSize: 10.5, color: '#22c55e', lineHeight: 1.5, display: 'flex', alignItems: 'center', gap: 3, justifyContent: 'flex-end', marginTop: currencyNote ? 2 : 0 }}>
                    <ShieldCheck size={10} strokeWidth={2} />{guaranteeNote}
                  </div>
                )}
              </div>
            )}
            <div className="ka-cohort-actions" style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <FillBar fill={c.fill} remaining={c.remaining} />
              <button className="ka-cohort-btn" onClick={() => onRegister(c.id)} style={{ background: btnBg, color: btnColor, border: 'none', borderRadius: 10, cursor: 'pointer', fontFamily: F, fontWeight: 800, fontSize: 13.5, padding: '10px 18px', display: 'inline-flex', alignItems: 'center', gap: 5, boxShadow: btnShadow, transition: 'transform .15s, box-shadow .15s', whiteSpace: 'nowrap' }}
                onMouseEnter={e => Object.assign(e.currentTarget.style, { transform: 'translateY(-1px)', boxShadow: btnShadow.replace('.35', '.45') })}
                onMouseLeave={e => Object.assign(e.currentTarget.style, { transform: 'none', boxShadow: btnShadow })}
              >
                {requiresEvaluation ? tr('ابدأ تجربة الأداء', 'Start your audition') : tr('سجّل الآن', 'Enrol now')} {isEn ? <ArrowRight size={13} strokeWidth={2} /> : <ArrowLeft size={13} strokeWidth={2} />}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   § Admission — prerequisite performance assessment
   ══════════════════════════════════════════════════════════════ */
function AdmissionSection({ admission, advisors, embedded = false }: {
  admission: AdmissionConfig;
  advisors: AdvisorConfig[];
  embedded?: boolean;
}) {
  const { tr } = useLang();
  return (
    <section style={{ background: embedded ? 'transparent' : CREAM, padding: embedded ? '0 0 28px' : '32px 0 12px' }}>
      <div style={{ ...WRAP, maxWidth: 980 }}>
        {embedded ? (
          <div style={{ marginBottom: 16 }}>
            <h2 style={{ fontFamily: F, fontWeight: 900, fontSize: 'clamp(20px,2.6vw,28px)', color: OFF, margin: '0 0 6px', textAlign: 'start' }}>{admission.title}</h2>
            <p style={{ fontFamily: F, fontSize: 13.5, color: MUTED, lineHeight: 1.8, margin: 0, textAlign: 'start' }}>{admission.subtitle}</p>
          </div>
        ) : (
          <>
            <SecTitle>{admission.title}</SecTitle>
            <p style={{ fontFamily: F, fontSize: 14, color: INK2, lineHeight: 1.8, margin: '-18px 0 14px' }}>{admission.subtitle}</p>
          </>
        )}
        <div style={{ background: embedded ? 'var(--k-card)' : CREAM_CARD, border: `1px solid ${embedded ? 'var(--k-card-line)' : CREAM_LINE}`, borderRadius: 'var(--k-radius)', padding: '16px 20px', boxShadow: embedded ? '0 10px 28px rgb(var(--k-shadow) / .16)' : '0 4px 16px rgba(24,32,47,.04)' }}>
          <p style={{ fontFamily: F, fontSize: 13.5, color: embedded ? 'rgb(var(--k-fg) / .78)' : INK2, lineHeight: 1.75, margin: '0 0 14px' }}>{admission.body}</p>
          <div className="ka-admission-options" style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 12 }}>
            <div style={{ background: 'rgba(34,197,94,.08)', border: '1px solid rgba(34,197,94,.24)', borderRadius: 11, padding: '11px 14px' }}>
              <h3 style={{ fontFamily: F, fontWeight: 900, fontSize: '13px', color: OK_TEXT, margin: '0 0 4px' }}>✓ {admission.acceptedLabel}</h3>
              <p style={{ fontFamily: F, fontSize: '12px', color: embedded ? 'rgb(var(--k-fg) / .72)' : INK2, lineHeight: 1.6, margin: 0 }}>{admission.acceptedText}</p>
            </div>
            <div style={{ background: accMix(8), border: `1px solid ${accMix(28)}`, borderRadius: 11, padding: '11px 14px' }}>
              <h3 style={{ fontFamily: F, fontWeight: 900, fontSize: '13px', color: embedded ? ACC_T : ACC_INK, margin: '0 0 4px' }}>↺ {admission.practiceLabel}</h3>
              <p style={{ fontFamily: F, fontSize: '12px', color: embedded ? 'rgb(var(--k-fg) / .72)' : INK2, lineHeight: 1.6, margin: 0 }}>{admission.practiceText}</p>
            </div>
          </div>
          <p style={{ fontFamily: F, fontSize: '12px', color: embedded ? 'rgb(var(--k-fg) / .62)' : INK2, lineHeight: 1.65, margin: '12px 0' }}>{admission.note}</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {advisors.slice(0, 2).map((advisor, index) => (
              <a key={advisor.name} href={advisor.href} target="_blank" rel="noopener noreferrer"
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: '1 1 220px', background: index === 0 ? GOLD : TEAL, color: index === 0 ? ON_GOLD : '#fff', borderRadius: 9, padding: '8px 14px', fontFamily: F, fontWeight: 800, fontSize: 12.5, textDecoration: 'none' }}>
                {tr('احجز تجربة أداء', 'Book an audition')} · {index === 0 ? tr('حضوري', 'In-person') : tr('مباشر عن بُعد', 'Live remote')}
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════════════════════════
   § CohortsSection
   ══════════════════════════════════════════════════════════════ */
/** نوع استجابة /api/cohorts/seats */
type LiveSeat = {
  cohortId: number; capacity: number; enrolled: number; remaining: number; fill: number; isOpen: boolean;
  courseSlug?: string; level?: string; trackSlug?: Cohort['track']; mode?: string; trainer?: string;
  start?: string; end?: string; days?: string; time24?: string | null; timeAr?: string | null;
  platform?: string; status?: 'open' | 'running';
};

type ScheduledLiveSeat = LiveSeat & {
  courseSlug: string;
  mode: string;
  trainer: string;
  start: string;
  end: string;
  days: string;
  platform: string;
  status: 'open' | 'running';
};

function isScheduledLiveSeat(seat: LiveSeat): seat is ScheduledLiveSeat {
  return Boolean(
    seat.courseSlug &&
    seat.mode &&
    seat.trainer &&
    seat.start &&
    seat.end &&
    seat.days &&
    seat.timeAr &&
    seat.platform &&
    seat.status,
  );
}

/**
 * Does a cohort belong on this course page?
 * - Filed under the page's shared course (advanced cohorts under "voiceover"):
 *   only when its level fits the page (levelOk).
 * - Filed under the page's own course (a cohort created in the admin for
 *   "voiceover-advanced"): always — the course itself already says the level.
 */
function belongsToPage(course: string, levelOk: boolean, courseSlug: string, cohortCourseSlug?: string): boolean {
  if (course === (cohortCourseSlug ?? courseSlug)) return levelOk;
  return cohortCourseSlug !== undefined && cohortCourseSlug !== courseSlug && course === courseSlug;
}

type LiveSeatsStatus = 'loading' | 'ready' | 'error';

function useLiveSeats(enabled = true) {
  const [liveSeats, setLiveSeats] = useState<LiveSeat[]>([]);
  const [status, setStatus] = useState<LiveSeatsStatus>('loading');

  useEffect(() => {
    if (!enabled) return;

    let disposed = false;

    const refreshSeats = async () => {
      try {
        const response = await fetch('/api/cohorts/seats', {
          cache: 'no-store',
          headers: { 'Cache-Control': 'no-cache' },
        });
        if (!response.ok) throw new Error(`Unable to load cohort seats: ${response.status}`);
        const data = await response.json() as { seats?: LiveSeat[] };
        if (!disposed) {
          setLiveSeats(Array.isArray(data.seats) ? data.seats : []);
          setStatus('ready');
        }
      } catch {
        if (!disposed) {
          setLiveSeats([]);
          setStatus('error');
        }
      }
    };

    void refreshSeats();
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') void refreshSeats();
    };
    const refreshTimer = window.setInterval(refreshSeats, 60_000);
    window.addEventListener('focus', refreshWhenVisible);
    document.addEventListener('visibilitychange', refreshWhenVisible);

    return () => {
      disposed = true;
      window.clearInterval(refreshTimer);
      window.removeEventListener('focus', refreshWhenVisible);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, [enabled]);

  return { liveSeats, status };
}

const AR_MONTHS: Record<string, string> = {
  '01': 'يناير', '02': 'فبراير', '03': 'مارس', '04': 'أبريل', '05': 'مايو', '06': 'يونيو',
  '07': 'يوليو', '08': 'أغسطس', '09': 'سبتمبر', '10': 'أكتوبر', '11': 'نوفمبر', '12': 'ديسمبر',
};
/** '2026-08-05' → '5 أغسطس' */
function toArabicDate(iso?: string): string {
  const [, m, d] = (iso ?? '').split('-');
  if (!m || !d) return '';
  return `${parseInt(d, 10)} ${AR_MONTHS[m] ?? ''}`.trim();
}

export function CohortsSection({ courseSlug, cohortCourseSlug, cohortLevel, cohortTrack, modes, defaultModeKey, admission, advisors, onModeChange, showAdvancedCohorts = false, liveSeats: suppliedLiveSeats, liveSeatsStatus: suppliedLiveSeatsStatus }: {
  courseSlug: string; modes: ModeConfig[]; defaultModeKey: string; showAdvancedCohorts?: boolean;
  cohortCourseSlug?: string; cohortLevel?: 'beginner' | 'advanced';
  cohortTrack?: string | null;
  admission?: AdmissionConfig; advisors?: AdvisorConfig[];
  onModeChange?: (key: string) => void;
  liveSeats?: LiveSeat[]; liveSeatsStatus?: LiveSeatsStatus;
}) {
  const { tr, isEn } = useLang();
  const internalLiveSeats = useLiveSeats(suppliedLiveSeats === undefined);
  const liveSeats = suppliedLiveSeats ?? internalLiveSeats.liveSeats;
  const liveSeatsStatus = suppliedLiveSeatsStatus ?? internalLiveSeats.status;
  const [tab, setTab]         = useState(defaultModeKey);
  const [showRun, setShowRun] = useState(false);
  useEffect(() => { setTab(defaultModeKey); }, [defaultModeKey]);

  const activeMode = modes.find(m => m.key === tab) ?? modes[0];

  // The database is the only schedule source. Bundled data must never
  // resurrect a cohort that an administrator deleted.
  const allCohorts = useMemo<Cohort[]>(() => {
    const scheduledSeats = liveSeats.filter(isScheduledLiveSeat);
    return scheduledSeats.map((s): Cohort => ({
      id: s.cohortId, course: s.courseSlug, mode: s.mode, status: s.status,
      trainer: s.trainer, start: s.start, end: s.end,
      start_ar: toArabicDate(s.start), end_ar: toArabicDate(s.end),
      days: s.days, time_24: s.time24 ?? null, time_ar: s.timeAr ?? null, platform: s.platform,
      enrolled: s.enrolled, capacity: s.capacity, remaining: s.remaining, fill: s.fill,
      isOpen: s.isOpen,
      level: s.level === 'advanced' ? 'advanced' : undefined,
      track: s.trackSlug,
    }));
  }, [liveSeats]);

  const matchesPage = (cohort: Cohort) =>
    belongsToPage(
      cohort.course,
      cohortLevel ? cohort.level === cohortLevel : (showAdvancedCohorts || cohort.level !== 'advanced'),
      courseSlug, cohortCourseSlug,
    ) &&
    (!cohortTrack || cohort.track === cohortTrack);

  // Bookable cohorts first (soonest first), then sold-out ones, so the first
  // thing a buyer sees is a cohort they can actually join. Already-started
  // ("running") cohorts render in their own always-last, collapsed section.
  const openCohorts = useMemo(() =>
    allCohorts
      .filter(c => matchesPage(c) && c.mode === activeMode.cohortFilter && c.status === 'open')
      .sort((a, b) => {
        const aSoldOut = (a.remaining ?? 0) === 0 || a.isOpen === false;
        const bSoldOut = (b.remaining ?? 0) === 0 || b.isOpen === false;
        if (aSoldOut !== bSoldOut) return aSoldOut ? 1 : -1;
        return new Date(a.start).getTime() - new Date(b.start).getTime();
      }),
  [allCohorts, activeMode.cohortFilter, courseSlug, cohortCourseSlug, cohortLevel, showAdvancedCohorts]);
  const runCohorts = useMemo(() =>
    allCohorts
      .filter(c => matchesPage(c) && c.mode === activeMode.cohortFilter && c.status === 'running')
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime()),
  [allCohorts, activeMode.cohortFilter, courseSlug, cohortCourseSlug, cohortLevel, showAdvancedCohorts]);

  const openCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    // Counts are unknown until seats load (also in the prerendered HTML): never claim "no open cohorts" then.
    if (liveSeatsStatus === 'loading') return counts;
    for (const m of modes) {
        // Only cohorts someone can still book (open, with seats left).
        counts[m.key] = allCohorts.filter(c =>
          matchesPage(c) && c.mode === m.cohortFilter && c.status === 'open'
          && (c.remaining ?? 0) > 0 && c.isOpen !== false
      ).length;
    }
    return counts;
  }, [allCohorts, modes, courseSlug, cohortCourseSlug, cohortLevel, showAdvancedCohorts, liveSeatsStatus]);

  const handleTab = (key: string) => { setTab(key); onModeChange?.(key); };

  const handleRegister = (cohortId: number) => {
    const cohort = allCohorts.find((item) => item.id === cohortId);
    if (courseSlug === 'voiceover-advanced') {
      const trackName = cohort?.track ? TRACK_LABELS[cohort.track]?.[isEn ? 'en' : 'ar'] : undefined;
      const track = trackName ? ` · ${trackName}` : '';
      window.open(
        waLink(activeMode.waPhone, tr(
          `السلام عليكم، أرغب في بدء تجربة الأداء لمسار التعليق الصوتي المتقدّم${track} (${activeMode.label}).`,
          `Hello, I'd like to start the audition for the Advanced Voice-over Track${track} (${activeMode.label}).`,
        )),
        '_blank',
      );
      return;
    }
    // Navigate to the checkout page with course, cohort, and mode pre-selected
    const params = new URLSearchParams({
      course: courseSlug,
      cohort: String(cohortId),
      mode: activeMode.cohortFilter, // 'onsite' | 'live'
    });
    if (cohort?.track) params.set('track', cohort.track);
    window.location.href = `/checkout?${params.toString()}`;
  };

  const handleInterest = () => {
    window.open(waLink(activeMode.waPhone, activeMode.waMessage), '_blank');
  };

  return (
    <section id="cohorts" style={{ position: 'relative', overflow: 'hidden', isolation: 'isolate', background: CANVAS, padding: '80px 0', borderTop: `2px solid ${accMix(55)}`, borderBottom: `2px solid ${accMix(55)}` }}>
      <style>{KA_THEME_CSS}</style>
      {/* Dot grid */}
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
        <svg style={{ width:'100%', height:'100%', display:'block' }} preserveAspectRatio="none" viewBox="0 0 800 600">
          <defs>
            <pattern id="ka-cal" width="56" height="56" patternUnits="userSpaceOnUse">
              <circle cx="8" cy="8" r="1.6" fill="rgba(255,255,255,.055)" />
              <line x1="0" y1="0" x2="56" y2="0" stroke="rgba(255,255,255,.020)" strokeWidth="1" />
              <line x1="0" y1="0" x2="0" y2="56" stroke="rgba(255,255,255,.020)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="800" height="600" fill="url(#ka-cal)" />
        </svg>
      </div>
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: 1, pointerEvents: 'none', background: `radial-gradient(ellipse 62% 48% at 78% 6%, ${accMix(14)}, transparent 68%), radial-gradient(ellipse 54% 46% at 16% 94%, color-mix(in srgb, var(--k-honey) 9%, transparent), transparent 70%)` }} />

      <div style={{ ...WRAP, position: 'relative', zIndex: 3 }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <h2 style={{ fontFamily: F, fontWeight: 900, fontSize: 'clamp(24px,3vw,34px)', color: OFF, margin: '0 0 8px' }}>{tr('المواعيد المتاحة للتسجيل', 'Upcoming cohorts open for enrolment')}</h2>
          <p style={{ fontFamily: F, fontSize: 14, color: MUTED, margin: 0 }}>{tr('جميع المواعيد بتوقيت عمّان (GMT+3)', 'All times are Amman time (GMT+3)')}</p>
        </div>

        {/* A real student, in her own words (from her Kaseet video), right where the decision happens */}
        <a className="ka-voice" href="https://www.instagram.com/p/Dc1LJu-MOQl/" target="_blank" rel="noopener noreferrer"
          aria-label={tr('شاهد فيديو الطالبة على إنستغرام', 'Watch the student’s video on Instagram')}>
          <span className="ka-voice-img">
            <img src="/img/feedback/Dc1LJu-MOQl.jpg" alt="" loading="lazy" decoding="async" />
            <span className="ka-voice-play" aria-hidden="true"><Play size={12} fill="currentColor" strokeWidth={0} /></span>
          </span>
          <span className="ka-voice-txt">
            <q>{tr('ما كنت بتخيّل إنه عندي كل هاي القدرات', 'I never imagined I had all these abilities')}</q>
            <small>{tr('طالبة في كاسيت · شاهد الفيديو', 'Kaseet student · watch the video')}</small>
          </span>
        </a>

        {/* Mode tabs — only if > 1 mode */}
        {modes.length > 1 && (
          <div style={{ display: 'flex', gap: 12, marginBottom: 32, flexWrap: 'wrap' }}>
            {modes.map(m => {
              const active = tab === m.key;
              const ModeIcon = m.icon === 'map-pin' ? MapPin : m.icon === 'wifi' ? Wifi : Video;
              return (
                <button key={m.key} onClick={() => handleTab(m.key)} style={{ flex: 1, minWidth: 160, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderRadius: 16, cursor: 'pointer', background: active ? accMix(10) : 'var(--k-card)', border: `1.5px solid ${active ? ACC : 'var(--k-card-line)'}`, boxShadow: active ? `0 0 0 1px ${accMix(22)}` : 'none', transition: '.2s', fontFamily: F }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ width: 34, height: 34, borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', background: active ? ACC : 'rgb(var(--k-w) / .08)', color: active ? INK : 'rgb(var(--k-fg) / .55)', flexShrink: 0 }}><ModeIcon size={16} strokeWidth={1.8} /></span>
                    <div style={{ textAlign: 'start' }}>
                      <div style={{ fontFamily: F, fontWeight: 800, fontSize: 16, color: active ? ACC_T : OFF }}>{m.label}</div>
                      <div style={{ fontFamily: F, fontSize: 12, color: MUTED, marginTop: 1 }}>{openCounts[m.key] !== undefined ? cohortCountLabel(openCounts[m.key], isEn) : m.platform}</div>
                    </div>
                  </div>
                  {active && <div style={{ width: 8, height: 8, borderRadius: '50%', background: ACC, flexShrink: 0 }} />}
                </button>
              );
            })}
          </div>
        )}

        {/* Open cohorts, loading state, or empty state */}
        {liveSeatsStatus === 'loading' ? (
          <div style={{ textAlign: 'center', padding: '40px 20px', background: 'var(--k-card)', borderRadius: 'var(--k-radius)', border: '1px solid var(--k-card-line)', marginBottom: 28 }}>
            <CalendarDays size={32} color="currentColor" strokeWidth={1.5} style={{ marginBottom: 12, color: MUTED }} />
            <p style={{ fontFamily: F, fontWeight: 700, fontSize: 15, color: OFF, margin: 0 }}>{tr('جاري تحميل المواعيد…', 'Loading the schedule…')}</p>
          </div>
        ) : liveSeatsStatus === 'error' ? (
          <div style={{ textAlign: 'center', padding: '40px 20px', background: 'var(--k-card)', borderRadius: 'var(--k-radius)', border: '1px solid var(--k-card-line)', marginBottom: 28 }}>
            <CalendarDays size={32} color="currentColor" strokeWidth={1.5} style={{ marginBottom: 12, color: MUTED }} />
            <p style={{ fontFamily: F, fontWeight: 700, fontSize: 15, color: OFF, margin: '0 0 6px' }}>{tr('تعذر تحميل المواعيد حالياً', "We couldn't load the schedule right now")}</p>
            <p style={{ fontFamily: F, fontSize: 13, color: MUTED, margin: 0 }}>{tr('يرجى تحديث الصفحة بعد قليل', 'Please refresh the page in a moment')}</p>
          </div>
        ) : openCohorts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 20px', background: 'var(--k-card)', borderRadius: 'var(--k-radius)', border: '1px solid var(--k-card-line)', marginBottom: 28 }}>
            <CalendarDays size={32} color="currentColor" strokeWidth={1.5} style={{ marginBottom: 12, color: MUTED }} />
            <p style={{ fontFamily: F, fontWeight: 700, fontSize: 15, color: OFF, margin: '0 0 6px' }}>{tr('الدفعات القادمة ستُعلَن قريباً', 'New cohorts will be announced soon')}</p>
            <p style={{ fontFamily: F, fontSize: 13, color: MUTED, margin: '0 0 20px' }}>{tr('سجّل اهتمامك الآن وسيتواصل معك الفريق فور فتح التسجيلات', "Register your interest now and our team will contact you as soon as enrolment opens")}</p>
            <a href={waLink(activeMode.waPhone, activeMode.waMessage)} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: GOLD, color: ON_GOLD, fontFamily: F, fontWeight: 800, fontSize: 14, padding: '10px 24px', borderRadius: 10, textDecoration: 'none' }}>
              <MessageCircle size={15} strokeWidth={1.8} /> {tr('أبلغني فور الإطلاق', 'Notify me at launch')}
            </a>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 28 }}>
            {openCohorts.map(c => (
              <CohortRow key={c.id} c={c} onRegister={handleRegister} accentStyle={activeMode.accentStyle}
                currencyNote={activeMode.currencyNote} guaranteeNote={activeMode.guaranteeNote} requiresEvaluation={courseSlug === 'voiceover-advanced'} />
            ))}
          </div>
        )}

        {/* Running cohorts — collapsible */}
        {runCohorts.length > 0 && (
          <div style={{ borderRadius: 'var(--k-radius)', overflow: 'hidden', border: '1px solid var(--k-card-line)', marginBottom: 28 }}>
            <button onClick={() => setShowRun(v => !v)} style={{ width: '100%', background: 'var(--k-card)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <PlayCircle size={16} color="currentColor" strokeWidth={1.8} style={{ color: 'rgb(var(--k-fg) / .55)' }} />
                <span style={{ fontFamily: F, fontWeight: 700, fontSize: 14, color: 'rgb(var(--k-fg) / .75)' }}>{tr(runCohorts.length === 1 ? 'دفعة واحدة جارية حالياً' : runCohorts.length === 2 ? 'دفعتان جاريتان حالياً' : runCohorts.length <= 10 ? `${runCohorts.length} دفعات جارية حالياً` : `${runCohorts.length} دفعة جارية حالياً`, `${runCohorts.length} cohort${runCohorts.length === 1 ? '' : 's'} in progress`)}</span>
                <span style={{ fontFamily: F, fontSize: 12, color: 'rgb(var(--k-fg) / .6)', fontWeight: 400 }}>{tr('— بدأت ولا يمكن الانضمام إليها', '— already started, closed to new students')}</span>
              </div>
              <ChevronDown size={16} color="currentColor" strokeWidth={2} style={{ color: MUTED, transform: showRun ? 'rotate(180deg)' : 'none', transition: 'transform .3s', flexShrink: 0 }} />
            </button>
            {showRun && (
              <div style={{ background: SUNK, padding: '12px 16px', borderTop: '1px solid rgb(var(--k-w) / .05)' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {runCohorts.map(c => <CohortRow key={c.id} c={c} onRegister={handleRegister} accentStyle={activeMode.accentStyle} />)}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Performance assessment — intentionally below the schedule */}
        {admission && advisors && <AdmissionSection admission={admission} advisors={advisors} embedded />}

        {/* Wajeez partner chip */}
        <div style={{ marginTop: 0, padding: '14px 20px', borderRadius: 12, background: 'var(--k-card)', border: '1px solid var(--k-card-line)', display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <GraduationCap size={20} color={ACC} strokeWidth={1.8} />
          <div>
            <span style={{ fontFamily: F, fontWeight: 700, fontSize: 13, color: OFF }}>{tr('شهادة معتمدة من تطبيق ', 'Certificate accredited by the ')}</span>
            <a href="https://wajeez.com/" target="_blank" rel="noopener noreferrer" style={{ fontFamily: F, fontWeight: 700, fontSize: 13, color: ACC_T, textDecoration: 'none' }}>{tr('وجيز', 'Wajeez')}</a>
            {isEn && <span style={{ fontFamily: F, fontWeight: 700, fontSize: 13, color: OFF }}> app</span>}
            <span style={{ fontFamily: F, fontSize: 12, color: MUTED, marginInlineStart: 8 }}>{tr('— أكبر منصة صوتية في الشرق الأوسط', '— the largest audio platform in the Middle East')}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════════════════════════
   § Shared section title
   ══════════════════════════════════════════════════════════════ */
function SecTitle({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 32 }}>
      <div style={{ width: 4, height: 30, background: ACC, borderRadius: 4, flexShrink: 0 }} />
      <h2 style={{ fontFamily: F, fontWeight: 900, fontSize: 'clamp(22px,2.6vw,30px)', color: INK, margin: 0 }}>{children}</h2>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   § About — description + advisors + goals
   ══════════════════════════════════════════════════════════════ */
function AboutSection({ programDescription, advisors, goals, compact }: {
  programDescription: string; advisors: AdvisorConfig[]; goals: GoalConfig[]; compact?: boolean;
}) {
  const { tr, isEn } = useLang();
  return (
    <section style={{ background: CREAM, padding: '80px 0' }}>
      <div style={{ ...WRAP }}>
        <SecTitle>{tr('نبذة عن البرنامج وأهدافه', 'About the programme and its goals')}</SecTitle>
        <div className="ka-about-grid" style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: 24, marginBottom: 48, alignItems: 'stretch' }}>
          {/* Description */}
          <div style={{ background: CREAM_CARD, border: `1px solid ${CREAM_LINE}`, borderRadius: 'var(--k-radius)', padding: '28px 32px', boxShadow: '0 4px 16px rgba(24,32,47,.05)', display: 'flex', alignItems: 'center' }}>
            <p style={{ fontFamily: F, fontSize: 16, color: INK2, lineHeight: 2.1, margin: 0 }}>{programDescription}</p>
          </div>
          {/* Advisors */}
          <div style={{ background: 'var(--k-card)', border: '1px solid var(--k-card-line)', borderRadius: 'var(--k-radius)', padding: '24px 22px', boxShadow: 'var(--ka-panel-shadow, 0 16px 48px rgba(24,32,47,.22))', display: 'flex', flexDirection: 'column' }}>
            <div style={{ marginBottom: 16 }}>
              <h3 style={{ fontFamily: F, fontWeight: 900, fontSize: 'clamp(15px,1.6vw,19px)', color: OFF, margin: '0 0 5px' }}>{tr('هل تحتاج مساعدة في التسجيل؟', 'Need help enrolling?')}</h3>
              <p style={{ fontFamily: F, fontSize: 12.5, color: MUTED, margin: 0 }}>{tr('تواصل مع مستشاراتنا الأكاديميات مباشرة — نحن هنا للمساعدة', 'Talk directly to our academic advisors — we’re here to help')}</p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
              {advisors.map(({ name, role, img, href }) => (
                <a key={name} href={href} target="_blank" rel="noopener noreferrer"
                  style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'rgb(var(--k-w) / .05)', border: '1px solid rgb(var(--k-w) / .10)', borderRadius: 14, padding: '12px 16px', textDecoration: 'none', transition: 'background .18s, border-color .18s, transform .18s', flex: 1 }}
                  onMouseEnter={e => Object.assign(e.currentTarget.style, { background:accMix(10), borderColor:accMix(38), transform:'translateY(-2px)' })}
                  onMouseLeave={e => Object.assign(e.currentTarget.style, { background:'rgb(var(--k-w) / .05)', borderColor:'rgb(var(--k-w) / .10)', transform:'none' })}
                >
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    <img src={img} alt={name} loading="lazy" decoding="async" style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover', objectPosition: 'center top', border: `2px solid ${accMix(45)}` }} />
                    <span style={{ position: 'absolute', bottom: 1, right: 1, width: 10, height: 10, borderRadius: '50%', background: '#22c55e', border: '2px solid var(--k-card)' }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontFamily: F, fontWeight: 800, fontSize: 14, color: OFF }}>{name}</div>
                    <div style={{ fontFamily: F, fontSize: 11.5, color: MUTED, marginTop: 2 }}>{role}</div>
                    <div style={{ fontFamily: F, fontSize: 11.5, color: ACC_T, marginTop: 3, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <MessageCircle size={11} strokeWidth={1.8} /> {tr('تواصل عبر واتساب', 'Chat on WhatsApp')}
                    </div>
                  </div>
                  {isEn
                    ? <ArrowRight size={15} strokeWidth={2} color="currentColor" style={{ flexShrink: 0, color: MUTED }} />
                    : <ArrowLeft size={15} strokeWidth={2} color="currentColor" style={{ flexShrink: 0, color: MUTED }} />}
                </a>
              ))}
            </div>
          </div>
        </div>
        {/* Goals */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
          <div style={{ width: 4, height: 26, background: ACC, borderRadius: 4, flexShrink: 0 }} />
          <h3 style={{ fontFamily: F, fontWeight: 900, fontSize: 'clamp(18px,2.2vw,24px)', color: INK, margin: 0 }}>{tr('الأهداف المتحققة', 'What you’ll achieve')}</h3>
        </div>
        {compact ? (
          <ul className="ka-goals-chips" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, listStyle: 'none', padding: 0, margin: 0 }}>
            {goals.map(({ icon, title }) => (
              <li key={title} style={{ display: 'inline-flex', alignItems: 'center', gap: 9, background: CREAM_CARD, border: `1px solid ${CREAM_LINE}`, borderRadius: 999, padding: '8px 16px 8px 10px' }}>
                <span style={{ width: 30, height: 30, borderRadius: '50%', background: accMix(16), color: ACC_INK, display: 'grid', placeContent: 'center', flexShrink: 0 }}>{icon}</span>
                <span style={{ fontFamily: F, fontWeight: 800, fontSize: 14, color: INK }}>{title}</span>
              </li>
            ))}
          </ul>
        ) : (
        <div className="ka-goals-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
          {goals.map(({ icon, title, text }) => (
            <div key={title} className="k-spot" style={{ ['--spot' as string]: ACC, background: CREAM_CARD, border: `1px solid ${CREAM_LINE}`, borderRadius: 'var(--k-radius)', padding: '18px 16px', boxShadow: '0 4px 14px rgba(24,32,47,.05)', transition: 'transform .22s, box-shadow .22s, border-color .22s' }}
              onMouseEnter={e => Object.assign((e.currentTarget as HTMLElement).style, { transform:'translateY(-3px)', boxShadow:'0 12px 28px rgba(24,32,47,.10)', borderColor:accMix(40) })}
              onMouseLeave={e => Object.assign((e.currentTarget as HTMLElement).style, { transform:'none', boxShadow:'0 4px 14px rgba(24,32,47,.05)', borderColor:CREAM_LINE })}
            >
              <div style={{ width: 38, height: 38, borderRadius: 10, background: accMix(16), color: ACC_INK, display: 'grid', placeContent: 'center', marginBottom: 12 }}>{icon}</div>
              <h4 style={{ fontFamily: F, fontWeight: 800, fontSize: 13.5, color: INK, margin: '0 0 6px' }}>{title}</h4>
              <p style={{ fontFamily: F, fontSize: 12.5, color: INK2, lineHeight: 1.75, margin: 0 }}>{text}</p>
            </div>
          ))}
        </div>
        )}
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════════════════════════
   § Outcomes
   ══════════════════════════════════════════════════════════════ */
function OutcomesSection({ outcomes, graduationProject, modeLabel }: {
  outcomes: OutcomeConfig[];
  graduationProject?: CoursePageLayoutProps['graduationProject'];
  /** Shown when the section changes with the picked mode, so the reader knows which one this is. */
  modeLabel?: string;
}) {
  const { tr } = useLang();
  return (
    <section style={{ background: CREAM, padding: '80px 0', borderTop: `1px solid ${CREAM_LINE}` }}>
      <div style={{ ...WRAP }}>
        <SecTitle>{tr('المخرجات التدريبية المتوقّعة', 'What you’ll walk away with')}</SecTitle>
        {modeLabel && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, margin: '-6px 0 20px', padding: '6px 12px', borderRadius: 999, background: accMix(14), color: ACC_INK, fontFamily: F, fontWeight: 800, fontSize: 12.5 }}>
            {tr('تعرض الآن:', 'Showing:')} {modeLabel}
          </div>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 16, marginBottom: graduationProject ? 40 : 0 }}>
          {outcomes.map(({ n, icon, title, text }) => (
            <div key={title} className="k-spot" style={{ ['--spot' as string]: ACC, background: CREAM_CARD, border: `1px solid ${CREAM_LINE}`, borderRadius: 'var(--k-radius)', padding: '26px 24px', boxShadow: '0 12px 34px rgba(24,32,47,.07)', transition: 'transform .25s, box-shadow .25s, border-color .25s' }}
              onMouseEnter={e => Object.assign((e.currentTarget as HTMLElement).style, { transform:'translateY(-3px)', boxShadow:'0 18px 44px rgba(24,32,47,.12)', borderColor:accMix(40) })}
              onMouseLeave={e => Object.assign((e.currentTarget as HTMLElement).style, { transform:'none', boxShadow:'0 12px 34px rgba(24,32,47,.07)', borderColor:CREAM_LINE })}
            >
              {n ? (
                /* numbered card — ordinal badge smaller than heading */
                <div style={{ display: 'inline-flex', alignItems: 'center', background: accMix(13), border: `1px solid ${accMix(32)}`, borderRadius: 8, padding: '3px 11px', marginBottom: 16 }}>
                  <span style={{ fontFamily: FP, fontWeight: 700, fontSize: 12, color: ACC_INK, letterSpacing: '0.06em' }}>{n}</span>
                </div>
              ) : icon ? (
                <div style={{ width: 46, height: 46, borderRadius: 13, background: accMix(16), color: ACC_INK, display: 'grid', placeContent: 'center', marginBottom: 16 }}>{icon}</div>
              ) : null}
              <h3 style={{ fontFamily: F, fontWeight: 800, fontSize: n ? 19 : 15, color: INK, margin: '0 0 8px' }}>{title}</h3>
              <p style={{ fontFamily: F, fontSize: 13.5, color: INK2, lineHeight: 1.75, margin: 0 }}>{text}</p>
            </div>
          ))}
        </div>

        {graduationProject && (
          <div className="course-featured" style={{ position: 'relative', background: CREAM_CARD, border: '2px solid transparent', borderRadius: 'var(--k-radius)', padding: 'clamp(24px,3vw,36px)', boxShadow: '0 22px 60px rgba(24,32,47,.12)' }}>
            <span className="k-ring" aria-hidden="true" />
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: accMix(16), display: 'grid', placeContent: 'center', flexShrink: 0 }}>
                <GraduationCap size={22} strokeWidth={1.8} color={ACC_INK} />
              </div>
              <h3 style={{ fontFamily: F, fontWeight: 900, fontSize: 'clamp(17px,2vw,21px)', color: INK, margin: 0 }}>{graduationProject.title ?? tr('مشروع التخرّج · الإنتاج الفعلي في الاستوديو', 'Graduation project · real production in the studio')}</h3>
            </div>
            {graduationProject.intro && (
              <p style={{ fontFamily: F, fontSize: 14, color: INK2, lineHeight: 1.8, margin: '0 0 24px' }}
                dangerouslySetInnerHTML={{ __html: graduationProject.intro }} />
            )}
            {graduationProject.sessions && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12, marginBottom: 20 }}>
                {graduationProject.sessions.map(({ num, title, body }) => (
                  <div key={num} style={{ background: CREAM, borderRadius: 14, padding: 18, border: `1px solid ${CREAM_LINE}` }}>
                    <div style={{ width: 32, height: 32, borderRadius: 9, background: accMix(16), display: 'grid', placeContent: 'center', marginBottom: 10, fontFamily: FP, fontWeight: 700, fontSize: 13, color: ACC_INK }}>{num}</div>
                    <h4 style={{ fontFamily: F, fontWeight: 800, fontSize: 13.5, color: INK, margin: '0 0 6px' }}>{title}</h4>
                    <p style={{ fontFamily: F, fontSize: 13, color: INK2, margin: 0, lineHeight: 1.7 }}>{body}</p>
                  </div>
                ))}
              </div>
            )}
            {graduationProject.finalOutput && (
              <div style={{ background: accMix(10), borderRadius: 12, padding: '14px 18px', display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <GraduationCap size={18} strokeWidth={1.8} color={ACC_INK} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div style={{ fontFamily: F, fontWeight: 800, fontSize: 13.5, color: ACC_INK, marginBottom: 3 }}>{tr('المخرج النهائي', 'Final deliverable')}</div>
                  <p style={{ fontFamily: F, fontSize: 13, color: INK2, margin: 0, lineHeight: 1.7 }}>{graduationProject.finalOutput}</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════════════════════════
   § Curriculum
   ══════════════════════════════════════════════════════════════ */
function CurriculumSection({ curriculumModes, brochureHref, brochureLabel, activeKey, onModeChange }: {
  curriculumModes: CurriculumModeConfig[];
  brochureHref?: string; brochureLabel?: string;
  activeKey?: string; onModeChange?: (key: string) => void;
}) {
  const { tr } = useLang();
  const [ownTab, setOwnTab] = useState(curriculumModes[0].key);
  const followsPage = !!activeKey && curriculumModes.some(m => m.key === activeKey);
  const tab = followsPage ? activeKey! : ownTab;
  const setTab = (key: string) => { setOwnTab(key); if (followsPage) onModeChange?.(key); };
  const current = curriculumModes.find(m => m.key === tab) ?? curriculumModes[0];
  const accentCol  = current.accentStyle === 'teal' ? TEAL_TEXT : HONEY_INK;
  const accentBg   = current.accentStyle === 'teal' ? 'rgba(62,90,128,.11)' : honeyMix(14);
  const accentBord = current.accentStyle === 'teal' ? 'rgba(62,90,128,.28)' : honeyMix(40);

  return (
    <section className="ka-curriculum" style={{ background: CREAM, padding: '80px 0', borderTop: `1px solid ${CREAM_LINE}` }}>
      <div style={{ ...WRAP }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginBottom: 32 }}>
          <SecTitle>{tr('الخطة الدراسية', 'Curriculum')}</SecTitle>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {brochureHref && (
              <a href={brochureHref} download style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'transparent', border: `1px solid ${CREAM_LINE}`, borderRadius: 10, padding: '8px 16px', cursor: 'pointer', fontFamily: F, fontWeight: 700, fontSize: 13, color: INK2, textDecoration: 'none', transition: 'background .15s' }}
                onMouseEnter={e => ((e.currentTarget as HTMLElement).style.background = 'rgba(24,32,47,.05)')}
                onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = 'transparent')}
              >
                <Download size={15} strokeWidth={1.8} color={INK2} /> {tr('تحميل الكتيّب', 'Download brochure')}
              </a>
            )}
            <button
              onClick={() => {
                document.body.classList.add('ka-print-curriculum-only');
                window.print();
                // afterprint fires reliably in Firefox; in Chrome it sometimes doesn't.
                // The setTimeout fallback ensures the class is always removed.
                const cleanup = () => document.body.classList.remove('ka-print-curriculum-only');
                window.addEventListener('afterprint', cleanup, { once: true });
                setTimeout(cleanup, 4000);
              }}
              style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'transparent', border: `1px solid ${CREAM_LINE}`, borderRadius: 10, padding: '8px 16px', cursor: 'pointer', fontFamily: F, fontWeight: 700, fontSize: 13, color: INK2, transition: 'background .15s' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(24,32,47,.05)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
            >
              <Printer size={15} strokeWidth={1.8} color={INK2} /> {tr('طباعة المنهج', 'Print curriculum')}
            </button>
          </div>
        </div>

        {/* Mode tabs — only if > 1 */}
        {curriculumModes.length > 1 && (
          <div className="ka-curriculum-tabs" style={{ display: 'flex', gap: 8, marginBottom: 28, background: CHIP, borderRadius: 14, padding: 4 }}>
            {curriculumModes.map(m => {
              const TabIcon = m.icon === 'map-pin' ? MapPin : Wifi;
              const active = tab === m.key;
              const activeBg = m.accentStyle === 'teal' ? TEAL : HONEY_INK;
              const activeFg = m.accentStyle === 'teal' ? '#fff' : 'var(--ka-on-honey)';
              return (
                <button key={m.key} onClick={() => setTab(m.key)} style={{ flex: 1, padding: '11px 0', borderRadius: 11, border: 'none', cursor: 'pointer', fontFamily: F, fontWeight: 700, fontSize: 13.5, transition: '.18s', background: active ? activeBg : 'transparent', color: active ? activeFg : INK2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                  <TabIcon size={14} strokeWidth={1.8} />{m.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Lecture cards */}
        <div className="ka-curriculum-cards" style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 10, marginBottom: 16 }}>
          {current.lectures.map((lec, i) => (
            <div key={`${tab}-${i}`} style={{ background: CREAM_CARD, border: `1px solid ${CREAM_LINE}`, borderRadius: 14, padding: '16px 18px', boxShadow: '0 3px 10px rgba(24,32,47,.05)', display: 'flex', gap: 14, alignItems: 'flex-start' }}>
              <div style={{ width: 34, height: 34, borderRadius: 9, flexShrink: 0, background: accentBg, border: `1px solid ${accentBord}`, display: 'grid', placeContent: 'center', fontFamily: FP, fontWeight: 800, fontSize: 13, color: accentCol }}>
                {String(i + 1).padStart(2, '0')}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: F, fontWeight: 800, fontSize: 13.5, color: INK, marginBottom: 5 }}>{lec.title}</div>
                <p style={{ fontFamily: F, fontSize: 12.5, color: INK2, lineHeight: 1.75, margin: 0 }}>{lec.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Note strip */}
        <div style={{ background: accentBg, border: `1px solid ${accentBord}`, borderRadius: 12, padding: '12px 16px', display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: current.gradNote ? 10 : 0 }}>
          <Mic size={15} strokeWidth={1.8} color={accentCol} style={{ flexShrink: 0, marginTop: 2 }} />
          <p style={{ fontFamily: F, fontSize: 13, color: accentCol, fontWeight: 600, margin: 0, lineHeight: 1.7 }}>{current.note}</p>
        </div>

        {/* Grad note */}
        {current.gradNote && (
          <div style={{ background: 'rgba(62,90,128,.08)', border: '1px solid rgba(62,90,128,.28)', borderRadius: 12, padding: '12px 16px', display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <GraduationCap size={15} strokeWidth={1.8} color={TEAL_TEXT} style={{ flexShrink: 0, marginTop: 2 }} />
            <p style={{ fontFamily: F, fontSize: 13, color: 'var(--ka-teal-text)', fontWeight: 700, margin: 0, lineHeight: 1.7 }}>{current.gradNote}</p>
          </div>
        )}
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════════════════════════
   § Trainers
   ══════════════════════════════════════════════════════════════ */
function BadgeChip({ badge }: { badge: { label: string; type: BadgeType } }) {
  const styles: Record<BadgeType, React.CSSProperties> = {
    achieve: { background: honeyMix(16), color: HONEY_INK, border: `1px solid ${honeyMix(40)}` },
    cert:    { background: 'rgba(62,90,128,.16)', color: 'var(--ka-teal-text)',    border: '1px solid rgba(62,90,128,.22)' },
    qual:    { background: CHIP,   color: INK2,    border: `1px solid ${CREAM_LINE}` },
  };
  const Icon = badge.type === 'achieve' ? Award : badge.type === 'cert' ? ShieldCheck : GraduationCap;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, borderRadius: 999, padding: '3px 10px', fontFamily: F, fontWeight: 700, fontSize: 11.5, ...styles[badge.type] }}>
      <Icon size={12} strokeWidth={1.8} />{badge.label}
    </span>
  );
}

function TrainersSection({ trainers, compact }: { trainers: TrainerConfig[]; compact?: boolean }) {
  const { tr, isEn } = useLang();
  return (
    <section style={{ background: CREAM, padding: '80px 0', borderTop: `1px solid ${CREAM_LINE}`, position: 'relative', overflow: 'hidden' }}>
      <div aria-hidden="true" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 220, zIndex: 0, pointerEvents: 'none', backgroundImage: 'linear-gradient(to right, rgba(24,32,47,.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(24,32,47,.045) 1px, transparent 1px)', backgroundSize: '56px 56px', WebkitMaskImage: 'linear-gradient(to bottom, #000, transparent 62%)', maskImage: 'linear-gradient(to bottom, #000, transparent 62%)' }} />
      <div style={{ ...WRAP, position: 'relative', zIndex: 1 }}>
        <SecTitle>{tr('خبراؤنا في التدريس', 'Meet your trainers')}</SecTitle>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {trainers.map(({ img, name, title, bio, badges, href }) => (
            <div key={name} style={{ background: CREAM_CARD, border: `1px solid ${CREAM_LINE}`, borderRadius: 'var(--k-radius)', overflow: 'hidden', boxShadow: '0 8px 28px rgba(24,32,47,.07)' }}>
              <div style={{ padding: '24px 28px', display: 'flex', alignItems: 'flex-start', gap: 22 }}>
                <img src={img} alt={name} loading="lazy" decoding="async" style={{ width: 88, height: 88, borderRadius: '50%', objectFit: 'cover', objectPosition: 'center top', border: `3px solid ${accMix(45)}`, flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0, paddingTop: 2 }}>
                  <div style={{ fontFamily: F, fontWeight: 900, fontSize: 20, color: INK, marginBottom: 5 }}>{name}</div>
                  <div style={{ fontFamily: F, fontWeight: 600, fontSize: 13.5, color: ACC_INK, marginBottom: 14 }}>{title}</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                    {badges.map(b => <BadgeChip key={b.label} badge={b} />)}
                  </div>
                </div>
              </div>
              {compact && href ? (
                <Link href={href} className="ka-tr-more" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, background: CREAM, borderTop: `1px solid ${CREAM_LINE}`, padding: '14px 28px', fontFamily: F, fontWeight: 800, fontSize: 14, color: ACC_INK, textDecoration: 'none' }}>
                  {tr('اقرأ السيرة الكاملة', 'Read the full bio')}
                  {isEn ? <ArrowRight size={16} strokeWidth={2.2} /> : <ArrowLeft size={16} strokeWidth={2.2} />}
                </Link>
              ) : (
              <div style={{ background: CREAM, borderTop: `1px solid ${CREAM_LINE}`, padding: '16px 28px' }}>
                <p style={{ fontFamily: F, fontSize: 14, color: INK2, lineHeight: 1.95, margin: 0 }}>{bio}</p>
              </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════════════════════════
   § Hero
   ══════════════════════════════════════════════════════════════ */
function HeroSection({ props, activeMode, openCounts, onModeChange, onShare }: {
  props: CoursePageLayoutProps;
  activeMode: string;
  openCounts: Record<string, number>;
  onModeChange: (key: string) => void;
  onShare: () => void;
}) {
  const { modes, title, categoryBadge, levelBadge, description, heroImage, heroImagePosition, heroTrainers } = props;
  const { tr, isEn } = useLang();
  const isSingle = modes.length === 1;

  const scrollToCohorts = (key: string) => {
    onModeChange(key);
    setTimeout(() => {
      const el = document.getElementById('cohorts');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const activeModeConfig = modes.find(m => m.key === activeMode) ?? modes[0];

  // Fact badges for active mode
  const badges = [
    activeModeConfig.badgeSeats    && { icon: <Users size={16} strokeWidth={1.8} />,        label: activeModeConfig.badgeSeats },
    activeModeConfig.badgeMeetings && { icon: <CalendarDays size={16} strokeWidth={1.8} />, label: activeModeConfig.badgeMeetings },
    activeModeConfig.badgeHours    && { icon: <Clock size={16} strokeWidth={1.8} />,        label: activeModeConfig.badgeHours },
    { icon: <Globe size={16} strokeWidth={1.8} />, label: tr('عربي', 'Taught in Arabic') },
  ].filter(Boolean) as { icon: React.ReactNode; label: string }[];

  // Brochures: collect per mode
  const brochures = modes.flatMap(m => m.brochure ? [{ ...m.brochure, modeKey: m.key }] : []);

  // Installment chip — always green for all courses
  const installChip: React.CSSProperties = { background: 'rgba(34,197,94,.12)', border: '1px solid rgba(34,197,94,.32)', color: '#16a34a' };

  return (
    <section className="sec--hero" data-nav-theme="light" style={{ background: CREAM, paddingTop: 'clamp(72px,9vw,110px)', paddingBottom: 60 }}>
      <div style={{ ...WRAP }}>

        {/* Breadcrumb */}
        <div style={{ marginBottom: 24 }}>
          <PageBreadcrumb
            crumbs={[
              { label: tr('الرئيسية', 'Home'), href: '/' },
              { label: tr('الدورات', 'Courses'), href: '/#courses' },
              { label: title },
            ]}
            theme="dark"
          />
        </div>

        <div className="ka-hero-grid" style={{ display: 'grid', gridTemplateColumns: '1fr min(400px,38vw)', gap: 'clamp(24px,4vw,56px)', alignItems: 'start' }}>

          {/* ─── Right: text ─── */}
          <div>
            {/* Phone only: the course photo comes first */}
            <div className="ka-hero-mcover" aria-hidden="true">
              <img src={heroImage} alt="" fetchPriority="high" decoding="async" style={{ objectPosition: heroImagePosition ?? 'center' }} />
            </div>
            {/* Badges row */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
              <span style={{ fontFamily: F, fontSize: 12, fontWeight: 700, color: ACC_INK, background: accMix(13), border: `1px solid ${accMix(38)}`, borderRadius: 999, padding: '3px 12px' }}>
                {categoryBadge}
              </span>
              {levelBadge && (
                <span style={{ fontFamily: F, fontSize: 12, fontWeight: 700, color: INK2, background: CHIP, border: `1px solid ${CREAM_LINE}`, borderRadius: 999, padding: '3px 12px' }}>
                  {levelBadge}
                </span>
              )}
            </div>

            <h1 style={{ fontFamily: F, fontWeight: 900, fontSize: 'clamp(26px,3.8vw,46px)', color: INK, margin: '0 0 16px', lineHeight: 1.2 }}>{title}</h1>
            <p style={{ fontFamily: F, fontSize: 'clamp(14px,1.5vw,17px)', color: INK2, lineHeight: 1.85, margin: '0 0 28px', maxWidth: 560 }}>{description}</p>

            {/* Fact badges + وجيز */}
            <div className="ka-hero-facts" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 28 }}>
              {badges.map(({ icon, label }) => (
                <span key={label} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: CHIP, border: `1px solid ${CREAM_LINE}`, borderRadius: 999, padding: '6px 13px', fontFamily: F, fontWeight: 700, fontSize: 12.5, color: INK2 }}>
                  <span style={{ color: ACC_INK }}>{icon}</span>{label}
                </span>
              ))}
              <a href="https://wajeez.com/" target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(62,90,128,.10)', border: '1px solid rgba(62,90,128,.32)', borderRadius: 999, padding: '6px 13px', fontFamily: F, fontWeight: 700, fontSize: 12.5, color: WAJIZ_GREEN, textDecoration: 'none' }}>
                <Award size={16} strokeWidth={1.8} />{tr('شهادة معتمدة من وجيز', 'Wajeez-accredited certificate')}
              </a>
            </div>

            {/* Mode picker — single: one card · dual: two radio cards */}
            <div role="radiogroup" style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 520 }}>
              {modes.map(m => {
                const active = m.key === activeMode;
                const isGold = m.accentStyle === 'gold';
                const ModeIcon = m.icon === 'map-pin' ? MapPin : m.icon === 'wifi' ? Wifi : Video;
                const cardBg = active ? (isGold ? ONSITE_BG : ONLINE_BG) : 'rgba(24,32,47,.03)';
                const cardBorder = active
                  ? (isGold ? HONEY : 'rgba(62,90,128,.60)')
                  : (isGold ? honeyMix(30) : 'rgba(62,90,128,.24)');
                const priceColor = active ? (isGold ? GOLD : TEAL_TEXT) : INK2;
                const iconBg = active ? (isGold ? HONEY : TEAL) : (isGold ? honeyMix(18) : 'rgba(62,90,128,.14)');
                const iconColor = active ? (isGold ? ON_GOLD : '#fff') : (isGold ? HONEY_INK : TEAL_TEXT);
                const labelColor = active ? (isGold ? HONEY_INK : TEAL_TEXT) : INK;
                const shadow = active ? (isGold ? `0 4px 18px ${honeyMix(30)}` : '0 4px 18px rgba(62,90,128,.16)') : 'none';
                const subtitle = isSingle ? m.platform : (openCounts[m.key] !== undefined ? cohortCountLabel(openCounts[m.key], isEn) : m.platform);

                return (
                  <button key={m.key} role="radio" aria-checked={active}
                    onClick={() => onModeChange(m.key)}
                    style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, background: cardBg, border: `2px solid ${cardBorder}`, borderRadius: 14, padding: '14px 18px', cursor: 'pointer', transition: '.22s', boxShadow: shadow }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ width: 38, height: 38, borderRadius: 10, display: 'grid', placeContent: 'center', flexShrink: 0, background: iconBg, color: iconColor }}>
                        <ModeIcon size={18} strokeWidth={1.8} />
                      </div>
                      <div style={{ textAlign: 'start' }}>
                        <div style={{ fontFamily: F, fontWeight: 800, fontSize: 15, color: labelColor }}>{m.label}</div>
                        <div style={{ fontFamily: F, fontSize: 12, color: INK2, opacity: .7 }}>{subtitle}</div>
                      </div>
                    </div>
                    <div style={{ direction: 'ltr', textAlign: isEn ? 'right' : 'left', flexShrink: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                        <span style={{ fontFamily: FP, fontWeight: 900, fontSize: 24, color: priceColor }}>{m.price}</span>
                        {m.currency && <span style={{ fontFamily: F, fontWeight: 600, fontSize: 12, color: INK2 }}>{m.currency}</span>}
                        {m.strikePrice && <span style={{ fontFamily: FP, fontSize: 12, color: INK2, opacity: .42, textDecoration: 'line-through' }}>{m.strikePrice}</span>}
                      </div>
                      <LocalPrice jod={m.currency === 'JOD' ? Number(m.price) || null : null} usd={m.currency === '$' ? Number(m.price) || null : null} style={{ display: 'block', color: INK2, fontSize: 12 }} />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* One main action: go to the dates and book */}
            <button type="button" className="ka-hero-book" onClick={() => scrollToCohorts(activeMode)}
              style={{ marginTop: 16, width: '100%', maxWidth: 520, height: 54, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, background: GOLD, color: '#0F172A', border: 0, borderRadius: 14, cursor: 'pointer', fontFamily: F, fontWeight: 900, fontSize: 16, boxShadow: '0 10px 26px -12px rgba(255,193,7,.8)' }}>
              {tr('احجز مقعدك', 'Book your seat')}
              {isEn ? <ArrowRight size={18} strokeWidth={2.2} /> : <ArrowLeft size={18} strokeWidth={2.2} />}
            </button>

            {/* Brochure downloads — quiet links, not buttons */}
            {brochures.length > 0 && (
              <div style={{ marginTop: 14, display: 'flex', gap: 18, flexWrap: 'wrap', maxWidth: 520, justifyContent: 'center' }}>
                {(brochures.length > 1 ? brochures.filter(b => b.modeKey === activeMode) : brochures).map(({ href, style: s }, idx) => {
                  const isGold = (s ?? 'gold') === 'gold';
                  const displayLabel = brochures.length === 1
                    ? tr('تحميل الكتيّب', 'Download brochure')
                    : isGold ? tr('تحميل كتيّب الحضوري', 'Download the in-person brochure') : tr('تحميل كتيّب المباشر عن بُعد', 'Download the live remote brochure');
                  return (
                    <a key={idx} href={href} download style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 2px', fontFamily: F, fontWeight: 700, fontSize: 13, color: INK2, textDecoration: 'underline', textUnderlineOffset: 4, textDecorationColor: CREAM_LINE }}>
                      <Download size={14} strokeWidth={2} /> {displayLabel}
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          {/* ─── Left: sticky card ─── */}
          <div className="ka-hero-sticky" style={{ position: 'sticky', top: 84 }}>
            <div style={{ background: CREAM_CARD, border: `1px solid ${CREAM_LINE}`, borderRadius: 'var(--k-radius)', overflow: 'hidden', boxShadow: '0 20px 56px rgba(24,32,47,.14)' }}>
              {/* Cover */}
              <div className="ka-hero-cardcover" style={{ aspectRatio: '4/3', overflow: 'hidden' }}>
                <img src={heroImage} alt={title} fetchPriority="high" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: heroImagePosition ?? 'center' }} />
              </div>
              {/* Trainers strip */}
              {heroTrainers.length > 0 && (
                <div style={{ borderBottom: `1px solid ${CREAM_LINE}` }}>
                  <div style={{ padding: '10px 18px 4px', fontFamily: F, fontSize: 11, fontWeight: 700, color: INK2, textTransform: 'uppercase', letterSpacing: '.07em' }}>
                    {heroTrainers.length === 1 ? tr('المدرّب', 'Trainer') : tr('المدرّبون', 'Trainers')}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '0 18px 14px' }}>
                    {heroTrainers.map(({ img, name }) => (
                      <div key={name} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <img src={img} alt={name} loading="lazy" decoding="async" style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover', objectPosition: 'center top', border: `2px solid ${accMix(45)}`, flexShrink: 0 }} />
                        <span style={{ fontFamily: F, fontWeight: 700, fontSize: 13.5, color: INK }}>{name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {/* Installment + Share */}
              <div style={{ padding: '12px 18px', display: 'flex', alignItems: 'center', gap: 8 }}>
                {/* Deposit booking exists only for in-person (JOD) courses; live is paid in full. */}
                {activeModeConfig.cohortFilter === 'onsite' && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, borderRadius: 999, padding: '8px 12px', fontFamily: F, fontWeight: 700, fontSize: 12.5, flex: 1, justifyContent: 'center', whiteSpace: 'nowrap', ...installChip }}>
                    <CreditCard size={14} strokeWidth={1.8} /> {tr('احجز بعربون 50 د.أ', 'Book with a 50 JOD deposit')}
                  </span>
                )}
                <button onClick={onShare} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: accMix(14), border: `1px solid ${accMix(38)}`, borderRadius: 999, padding: '8px 12px', cursor: 'pointer', fontFamily: F, fontWeight: 700, fontSize: 12.5, color: ACC_INK, transition: 'filter .15s', flex: 1, justifyContent: 'center', whiteSpace: 'nowrap' }}
                  onMouseEnter={e => (e.currentTarget.style.filter = 'brightness(1.08)')}
                  onMouseLeave={e => (e.currentTarget.style.filter = 'none')}
                >
                  <Share2 size={13} strokeWidth={1.8} /> {tr('مشاركة الدورة', 'Share course')}
                </button>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════════════════════════
   § Advanced tracks
   ══════════════════════════════════════════════════════════════ */
function TracksSection({ tracks }: { tracks: NonNullable<CoursePageLayoutProps['tracks']> }) {
  const { tr } = useLang();
  return (
    <section style={{ background: CREAM, padding: '80px 0', borderTop: `1px solid ${CREAM_LINE}` }}>
      <div style={{ ...WRAP }}>
        <SecTitle>{tracks.title}</SecTitle>
        <p style={{ fontFamily: F, fontSize: 16, color: INK2, lineHeight: 2, margin: '-16px 0 8px' }}>{tracks.subtitle}</p>
        <p style={{ fontFamily: F, fontSize: 14, color: INK2, lineHeight: 2, margin: '0 0 28px', maxWidth: 820 }}>{tracks.intro}</p>
        <div className="ka-tracks-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 14 }}>
          {tracks.items.map(track => {
            const available = track.status === 'available';
            return (
              <div key={track.title} className="k-spot" style={{ ['--spot' as string]: ACC, background: CREAM_CARD, border: `1px solid ${available ? accMix(40) : CREAM_LINE}`, borderRadius: 'var(--k-radius)', padding: '20px 18px', boxShadow: '0 6px 22px rgba(24,32,47,.06)', opacity: available ? 1 : .72 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 12 }}>
                  <h3 style={{ fontFamily: F, fontWeight: 900, fontSize: 15, color: INK, margin: 0 }}>{track.title}</h3>
                  <span style={{ flexShrink: 0, borderRadius: 999, padding: '3px 9px', fontFamily: F, fontWeight: 800, fontSize: 10.5, color: available ? OK_TEXT : INK2, background: available ? 'rgba(34,197,94,.10)' : 'rgba(24,32,47,.07)', border: `1px solid ${available ? 'rgba(34,197,94,.25)' : CREAM_LINE}` }}>
                    {available ? tr('متاح الآن', 'Available now') : tr('قريباً', 'Coming soon')}
                  </span>
                </div>
                {track.description && <p style={{ fontFamily: F, fontSize: 12.5, color: INK2, lineHeight: 1.75, minHeight: 44, margin: '0 0 16px' }}>{track.description}</p>}
                <div style={{ fontFamily: FP, fontSize: 12, fontWeight: 700, color: ACC_INK }}>{track.hours}</div>
                {available && (
                  <a href="#cohorts" style={{ display: 'inline-flex', marginTop: 14, fontFamily: F, fontWeight: 800, fontSize: 12.5, color: 'var(--ka-teal-text)', textDecoration: 'none' }}>
                    {tr('عرض الدفعات ←', 'View cohorts →')}
                  </a>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════════════════════════
   § Main layout
   ══════════════════════════════════════════════════════════════ */
/* After the course: real student work, the same reels as the student-work page, playable right here */
const AFTER_REELS = ['DgNaXVexYiq', 'Dd1WEShsjsk', 'DcRLdaKs8Mt', 'De7AYHDsL3f', 'DbbH9cls_gv']
  .map(code => GRAD_REELS.find(r => r.code === code)).filter((r): r is Reel => !!r);

function GraduationBlock() {
  const { tr, isEn } = useLang();
  const [open, setOpen] = useState<number | null>(null);
  const L = (p: [string, string]) => (isEn ? p[1] : p[0]);
  return (
    <section className="ka-after" style={{ background: CANVAS, borderTop: `2px solid ${accMix(55)}` }}>
      <div className="ka-after-in">
        <div className="ka-after-head">
          <div className="k-eyebrow" style={{ marginBottom: 10 }}>{tr('ما بعد الدورة', 'After the course')}</div>
          <h2>{tr('قعدوا مكانك… واسمع وين وصلوا.', 'They sat where you are… hear where they got.')}</h2>
          <p>{tr('شغل حقيقي لطلاب كاسيت: دوبلاج، وثائقي، وتعليق صوتي. اكبس على أي واحد واسمعه.', 'Real work by Kaseet students: dubbing, documentary and voice-over. Tap any one to listen.')}</p>
          <Link href="/student-work" className="ka-after-more">{tr('اسمع شغلهم كلّه', 'Hear all their work')} {isEn ? <ArrowRight size={16} /> : <ArrowLeft size={16} />}</Link>
        </div>
        <div className="ka-after-reels">
          {AFTER_REELS.map((r, i) => (
            <button key={r.code} type="button" className="ka-after-reel" onClick={() => setOpen(i)}
              aria-label={`${L(r.title)} · ${L(r.who)}`}>
              <img src={reelCover(r.code)} srcSet={coverSet(r.code)} sizes="(max-width: 860px) 46vw, 180px" alt="" loading="lazy" decoding="async" />
              <span className="ka-after-shade" aria-hidden="true" />
              <span className="ka-after-kind">{L(r.kind)}</span>
              <span className="ka-after-play" aria-hidden="true"><Play size={16} fill="currentColor" strokeWidth={0} /></span>
              <span className="ka-after-cap"><b>{L(r.who)}</b><small>{L(r.title)}</small></span>
            </button>
          ))}
        </div>
      </div>
      {open != null && <Player start={open} list={AFTER_REELS} onClose={() => setOpen(null)} />}
    </section>
  );
}

/* From inside a lesson: one real studio moment, right after the curriculum. */
function InClassBlock({ cfg }: { cfg: InClassConfig }) {
  const { tr, isEn } = useLang();
  const [open, setOpen] = useState<number | null>(null);
  const L = (p: [string, string]) => (isEn ? p[1] : p[0]);
  return (
    <section className="ka-after ka-inclass" style={{ background: CANVAS, borderTop: `1px solid ${CREAM_LINE}` }}>
      <div className="ka-after-in">
        <div className="ka-after-head">
          <div className="k-eyebrow" style={{ marginBottom: 10 }}>{tr('من جوّا المحاضرة', 'Inside a lesson')}</div>
          <h2>{L(cfg.title)}</h2>
          <p>{L(cfg.text)}</p>
          <span className="ka-inclass-tag">{L(cfg.tag)}</span>
        </div>
        <div className="ka-inclass-reels">
          {cfg.reels.map(({ reel, label }, i) => (
            <button key={reel.code} type="button" className="ka-after-reel" onClick={() => setOpen(i)} aria-label={L(label)}>
              <img src={reelCover(reel.code)} srcSet={coverSet(reel.code)} sizes="(max-width: 860px) 46vw, 230px" alt="" loading="lazy" decoding="async" />
              <span className="ka-after-shade" aria-hidden="true" />
              <span className="ka-inclass-cap"><b>{L(label)}</b><i><Play size={13} fill="currentColor" strokeWidth={0} />{tr('شاهد', 'Watch')}</i></span>
            </button>
          ))}
        </div>
      </div>
      {open != null && <Player start={open} list={cfg.reels.map((x) => x.reel)} onClose={() => setOpen(null)} />}
    </section>
  );
}

/* Phone only: a slim bar that keeps "book" one tap away while reading the page.
   Hidden over the hero, the dates section (the booking is right there) and the footer. */
/* ══════════════════════════════════════════════════════════════
   § Before you book — payment plan, real reviews, the questions people hesitate on,
   and a soft way out ("send me the brochure") for those not ready yet.
   ══════════════════════════════════════════════════════════════ */
const REVIEW_FACES = ['ghufran', 'ameen', 'walaa'];

function BookingHelp({ mode, courseTitle, help }: {
  mode: ModeConfig; courseTitle: string; help?: { pay?: string; faq?: { q: string; a: string }[] };
}) {
  const { tr } = useLang();
  const waMsg = tr(
    `مرحباً، بدّي الكتيّب ومواعيد الدفعات الجاية لدورة ${courseTitle} (${mode.label})`,
    `Hi, please send me the brochure and upcoming dates for ${courseTitle} (${mode.label})`,
  );
  return (
    <section className="ka-help" style={{ background: CANVAS, padding: '56px 0 64px' }}>
      <div style={{ ...WRAP }}>
        <SecTitle>{tr('قبل ما تحجز', 'Before you book')}</SecTitle>
        <div className="ka-help-grid">
          <div className="ka-help-side">
            {help?.pay && (
              <div className="ka-help-card ka-help-pay">
                <span className="ka-help-ic" aria-hidden="true"><CreditCard size={20} strokeWidth={2} /></span>
                <p>{help.pay}</p>
              </div>
            )}
            <a className="ka-help-card ka-help-reviews" href={STATS.googleMapsUrl} target="_blank" rel="noopener noreferrer">
              <span className="ka-help-faces" aria-hidden="true">
                {REVIEW_FACES.map((n) => <img key={n} src={`/img/testimonials/checkout/${n}.webp`} alt="" width={34} height={34} loading="lazy" />)}
              </span>
              <span>
                <b dir="ltr">{STATS.googleRating.toFixed(1)} ★★★★★</b>
                <small>{tr(`${STATS.googleReviews} تقييم على Google · اقرأها`, `${STATS.googleReviews} Google reviews · read them`)}</small>
              </span>
            </a>
            <a className="ka-help-card ka-help-wa" href={waLink(mode.waPhone, waMsg)} target="_blank" rel="noopener noreferrer">
              <span className="ka-help-ic" aria-hidden="true"><FileText size={20} strokeWidth={2} /></span>
              <span>
                <b>{tr('مش جاهز تحجز اليوم؟', 'Not ready to book today?')}</b>
                <small>{tr('ابعتلنا، ونرسلك الكتيّب والمواعيد على واتساب', 'Message us and we’ll send the brochure and dates on WhatsApp')}</small>
              </span>
            </a>
          </div>
          {help?.faq && help.faq.length > 0 && (
            <div className="ka-help-faq">
              {help.faq.map(({ q, a }, i) => (
                <details key={q} open={i === 0 ? true : undefined}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          )}
        </div>
      </div>
      <style>{`
        .ka-help-grid { display: grid; grid-template-columns: ${help?.faq?.length ? 'minmax(0,5fr) minmax(0,7fr)' : '1fr'}; gap: 20px; align-items: start; }
        .ka-help-side { display: grid; gap: 12px; }
        .ka-help-card { display: flex; align-items: center; gap: 14px; padding: 16px 18px; border-radius: 16px; background: var(--k-card); border: 1px solid var(--k-card-line); text-decoration: none; color: inherit; }
        .ka-help-card p { margin: 0; font-family: var(--font-ar); font-size: 15px; font-weight: 700; line-height: 1.8; color: ${INK}; }
        .ka-help-card b { display: block; font-family: var(--font-ar); font-size: 15px; font-weight: 800; color: ${INK}; }
        .ka-help-card small { display: block; font-family: var(--font-ar); font-size: 13px; color: ${INK2}; margin-top: 2px; }
        .ka-help-reviews b { font-family: 'Poppins', sans-serif; color: #FFC107; letter-spacing: .5px; }
        .ka-help-ic { width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; flex-shrink: 0; color: ${ACC_INK}; background: ${accMix(14)}; }
        .ka-help-pay { border-color: ${accMix(45)}; background: ${accMix(10)}; }
        .ka-help-faces { display: flex; flex-shrink: 0; }
        .ka-help-faces img { width: 34px; height: 34px; border-radius: 50%; object-fit: cover; border: 2px solid var(--k-card); margin-inline-start: -10px; }
        .ka-help-faces img:first-child { margin-inline-start: 0; }
        .ka-help-wa:hover, .ka-help-reviews:hover { border-color: ${accMix(45)}; }
        .ka-help-faq { display: grid; gap: 10px; }
        .ka-help-faq details { border-radius: 14px; background: ${CREAM_CARD}; border: 1px solid ${CREAM_LINE}; padding: 0 18px; }
        .ka-help-faq summary { cursor: pointer; list-style: none; padding: 15px 0; font-family: var(--font-ar); font-weight: 800; font-size: 15px; color: ${INK}; display: flex; justify-content: space-between; gap: 12px; }
        .ka-help-faq summary::-webkit-details-marker { display: none; }
        .ka-help-faq summary::after { content: '+'; font-family: 'Poppins', sans-serif; font-weight: 700; color: ${ACC_INK}; flex-shrink: 0; }
        .ka-help-faq details[open] summary::after { content: '–'; }
        .ka-help-faq details p { margin: 0 0 16px; font-family: var(--font-ar); font-size: 14.5px; line-height: 1.9; color: ${INK2}; }
        @media (max-width: 860px) { .ka-help-grid { grid-template-columns: 1fr; } }
      `}</style>
    </section>
  );
}

/* ══════════════════════════════════════════════════════════════
   § Written reviews — real Google reviews that name this course (no invented ones).
   ══════════════════════════════════════════════════════════════ */
type SavedReview = { id: string; name: string; name_ar?: string; stars: number; text: string; avatar: string | null };

function WrittenReviews({ ids }: { ids: string[] }) {
  const { tr, isEn } = useLang();
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const all = (testimonialsData as { testimonials: SavedReview[] }).testimonials;
  const list = ids.map((id) => all.find((t) => t.id === id)).filter((t): t is SavedReview => !!t);
  if (!list.length) return null;
  return (
    <section className="ka-rev" style={{ background: CANVAS, padding: '56px 0 72px' }}>
      <div style={{ ...WRAP }}>
        <a className="ka-rev-score" href={STATS.googleMapsUrl} target="_blank" rel="noopener noreferrer">
          <span className="ka-rev-stars" aria-hidden="true">{Array.from({ length: 5 }, (_, i) => <Star key={i} size={16} strokeWidth={0} fill="#FFC107" />)}</span>
          <b dir="ltr">{STATS.googleRating.toFixed(1)}</b>
          <span>{tr(`(${STATS.googleReviews} تقييم على Google)`, `(${STATS.googleReviews} Google reviews)`)}</span>
        </a>
        <SecTitle>{tr('شو قالوا طلاب الدورة', 'What students of this course say')}</SecTitle>
        <div className="ka-rev-list">
          {list.map((r) => {
            const name = isEn ? r.name : (r.name_ar ?? r.name);
            const long = r.text.length > 260;
            const isOpen = !!open[r.id];
            return (
              <article key={r.id} className="ka-rev-card">
                <header>
                  {r.avatar
                    ? <img src={r.avatar} alt="" width={44} height={44} loading="lazy" />
                    : <span className="ka-rev-ph" aria-hidden="true">{name.slice(0, 1)}</span>}
                  <div className="ka-rev-who">
                    <b>{name}</b>
                    <span className="ka-rev-src">{tr('تقييم على Google', 'Google review')}</span>
                  </div>
                  <span className="ka-rev-stars" aria-label={tr(`${r.stars} من 5`, `${r.stars} out of 5`)}>
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star key={i} size={15} strokeWidth={0} fill={i < r.stars ? '#FFC107' : 'rgb(var(--k-fg) / .18)'} />
                    ))}
                  </span>
                </header>
                <p dir="auto" className={long && !isOpen ? 'is-clamped' : undefined}>{r.text}</p>
                {long && (
                  <button type="button" onClick={() => setOpen((o) => ({ ...o, [r.id]: !isOpen }))}>
                    {isOpen ? tr('أقل', 'Show less') : tr('اقرأ المزيد', 'Read more')}
                  </button>
                )}
              </article>
            );
          })}
        </div>
        <a className="ka-rev-more" href={STATS.googleMapsUrl} target="_blank" rel="noopener noreferrer">
          {tr(`شوف كل التقييمات على Google (${STATS.googleReviews})`, `See all ${STATS.googleReviews} reviews on Google`)}
        </a>
      </div>
      <style>{`
        .ka-rev-list { display: grid; gap: 14px; max-width: 860px; }
        .ka-rev-score { display: inline-flex; align-items: center; gap: 8px; margin-bottom: 10px; text-decoration: none; font-family: var(--font-ar); font-size: 14px; color: ${INK2}; }
        .ka-rev-score b { font-family: 'Poppins', sans-serif; font-size: 15px; font-weight: 700; color: ${INK}; }
        .ka-rev-card { padding: 20px 22px; border-radius: 18px; background: var(--k-card); border: 1px solid var(--k-card-line); }
        .ka-rev-card header { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
        .ka-rev-card header img, .ka-rev-ph { width: 44px; height: 44px; border-radius: 50%; object-fit: cover; flex-shrink: 0; }
        .ka-rev-ph { display: grid; place-items: center; background: ${accMix(14)}; color: ${ACC_INK}; font: 800 17px var(--font-ar); }
        .ka-rev-who { flex: 1; min-width: 0; }
        .ka-rev-who b { display: block; font-family: var(--font-ar); font-size: 15.5px; font-weight: 800; color: ${INK}; }
        .ka-rev-src { display: inline-block; margin-top: 3px; padding: 2px 9px; border-radius: 6px; font-family: var(--font-ar); font-size: 11.5px; font-weight: 800; color: ${ACC_INK}; background: ${accMix(14)}; }
        .ka-rev-stars { display: inline-flex; gap: 1px; flex-shrink: 0; align-self: flex-start; margin-top: 3px; }
        .ka-rev-card p { margin: 0; white-space: pre-line; font-family: var(--font-ar); font-size: 15px; line-height: 1.9; color: ${INK2}; }
        .ka-rev-card p.is-clamped { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
        .ka-rev-card button { margin-top: 8px; padding: 0; background: none; border: 0; cursor: pointer; font-family: var(--font-ar); font-size: 14px; font-weight: 800; color: ${INK}; text-decoration: underline; text-underline-offset: 4px; }
        .ka-rev-more { display: block; max-width: 860px; box-sizing: border-box; margin-top: 14px; padding: 15px; border-radius: 14px; text-align: center; text-decoration: none; font-family: var(--font-ar); font-size: 15px; font-weight: 800; color: ${INK}; background: var(--k-card); border: 1px solid var(--k-card-line); }
        .ka-rev-more:hover { border-color: ${accMix(45)}; }
        @media (max-width: 600px) { .ka-rev-card { padding: 18px; } }
      `}</style>
    </section>
  );
}

function StickyBookBar({ mode, onBook }: { mode: ModeConfig; onBook: () => void }) {
  const { tr, isEn } = useLang();
  const [show, setShow] = useState(false);
  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const vh = window.innerHeight;
      const hero = document.querySelector('.ka-course-page .sec--hero')?.getBoundingClientRect();
      const dates = document.getElementById('cohorts')?.getBoundingClientRect();
      const foot = document.getElementById('footer')?.getBoundingClientRect();
      const pastHero = !hero || hero.bottom < 0;
      const onDates = !!dates && dates.top < vh && dates.bottom > 0;
      const onFooter = !!foot && foot.top < vh;
      setShow(pastHero && !onDates && !onFooter);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(check); };
    check();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); if (raf) cancelAnimationFrame(raf); };
  }, []);
  useEffect(() => {
    document.body.classList.toggle('ka-has-bookbar', show);
    return () => document.body.classList.remove('ka-has-bookbar');
  }, [show]);
  const cur = mode.currency === 'JOD' ? tr('د.أ', 'JOD') : (mode.currency ?? '');
  return (
    <div className={`ka-bookbar${show ? ' is-on' : ''}`} aria-hidden={!show}>
      <div className="ka-bookbar-info">
        <span className="ka-bookbar-mode">{mode.label}</span>
        <span className="ka-bookbar-price" dir="ltr"><b>{mode.price}</b> {cur}</span>
      </div>
      <button type="button" onClick={onBook} tabIndex={show ? 0 : -1}>
        {tr('احجز مقعدك', 'Book your seat')}
        {isEn ? <ArrowRight size={17} strokeWidth={2.3} /> : <ArrowLeft size={17} strokeWidth={2.3} />}
      </button>
    </div>
  );
}

export default function CoursePageLayout(props: CoursePageLayoutProps) {
  const { courseSlug, showAdvancedCohorts = false, accent = 'teal' } = props;
  const { tr, isEn, dir } = useLang();
  const [liveCourse, setLiveCourse] = useState<LiveCourseSettings | null>(null);
  const { liveSeats, status: liveSeatsStatus } = useLiveSeats();

  useEffect(() => {
    let disposed = false;
    setLiveCourse(null);

    fetch(`/api/courses/${encodeURIComponent(courseSlug)}`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    })
      .then((response) => {
        if (!response.ok) throw new Error(`Unable to load course: ${response.status}`);
        return response.json() as Promise<LiveCourseSettings>;
      })
      .then((course) => {
        if (!disposed) setLiveCourse(course);
      })
      .catch(() => {
        // Keep the curated static page usable if the API is temporarily unavailable.
      });

    return () => { disposed = true; };
  }, [courseSlug]);

  const modes = useMemo(() => {
    if (!liveCourse) return props.modes;
    const updated = props.modes
      .map((mode) => applyLiveModeSettings(mode, liveCourse, tr))
      .filter((mode): mode is ModeConfig => mode !== null);
    return updated.length > 0 ? updated : props.modes;
  }, [liveCourse, props.modes, tr]);

  const curriculumModes = useMemo(() => {
    const enabledKeys = new Set(modes.map((mode) => mode.key));
    return props.curriculumModes.filter((mode) => enabledKeys.has(mode.key));
  }, [modes, props.curriculumModes]);

  const effectiveProps = useMemo<CoursePageLayoutProps>(() => ({
    ...props,
    // The admin-edited name/description are Arabic only; English keeps the curated copy.
    title: isEn ? props.title : (liveCourse?.nameAr ?? props.title),
    description: isEn ? props.description : (liveCourse?.shortDescription || props.description),
    modes,
    curriculumModes,
  }), [props, liveCourse, modes, curriculumModes, isEn]);

  const defaultModeKey = modes.some((mode) => mode.key === props.defaultModeKey)
    ? props.defaultModeKey as string
    : modes[0].key;
  const rosterCourseSlug = props.cohortCourseSlug ?? courseSlug;
  const rosterLevel = props.cohortLevel;
  const [heroMode,  setHeroMode]  = useState(defaultModeKey);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    if (!modes.some((mode) => mode.key === heroMode)) setHeroMode(defaultModeKey);
  }, [modes, heroMode, defaultModeKey]);

  // A link like /courses/voiceover?mode=live opens the page on that mode.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get('mode');
    if (wanted && modes.some((mode) => mode.key === wanted)) setHeroMode(wanted);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ⑬ Course JSON-LD schema — بلا aggregateRating
  useEffect(() => {
    const existing = document.getElementById('course-jsonld');
    if (existing) existing.remove();

    const allCohorts = liveSeats.filter(isScheduledLiveSeat).filter(
      (c) => c.status === 'open' && !!c.timeAr && belongsToPage(c.courseSlug,
        rosterLevel ? c.level === rosterLevel : (showAdvancedCohorts || c.level !== 'advanced'),
        courseSlug, props.cohortCourseSlug),
    );

    const instances = allCohorts.map((c) => ({
      '@type': 'CourseInstance',
      courseMode:    c.mode === 'onsite' ? 'Blended' : 'Online',
      startDate:     c.start,
      endDate:       c.end,
      instructor: [{
        '@type': 'Person',
        name:    isEn ? enName(c.trainer) : c.trainer,
      }],
      ...(c.mode === 'onsite'
        ? { location: { '@type': 'Place', name: tr('استوديو كاسيت', 'Kaseet Studio'), address: { '@type': 'PostalAddress', addressLocality: tr('عمّان', 'Amman'), addressCountry: 'JO' } } }
        : { courseWorkload: 'PT2H/week' }),
    }));

    const schema: any = {
      '@context':   'https://schema.org',
      '@type':      'Course',
      name:         effectiveProps.title,
      description:  effectiveProps.description,
      url:          `https://kaseet.com/courses/${courseSlug}`,
      provider: {
        '@type': 'EducationalOrganization',
        name:    tr('كاسيت أكاديمي', 'Kaseet Academy'),
        url:     'https://kaseet.com',
      },
      inLanguage:   'ar',
      isAccessibleForFree: false,
      ...(instances.length > 0 ? { hasCourseInstance: instances } : {}),
    };

    const script  = document.createElement('script');
    script.id     = 'course-jsonld';
    script.type   = 'application/ld+json';
    script.text   = JSON.stringify(schema);
    document.head.appendChild(script);

    return () => { document.getElementById('course-jsonld')?.remove(); };
  }, [courseSlug, rosterCourseSlug, rosterLevel, effectiveProps.title, effectiveProps.description, showAdvancedCohorts, liveSeats, tr]);

  const openCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    if (liveSeatsStatus === 'loading') return counts;
    for (const m of modes) {
      counts[m.key] = liveSeats.filter(c =>
        c.mode === m.cohortFilter && c.status === 'open' && !!c.timeAr &&
        belongsToPage(c.courseSlug ?? "", rosterLevel ? c.level === rosterLevel : (showAdvancedCohorts || c.level !== 'advanced'), courseSlug, props.cohortCourseSlug) &&
        // Only cohorts someone can still book (seats left, not closed).
        (c.remaining ?? 0) > 0 && c.isOpen !== false
      ).length;
    }
    return counts;
  }, [liveSeats, liveSeatsStatus, rosterCourseSlug, rosterLevel, modes, showAdvancedCohorts]);

  // Brochure for curriculum section: first mode's brochure (if single mode)
  const singleBrochure = modes.length === 1 ? modes[0].brochure : undefined;

  return (
    <div dir={dir} className="ka-course-page" style={{ ...ACCENT_VARS[accent], background: CREAM, minHeight: '100vh' }}>
      <style>{KA_THEME_CSS}</style>
      <style>{`
        @media print {
          .nav, .site-footer { display: none !important; }
          body { background: #fff; color: #000; }
          .ka-curriculum { break-inside: avoid; }
        }
        body.ka-print-curriculum-only .ka-course-page > *:not(.ka-curriculum) { display: none !important; }
        body.ka-print-curriculum-only .ka-curriculum button { display: none !important; }
        @media (max-width: 700px) {
          .ka-hero-grid   { grid-template-columns: 1fr !important; }
          .ka-hero-sticky { position: static !important; }
          .ka-cohort-inner { flex-wrap: wrap !important; }
          .ka-cohort-register {
            flex-shrink: 0 !important; width: 100% !important;
            flex-direction: row !important; justify-content: space-between !important;
            align-items: center !important; padding-top: 10px !important;
            border-top: 1px solid rgb(var(--k-w) / .08) !important;
          }
          .ka-cohort-actions { flex: 1 !important; }
          .ka-fill { flex: 1 !important; }
          .ka-fill-bar { flex: none !important; width: 100% !important; }
          .ka-about-grid  { grid-template-columns: 1fr !important; }
          .ka-admission-options { grid-template-columns: 1fr !important; }
          .ka-goals-grid  { grid-template-columns: repeat(2,1fr) !important; }
          .ka-curriculum-tabs { flex-direction: column !important; }
          .ka-curriculum-tabs button { border-radius: 10px !important; padding: 10px 14px !important; justify-content: flex-start !important; }
          .ka-curriculum-cards { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 420px) {
          .ka-goals-grid { grid-template-columns: 1fr !important; }
        }
        .ka-voice { display: flex; align-items: center; gap: 14px; max-width: 560px; margin: -16px auto 32px; padding: 12px 16px; padding-inline-start: 12px; border-radius: 18px;
          text-decoration: none; background: rgb(var(--k-fg) / 0.05); border: 1px solid rgb(var(--k-fg) / 0.12); transition: border-color .2s, transform .2s; }
        .ka-voice:hover { border-color: rgba(255,193,7,.5); transform: translateY(-1px); }
        .ka-voice-img { position: relative; flex-shrink: 0; width: 56px; height: 56px; }
        .ka-voice-img img { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; display: block; box-shadow: 0 0 0 2px #FFC107; }
        .ka-voice-play { position: absolute; inset-inline-end: -4px; bottom: -2px; width: 24px; height: 24px; border-radius: 50%; display: grid; place-content: center; background: #FFC107; color: #0F172A; }
        .ka-voice-txt { display: grid; gap: 3px; min-width: 0; }
        .ka-voice-txt q { font-family: var(--font-ar); font-weight: 800; font-size: 16px; line-height: 1.5; color: rgb(var(--k-fg) / 0.92); quotes: '«' '»'; }
        .ka-voice-txt small { font-family: var(--font-ar); font-size: 12.5px; color: rgb(var(--k-fg) / 0.58); }
        .ka-after { padding: 72px 0; }
        .ka-inclass .ka-after-in { grid-template-columns: minmax(260px, 1fr) minmax(0, 480px); }
        .ka-inclass-reels { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        .ka-inclass-cap { position: absolute; inset-inline: 12px; bottom: 12px; display: flex; flex-direction: column; gap: 8px; font-family: var(--font-ar); color: #fff; text-align: start; }
        .ka-inclass-cap b { font-size: 14px; font-weight: 800; line-height: 1.5; }
        .ka-inclass-cap i { font-style: normal; align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 14px; border-radius: 999px; background: #FFC107; color: #1A2533; font-weight: 800; font-size: 13px; }
        .ka-inclass-tag { display: inline-flex; padding: 6px 14px; border-radius: 999px; font-family: var(--font-ar); font-size: 12.5px; font-weight: 700; color: var(--ka-grad-p, #B8C2CF); border: 1px solid var(--ka-cline); }
                @media (max-width: 860px) { .ka-inclass .ka-after-in { grid-template-columns: 1fr; } }
        .ka-after-in { max-width: 1160px; margin: 0 auto; padding: 0 24px; display: grid; grid-template-columns: minmax(260px, 360px) 1fr; gap: 40px; align-items: center; }
        .ka-after-head { font-family: var(--font-ar); }
        .ka-after-head h2 { color: var(--ka-grad-h, #F8F5ED); font-size: clamp(26px,3.2vw,38px); font-weight: 900; line-height: 1.3; margin: 0 0 12px; }
        .ka-after-head p { color: var(--ka-grad-p, #B8C2CF); font-size: 15.5px; line-height: 1.9; margin: 0 0 22px; }
        .ka-after-more { display: inline-flex; align-items: center; gap: 8px; height: 48px; padding: 0 22px; border-radius: 999px; background: #FFC107; color: #1A2533; font-weight: 800; text-decoration: none; }
        .ka-after-reels { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 12px; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; padding-bottom: 4px; }
        .ka-after-reels::-webkit-scrollbar { display: none; }
        .ka-after-reel { position: relative; aspect-ratio: 9 / 16; border-radius: 18px; overflow: hidden; border: 0; padding: 0; cursor: pointer; scroll-snap-align: start; background: #111827; text-align: start; }
        .ka-after-reel img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform .5s; }
        .ka-after-reel:hover img { transform: scale(1.05); }
        .ka-after-shade { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,0) 45%, rgba(0,0,0,.85) 100%); }
        .ka-after-kind { position: absolute; top: 10px; inset-inline-start: 10px; padding: 4px 10px; border-radius: 999px; background: rgba(15,21,32,.72); color: #fff; font: 700 11.5px var(--font-ar); backdrop-filter: blur(6px); }
        .ka-after-play { position: absolute; top: 50%; left: 50%; transform: translate(-50%,-50%); width: 46px; height: 46px; border-radius: 50%; display: grid; place-content: center; background: #FFC107; color: #0F172A; box-shadow: 0 8px 20px rgba(0,0,0,.35); }
        .ka-after-cap { position: absolute; inset-inline: 12px; bottom: 12px; display: grid; gap: 2px; color: #fff; font-family: var(--font-ar); }
        .ka-after-cap b { font-size: 14.5px; font-weight: 800; }
        .ka-after-cap small { font-size: 12px; opacity: .8; line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        @media (max-width: 860px) {
          .ka-after { padding: 56px 0; }
          .ka-after-in { grid-template-columns: 1fr; gap: 24px; padding: 0; }
          .ka-after-head { padding: 0 20px; }
          .ka-after-reels { grid-auto-columns: 46%; padding: 0 20px 4px; scroll-padding-inline: 20px; }
          .ka-after-more { order: 3; }
        }
        .ka-hero-mcover { display: none; }
        .ka-bookbar { display: none; }
        @media (max-width: 700px) {
          .ka-hero-grid > * { min-width: 0; }
          .ka-hero-mcover { display: block; margin: -4px 0 20px; aspect-ratio: 16 / 10; border-radius: 20px; overflow: hidden; box-shadow: 0 18px 40px -18px rgba(24,32,47,.45); }
          .ka-hero-mcover img { width: 100%; height: 100%; object-fit: cover; display: block; }
          .ka-hero-cardcover { display: none; }
          .ka-hero-facts { flex-wrap: nowrap !important; overflow-x: auto; scrollbar-width: none; margin-inline: calc(-1 * clamp(16px,4vw,48px)); padding-inline: clamp(16px,4vw,48px); margin-bottom: 20px !important; }
          .ka-hero-facts::-webkit-scrollbar { display: none; }
          .ka-hero-facts > * { flex-shrink: 0; white-space: nowrap; }
          .ka-bookbar { display: flex; align-items: center; gap: 12px; position: fixed; z-index: 60; inset-inline: 10px; bottom: calc(10px + env(safe-area-inset-bottom));
            padding: 10px; padding-inline-start: 16px; border-radius: 18px; background: rgba(15,21,32,.94); color: #fff;
            -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); box-shadow: 0 14px 34px rgba(0,0,0,.35);
            transform: translateY(140%); opacity: 0; pointer-events: none; transition: transform .35s cubic-bezier(.2,.7,.2,1), opacity .25s; }
          .ka-bookbar.is-on { transform: none; opacity: 1; pointer-events: auto; }
          .ka-bookbar-info { flex: 1; min-width: 0; display: grid; line-height: 1.3; }
          .ka-bookbar-mode { font-family: var(--font-ar); font-size: 12px; color: #AEB8C8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
          .ka-bookbar-price { font-family: 'Poppins', sans-serif; font-size: 13px; color: #D5DCE7; text-align: start; }
          .ka-bookbar-price b { font-size: 20px; font-weight: 800; color: #FFC107; }
          .ka-bookbar button { flex-shrink: 0; height: 46px; padding: 0 18px; display: inline-flex; align-items: center; gap: 8px; border: 0; border-radius: 13px;
            background: #FFC107; color: #0F172A; font-family: var(--font-ar); font-weight: 900; font-size: 15px; cursor: pointer; }
          body.ka-has-bookbar .ka-course-page button[aria-label="العودة إلى الأعلى"],
          body.ka-has-bookbar .ka-course-page button[aria-label="Back to top"] { bottom: 92px !important; }
        }
        @media (prefers-reduced-motion: reduce) { .ka-bookbar { transition: none; } }
      `}</style>

      <HeroSection
        props={effectiveProps}
        activeMode={heroMode}
        openCounts={openCounts}
        onModeChange={setHeroMode}
        onShare={() => setShareOpen(true)}
      />
      <CohortsSection
        courseSlug={courseSlug}
        cohortCourseSlug={props.cohortCourseSlug}
        cohortLevel={props.cohortLevel}
        modes={modes}
        defaultModeKey={heroMode}
        liveSeats={liveSeats}
        liveSeatsStatus={liveSeatsStatus}
        admission={props.admission}
        advisors={props.advisors}
        onModeChange={setHeroMode}
        showAdvancedCohorts={showAdvancedCohorts}
      />
      <BookingHelp
        mode={modes.find((m) => m.key === heroMode) ?? modes[0]}
        courseTitle={effectiveProps.title}
        help={props.bookingHelp?.[heroMode]}
      />
      <AboutSection
        programDescription={props.modeContent?.[heroMode]?.programDescription ?? props.programDescription}
        advisors={props.advisors}
        goals={props.modeContent?.[heroMode]?.goals ?? props.goals}
        compact={props.compactPage}
      />
      <OutcomesSection
        outcomes={props.modeContent?.[heroMode]?.outcomes ?? props.outcomes}
        graduationProject={props.modeContent?.[heroMode]?.graduationProject ?? props.graduationProject}
        modeLabel={props.modeContent && modes.length > 1 ? (modes.find((m) => m.key === heroMode) ?? modes[0]).label : undefined}
      />
      <CurriculumSection
        curriculumModes={curriculumModes}
        activeKey={heroMode}
        onModeChange={setHeroMode}
        brochureHref={singleBrochure?.href}
        brochureLabel={singleBrochure?.label}
      />
      {props.inClass && <InClassBlock cfg={props.inClass} />}
      {(props.modeContent?.[heroMode]?.tracks ?? props.tracks) && <TracksSection tracks={(props.modeContent?.[heroMode]?.tracks ?? props.tracks)!} />}
      <TrainersSection trainers={props.modeContent?.[heroMode]?.trainers ?? props.trainers} compact={props.compactPage} />
      {!props.compactPage && <GraduationBlock />}
      {props.reviewIds && props.reviewIds.length > 0 && <WrittenReviews ids={props.reviewIds} />}
      <SiteFooter />

      <StickyBookBar
        mode={modes.find((m) => m.key === heroMode) ?? modes[0]}
        onBook={() => document.getElementById('cohorts')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
      />

      <ShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={props.shareTitle}
        description={props.shareDescription}
      />
    </div>
  );
}
