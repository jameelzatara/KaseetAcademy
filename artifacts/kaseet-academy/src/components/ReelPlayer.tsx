import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLang } from '@/i18n/LanguageContext';
import './reel-player.css';

/*
 * Graduation projects on video: a full-screen story player (opened from the hero wall).
 * Plays the reels straight from Instagram (cropped embed, so only the video shows);
 * the covers are our own copies, so nothing breaks when Instagram's links expire.
 */

type Reel = { code: string; kind: [string, string]; title: [string, string]; who: [string, string]; course: [string, string]; dur: number };

export type { Reel };
export const GRAD_REELS: Reel[] = [
  { code: 'DgNaXVexYiq', kind: ['وثائقي', 'Documentary'], title: ['العلاج الوهمي وقوّة التفكير', 'The placebo effect'], who: ['دينا', 'Dina'], course: ['التعليق الصوتي والسرد الوثائقي', 'Voice-over & documentary narration'], dur: 58 },
  { code: 'Dd1WEShsjsk', kind: ['دوبلاج', 'Dubbing'], title: ['ميريدا من فيلم Brave', 'Merida from Brave'], who: ['ماسة', 'Masa'], course: ['الدوبلاج والتمثيل الصوتي', 'Dubbing & voice acting'], dur: 65 },
  { code: 'DdhJcsdMdP1', kind: ['دوبلاج', 'Dubbing'], title: ['الدكتور فاسيلييه', 'Dr. Facilier'], who: ['جو', 'Jo'], course: ['الدوبلاج والتمثيل الصوتي', 'Dubbing & voice acting'], dur: 33 },
  { code: 'DdHWVsVMiVQ', kind: ['رد آلي IVR', 'IVR'], title: ['أول مشروع احترافي بعد الدورة', 'First pro job after the course'], who: ['خرّيجة كاسيت', 'Kaseet graduate'], course: ['أساسيات التعليق والأداء الصوتي', 'Voice-over basics'], dur: 43 },
  { code: 'DcRLdaKs8Mt', kind: ['دوبلاج', 'Dubbing'], title: ['بو وتاي لونغ بصوت واحد', 'Po and Tai Lung, one voice'], who: ['فراس', 'Firas'], course: ['أساسيات التعليق الصوتي والدوبلاج', 'Voice-over & dubbing basics'], dur: 43 },
  { code: 'De7AYHDsL3f', kind: ['وثائقي', 'Documentary'], title: ['حكاية المدينة التي لا تشبه غيرها', 'The city like no other'], who: ['رولا ربابعة', 'Rula Rababaa'], course: ['التعليق الصوتي والسرد الوثائقي', 'Voice-over & documentary narration'], dur: 54 },
  { code: 'DcT0yX9sCJ6', kind: ['مشروع تخرّج', 'Graduation project'], title: ['جزء من مشروع تخرّج', 'From a graduation project'], who: ['ميريانا', 'Meriana'], course: ['التدريب العملي في كاسيت', 'Hands-on training at Kaseet'], dur: 24 },
  { code: 'Dbi48v6siBd', kind: ['دوبلاج', 'Dubbing'], title: ['زوتوبيا دخلت كاسيت', 'Zootopia comes to Kaseet'], who: ['ماسة وفراس', 'Masa & Firas'], course: ['الدورة التأسيسية', 'Foundation course'], dur: 51 },
  { code: 'DctrOQ3suLM', kind: ['من التدريب', 'Training'], title: ['هيك بتتمرّن طالباتنا', 'Inside a training session'], who: ['لجين ولين', 'Lujain & Leen'], course: ['أساسيات التعليق والأداء الصوتي', 'Voice-over basics'], dur: 51 },
  { code: 'DbtAkLoMExP', kind: ['دوبلاج', 'Dubbing'], title: ['مشهد حواري بصوتين', 'A two-voice scene'], who: ['إسماعيل وعبيدة', 'Ismail & Obaida'], course: ['الدوبلاج والتمثيل الصوتي', 'Dubbing & voice acting'], dur: 83 },
  { code: 'DdwlEM-M3HC', kind: ['تعليق صوتي', 'Voice-over'], title: ['«سمعنا صوتك»: نص بيروت', '"Let us hear you": Beirut'], who: ['استوديو كاسيت', 'Kaseet studio'], course: ['تحدّي التعليق الصوتي', 'Voice-over challenge'], dur: 36 },
  { code: 'DbbH9cls_gv', kind: ['دوبلاج', 'Dubbing'], title: ['شخصيتان من «أرض الخيول»', 'Two characters, one voice'], who: ['سالي أبو عودة', 'Sally Abu Odeh'], course: ['الدوبلاج والتمثيل الصوتي', 'Dubbing & voice acting'], dur: 65 },
  { code: 'DclKUuys8iQ', kind: ['تلاوة', 'Recitation'], title: ['تلاوة في يوم الجمعة', 'A Friday recitation'], who: ['عبيدة الزيتاوي', 'Obaida Al-Zaytawi'], course: ['تسجيل وهندسة استوديو كاسيت', 'Recorded at Kaseet studio'], dur: 75 },
];

// More student reels, first added to the hero wall. Titles and names are the ones written on each
// reel's own Instagram cover; where a cover named no one, the reel keeps a plain label.
const K: Record<'dub' | 'doc' | 'vo', [string, string]> = {
  dub: ['دوبلاج', 'Dubbing'], doc: ['وثائقي', 'Documentary'], vo: ['تعليق صوتي', 'Voice-over'],
};
const STUDENTS: [string, string] = ['طلاب كاسيت', 'Kaseet students'];
const x = (code: string, kind: [string, string], title: [string, string], who: [string, string] = STUDENTS): Reel =>
  ({ code, kind, title, who, course: ['', ''], dur: 0 });
const EXTRA_REELS: Reel[] = [
  x('Dgnc7sNus9P', K.vo, ['القدس زهرة المدائن', 'Jerusalem, flower of cities'], ['عبد الرحمن الطرمان', 'Abdulrahman Al-Tarman']),
  x('DNkyALXsQ23', K.dub, ['أداء رائع', 'A great performance'], ['دانا وليال', 'Dana & Layal']),
  x('DdzFJposYUX', K.vo, ['أداء إعلاني احترافي', 'A professional ad read'], ['جُمانة', 'Jumana']),
  x('DdWbIenMr-a', K.doc, ['تعليق وثائقي', 'Documentary narration'], ['ألمى الحلبي', 'Alma Al-Halabi']),
  x('DcWbZASsNck', K.doc, ['قرش الحوت', 'The whale shark'], ['مريم', 'Maryam']),
  x('DZKlKYsM2Ym', K.dub, ['دوبلاج السنافر', 'Dubbing The Smurfs']),
  x('DXT3R--jIm6', K.dub, ['كاسبر الشبح اللطيف', 'Casper the friendly ghost'], ['لميس سيف', 'Lamees Saif']),
  x('DXBzcm9DLm-', K.dub, ['شركة المرعبين المحدودة', 'Monsters, Inc.'], ['علاء', 'Alaa']),
  x('DVyzBTYjIVx', K.dub, ['دوبلاج كرتون', 'Cartoon dubbing'], ['دانا', 'Dana']),
  x('DTspacrjLwB', K.vo, ['بين السطور… تروي الحكاية', 'Between the lines, a story'], ['أمل', 'Amal']),
  x('DQ3sOoQDPD3', K.dub, ['من مشاريع طلاب كاسيت', 'A Kaseet student project']),
  x('DPLroHujLoc', K.dub, ['دوبلاج أماني', "Amani's dubbing"], ['أماني', 'Amani']),
  x('DOla7Q8DFck', K.dub, ['من مشاريع طلاب كاسيت', 'A Kaseet student project'], ['تميمة ومنى', 'Tamima & Muna']),
  x('DWlZzYmjDJp', K.vo, ['مقاطعة ChatGPT · تقرير إخباري', 'Quitting ChatGPT: a news report']),
  x('DW04mgIDP6v', K.dub, ['ريبونزل مسكت فلين رايدر متلبّس', 'Rapunzel catches Flynn Rider']),
  x('DWvrH7_jH_G', K.doc, ['كنوز مصر القديمة', 'Treasures of ancient Egypt']),
  x('DQmcaCCDHbW', K.dub, ['من مشاريع طلاب كاسيت', 'A Kaseet student project']),
  x('DN5th1WDCW8', K.dub, ['إبداع منى', "Muna's work"], ['منى', 'Muna']),
];
/** Every reel the hero shows: the titled ones first, then the extra ones. */
export const HERO_REELS: Reel[] = [...GRAD_REELS, ...EXTRA_REELS];

// Graduation projects from the voice masterclass (the same 11 reels as its page), in their own group.
const MC_COURSE: [string, string] = ['ماستركلاس التعليق والأداء الصوتي', 'Voice-over & Voice Performance Masterclass'];
const mc = (code: string, title: [string, string], who: [string, string] = ['خرّيجو الماستركلاس', 'Masterclass graduates']): Reel =>
  ({ code, kind: ['ماستركلاس', 'Masterclass'], title, who, course: MC_COURSE, dur: 0 });
const MASTERCLASS_REELS: Reel[] = [
  mc('DaQgWU2sONj', ['متى رح تدفع فواتيرك؟ · رد آلي', 'When will you pay your bills? (IVR)']),
  mc('DW04mgIDP6v', ['ريبونزل مسكت فلين رايدر متلبّس', 'Rapunzel catches Flynn Rider']),
  mc('DWvrH7_jH_G', ['كنوز مصر القديمة · فيلم وثائقي', 'Treasures of ancient Egypt (documentary)']),
  mc('DWeE1BQjHuZ', ['صوتك بسوى فلوس!', 'Your voice is worth money!']),
  mc('DU8dkRSjHAY', ['نزلت الملائكة من السماء لتستمع إلى تلاوته', 'The angels came down to hear his recitation']),
  mc('DUlTk-LDDmy', ['تصوير مفصّل لأحداث الرواية', 'A detailed telling of the novel'], ['تميمة', 'Tamima']),
  mc('DQmcaCCDHbW', ['من مشاريع طلاب كاسيت', 'A Kaseet student project']),
  mc('DN5th1WDCW8', ['إبداع منى', "Muna's work"], ['منى', 'Muna']),
  mc('DSUxFDODBOM', ['شرعنا أخيراً', 'We finally started']),
  mc('DWlZzYmjDJp', ['مقاطعة ChatGPT · تقرير إخباري', 'Quitting ChatGPT: a news report']),
  mc('DYUo0GOMKuR', ['نسيت نفسها ودخلت عالم الشخصية', 'Lost herself in the character'], ['ماسة', 'Masa']),
];
const MASTERCLASS_CODES = MASTERCLASS_REELS.map((r) => r.code);
/** Every reel the home stage shows: the titled ones first (the hero links to them by index), then the masterclass ones, then the rest of the hero wall. */
export const STAGE_REELS: Reel[] = [...GRAD_REELS, ...MASTERCLASS_REELS, ...EXTRA_REELS.filter((r) => !MASTERCLASS_CODES.includes(r.code))];

// Covers live in public/img/grad-reels/<code>.webp (960×1706: each reel's Instagram thumbnail, upscaled).
// Labels used when a reel's cover named no one; the stage card shows a "voiced by" line only for real names.
const NO_NAME = new Set(['خرّيجة كاسيت', 'استوديو كاسيت', 'طلاب كاسيت', 'خرّيجو الماستركلاس']);
export const hasName = (r: Reel) => !NO_NAME.has(r.who[0]);
export const cover = (code: string) => `/img/grad-reels/${code}.webp`;
// Smaller copies (360 and 640 wide) so small tiles don't hold full-size covers in phone memory.
export const coverSmall = (code: string) => `/img/grad-reels/s360/${code}.webp`;
export const coverSet = (code: string) =>
  `/img/grad-reels/s360/${code}.webp 360w, /img/grad-reels/s640/${code}.webp 640w, ${cover(code)} 960w`;

/* One palette built around Kaseet navy + gold: each kind of work has its own accent.
   Dubbing = coral, narration and voice-over = teal, studio and training = honey. */
export const REEL_PALETTE = { coral: '#E0A526', teal: '#8FA8C8', honey: '#F2B350', gold: '#FFC107' } as const;
export type ReelGroup = 'dub' | 'tell' | 'studio' | 'mc';
export const reelGroup = (r: Reel): ReelGroup =>
  r.kind[0] === 'ماستركلاس' ? 'mc' : r.kind[0] === 'دوبلاج' ? 'dub' : ['وثائقي', 'تعليق صوتي', 'رد آلي IVR'].includes(r.kind[0]) ? 'tell' : 'studio';
export const reelAccent = (r: Reel) =>
  ({ dub: REEL_PALETTE.coral, tell: REEL_PALETTE.teal, studio: REEL_PALETTE.honey, mc: REEL_PALETTE.gold })[reelGroup(r)];
export const igEmbed = (code: string) => `https://www.instagram.com/p/${code}/embed/`;
const igUrl = (code: string) => `https://www.instagram.com/p/${code}/`;
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const two = (n: number) => String(n).padStart(2, '0');

const Play = ({ s = 22 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5l11 7-11 7z" /></svg>;
const Ig = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" /></svg>;
const Chev = ({ left }: { left?: boolean }) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{left ? <path d="M15 5l-7 7 7 7" /> : <path d="M9 5l7 7-7 7" />}</svg>;

/* Instagram's embed shows a 9:16 reel letterboxed in a 4:5 box (15px narrower than
   the iframe) under a 54px header. Size the iframe so the reel fills our screen. */
function Screen({ reel, label }: { reel: Reel; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [fw, setFw] = useState(0);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setFw(e.contentRect.width));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  const W = (fw + 2) / (1.25 * 9 / 16) + 15;
  return (
    <div ref={ref} className="kgv-screen">
      <img key={`c-${reel.code}`} className="kgv-screen-cover" src={cover(reel.code)} alt="" />
      {fw > 0 && (
        <iframe key={reel.code} className="kgv-frame" title={label} src={`${igUrl(reel.code)}embed/`} scrolling="no" allow="autoplay; encrypted-media; picture-in-picture"
          style={{ width: W, height: 54 + (W - 15) * 1.25 + 320, left: -(W - fw) / 2, top: -55 }} />
      )}
    </div>
  );
}

export function Player({ start, onClose, list = GRAD_REELS }: { start: number; onClose: () => void; list?: Reel[] }) {
  const { tr, isEn, dir } = useLang();
  const [i, setI] = useState(start);
  const n = list.length;
  const r = list[i];
  const nx = list[(i + 1) % n];
  const L = (p: [string, string]) => (isEn ? p[1] : p[0]);
  const go = useCallback((d: number) => setI((k) => (k + d + n) % n), [n]);
  const closeRef = useRef<HTMLButtonElement>(null);
  const touch = useRef<number | null>(null);
  // In Arabic "next" sits on the left.
  const fwd = dir === 'rtl' ? -1 : 1;

  useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') go(fwd);
      else if (e.key === 'ArrowLeft') go(-fwd);
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prevOverflow; prevFocus?.focus?.(); };
  }, [go, fwd, onClose]);

  return createPortal(
    <div className="kgv-player" dir={dir} role="dialog" aria-modal="true" aria-label={L(r.title)} data-testid="reel-player"
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touch.current == null) return;
        const dx = e.changedTouches[0].clientX - touch.current; touch.current = null;
        if (Math.abs(dx) > 50) go(dx < 0 ? fwd : -fwd);
      }}>
      <div className="kgv-player-bg" aria-hidden="true"><img key={r.code} src={cover(r.code)} alt="" /></div>
      <div className="kgv-player-scrim" aria-hidden="true" onClick={onClose} />

      <button ref={closeRef} type="button" className="kgv-close" onClick={onClose} aria-label={tr('إغلاق', 'Close')} data-testid="button-player-close">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>

      <div className="kgv-player-body">
        <button type="button" className="kgv-nav" onClick={() => go(-1)} aria-label={tr('السابق', 'Previous')} data-testid="button-player-prev"><Chev left={dir !== 'rtl'} /></button>

        <div className="kgv-stage">
          <div className="kgv-segs" aria-hidden="true">{list.map((_, k) => <span key={k} className={k < i ? 'done' : k === i ? 'on' : ''} />)}</div>
          <Screen reel={r} label={L(r.title)} />
        </div>

        <aside className="kgv-info" key={r.code}>
          <div className="kgv-info-top">
            <span className="kgv-chip">{L(r.kind)}</span>
            <span className="kgv-count" dir="ltr">{two(i + 1)} / {two(n)}</span>
          </div>
          <h3 className="kgv-info-title">{L(r.title)}</h3>
          <div className="kgv-info-who">{L(r.who)}</div>
          {r.dur > 0 && (
            <dl className="kgv-info-meta">
              <div><dt>{tr('الدورة', 'Course')}</dt><dd>{L(r.course)}</dd></div>
              <div><dt>{tr('المدة', 'Length')}</dt><dd dir="ltr">{fmt(r.dur)}</dd></div>
            </dl>
          )}
          <a className="kgv-ig" href={igUrl(r.code)} target="_blank" rel="noreferrer" data-testid="link-player-instagram"><Ig /> {tr('شاهده على إنستغرام', 'Watch on Instagram')}</a>
          <div className="kgv-next">
            <span>{tr('التالي', 'Up next')}</span>
            <button type="button" onClick={() => go(1)} data-testid="button-player-upnext">
              <img src={cover(nx.code)} alt="" />
              <span><b>{L(nx.title)}</b><i>{L(nx.kind)}{nx.dur > 0 && <> · <span dir="ltr">{fmt(nx.dur)}</span></>}</i></span>
            </button>
          </div>
        </aside>

        <button type="button" className="kgv-nav" onClick={() => go(1)} aria-label={tr('التالي', 'Next')} data-testid="button-player-next"><Chev left={dir === 'rtl'} /></button>
      </div>
    </div>,
    document.body,
  );
}
