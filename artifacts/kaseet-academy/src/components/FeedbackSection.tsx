import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useLang } from '@/i18n/LanguageContext';
import { MoveHorizontal } from 'lucide-react';
import { igEmbed, REEL_PALETTE } from './ReelPlayer';
import './feedback-section.css';

/*
 * Students talking about Kaseet in their own words. A deck of video cards (swipe the top one
 * away for the next), story circles to jump to anyone, and a quote card that carries their
 * sentence. Names, countries and course come from the videos themselves; the quotes are the
 * students' own words. Follows the site theme (unlike the always-dark students' stage).
 */

type Pair = [string, string];
type Tag = 'pin' | 'mic' | 'heart';
interface Item { code: string; img: string; who: Pair; story: Pair; tag: [Tag, Pair]; quote?: Pair; title?: Pair; acc: string; group?: boolean }

const P = REEL_PALETTE;
const STUDENT: Pair = ['طالب في كاسيت', 'Kaseet student'];
const STUDENT_F: Pair = ['طالبة في كاسيت', 'Kaseet student'];
const HIS: Pair = ['بصوته', 'In his words'];
const HER: Pair = ['بصوتها', 'In her words'];
const img = (code: string, ext = 'webp') => `/img/feedback/${code}.${ext}`;

const ITEMS: Item[] = [
  { code: 'DbGBYbhsHNp', img: img('DbGBYbhsHNp'), who: ['فادية نخلة', 'Fadia Nakhla'], story: ['فادية', 'Fadia'], tag: ['pin', ['من قطر', 'From Qatar']], title: ['من قطر… إلى كاسيت', 'From Qatar… to Kaseet'], acc: P.coral },
  { code: 'DbYqCDzMLPJ', img: img('DbYqCDzMLPJ'), who: ['جاسم مسلم', 'Jassem Muslim'], story: ['جاسم', 'Jassem'], tag: ['pin', ['من الكويت', 'From Kuwait']], title: ['من الكويت… إلى كاسيت', 'From Kuwait… to Kaseet'], acc: P.honey },
  { code: 'DWCVkWoDPLS', img: img('DWCVkWoDPLS'), who: ['علاء مخلوف', 'Alaa Makhlouf'], story: ['علاء', 'Alaa'], tag: ['mic', ['دورة التعليق الصوتي', 'Voice-over course']], title: ['تجربة علاء في دورة التعليق الصوتي', 'Alaa on the voice-over course'], acc: P.teal },
  { code: 'Dew1Orgs9dA', img: img('Dew1Orgs9dA', 'jpg'), who: STUDENT_F, story: ['نمبر ون', 'Number one'], tag: ['heart', HER], quote: ['طبعاً كاسيت رقم واحد… نمبر ون', 'Of course Kaseet is number one'], acc: P.teal },
  { code: 'DfnFY3lP4Fu', img: img('DfnFY3lP4Fu', 'jpg'), who: STUDENT, story: ['أحلى صوت', 'Best voice'], tag: ['mic', HIS], quote: ['بس أنا أحلى صوت', 'But I have the best voice'], acc: P.honey },
  { code: 'Dc1LJu-MOQl', img: img('Dc1LJu-MOQl', 'jpg'), who: STUDENT_F, story: ['قدراتي', 'My abilities'], tag: ['heart', HER], quote: ['ما كنت بتخيّل إنه عندي كل هاي القدرات', 'I never imagined I had all these abilities'], acc: P.coral },
  { code: 'Db8ogQhM9BT', img: img('Db8ogQhM9BT', 'jpg'), who: STUDENT_F, story: ['المكان', 'The place'], tag: ['heart', HER], quote: ['أنا كثير حبّيت المكان', 'I really loved the place'], acc: P.honey },
  { code: 'DW6yTEvDMgv', img: img('DW6yTEvDMgv'), who: ['كلمات طلابنا', 'Our students'], story: ['شكراً كاسيت', 'Thank you'], tag: ['heart', ['آراء طلابنا', 'Student voices']], title: ['«شكراً كاسيت»… بكلمات طلابنا', '“Thank you, Kaseet”… from our students'], acc: P.coral, group: true },
  { code: 'DYcvgQesju9', img: img('DYcvgQesju9'), who: ['كلمات طلابنا', 'Our students'], story: ['آراء طلابنا', 'Student voices'], tag: ['heart', ['آراء طلابنا', 'Student voices']], title: ['رأي طلابنا… الذي نفخر به', 'What our students say, and we’re proud of it'], acc: P.teal, group: true },
];

const Icon = ({ k, s = 13 }: { k: Tag | 'play'; s?: number }) => {
  if (k === 'play') return <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5l11 7-11 7z" /></svg>;
  if (k === 'heart') return <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.4 2.6.8-1.4 2.3-2.6 4.4-2.6 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z" /></svg>;
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {k === 'pin' ? <><path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" /><circle cx="12" cy="10" r="2.5" /></> : <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>}
    </svg>
  );
};

/** The video, cropped out of Instagram's embed so only the reel shows. */
function Screen({ code, title }: { code: string; title: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [fw, setFw] = useState(0);
  useEffect(() => { if (ref.current) setFw(ref.current.clientWidth); }, []);
  const W = (fw + 2) / (1.25 * 9 / 16) + 15;
  return (
    <div ref={ref} className="kfb-scr">
      {fw > 0 && <iframe title={title} src={igEmbed(code)} scrolling="no" allow="autoplay; encrypted-media; picture-in-picture"
        style={{ width: W, height: 54 + (W - 15) * 1.25 + 320, left: -(W - fw) / 2, top: -55 }} />}
    </div>
  );
}

export default function FeedbackSection() {
  const { tr, isEn, dir } = useLang();
  const L = (p: Pair) => (isEn ? p[1] : p[0]);
  const n = ITEMS.length;
  const [cur, setCur] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [seen, setSeen] = useState<Set<number>>(() => new Set());
  const [inView, setInView] = useState(false);
  const [dx, setDx] = useState(0);
  const [flung, setFlung] = useState<number | null>(null);
  const secRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const justDragged = useRef(false);
  const item = ITEMS[cur];

  useEffect(() => {
    const el = secRef.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setInView(true); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const rail = railRef.current, on = rail?.querySelector<HTMLElement>('.kfb-story.on');
    if (!rail || !on) return;
    const r = rail.getBoundingClientRect(), b = on.getBoundingClientRect();
    rail.scrollBy({ left: b.left + b.width / 2 - (r.left + r.width / 2), behavior: 'smooth' });
  }, [cur]);

  const go = (i: number) => { setPlaying(false); setDx(0); setCur(((i % n) + n) % n); };
  const play = (i = cur) => { if (i !== cur) go(i); setPlaying(true); setSeen((s) => new Set(s).add(i)); };

  // Swipe the top card away: it flies off and the next one comes up.
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const d = drag.current; if (!d) return;
      const x = e.clientX - d.x;
      if (!d.moved && Math.abs(x) > 8) d.moved = true;
      if (d.moved) setDx(x);
    };
    const up = (e: PointerEvent) => {
      const d = drag.current; drag.current = null; if (!d || !d.moved) return;
      const x = e.type === 'pointercancel' ? 0 : e.clientX - d.x;
      justDragged.current = true; window.setTimeout(() => { justDragged.current = false; }, 60);
      if (Math.abs(x) > 90) { setFlung(x > 0 ? 1 : -1); window.setTimeout(() => { setFlung(null); go(cur + 1); }, 220); }
      else setDx(0);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
  });

  const raw = L(item.quote ?? item.title ?? ['', '']);
  const quoteText = (item.quote ? `«${raw}»` : raw).split(' ');
  const next = isEn ? '→' : '←', prev = isEn ? '←' : '→';

  return (
    <section ref={secRef} id="student-feedback" className={`kfb${inView ? ' in' : ''}`} dir={dir}
      style={{ '--acc': item.acc } as CSSProperties} aria-labelledby="kfb-title" data-testid="section-student-feedback">
      <div className="kfb-wrap">
        <div className="kfb-words">
          <span className="k-eyebrow kfb-eyebrow">{tr('من الاستوديو مباشرةً', 'Straight from the studio')}</span>
          <h2 id="kfb-title">
            <span className="strike">{tr('لا تسمع منّا…', 'Don’t take our word for it…')}</span><br />
            {tr('اسمع ', 'hear it from ')}<span className="them">{tr('منهم', 'them')}</span>
          </h2>
          <p className="kfb-sub">{tr('طلاب من بلدان مختلفة جلسوا أمام كاميرتنا، وحكوا تجربتهم مع كاسيت بأصواتهم هم.', 'Students from different countries sat in front of our camera and told their Kaseet story in their own voices.')}</p>

          <div className="kfb-rail" ref={railRef} role="tablist" aria-label={tr('تجارب الطلاب', 'Student stories')}>
            {ITEMS.map((it, i) => (
              <button key={it.code} type="button" role="tab" aria-selected={i === cur}
                className={`kfb-story${i === cur ? ' on' : ''}${seen.has(i) && i !== cur ? ' seen' : ''}`} onClick={() => play(i)}>
                <span className="ring">{it.group ? <span className="grp"><Icon k="heart" s={26} /></span> : <img src={it.img} alt="" loading="lazy" decoding="async" />}</span>
                <small>{L(it.story)}</small>
              </button>
            ))}
          </div>

          <div className="kfb-quote" aria-live="polite">
            <div className="head">
              <span className="who">{L(item.who)}</span>
              <span className="kfb-tag"><Icon k={item.tag[0]} />{L(item.tag[1])}</span>
            </div>
            <h3 key={`${cur}-${isEn}`} className={item.quote ? 'q' : ''}>
              {quoteText.map((w, j) => <span key={j} style={{ animationDelay: `${j * 0.07}s` }}>{w}</span>).reduce<React.ReactNode[]>((a, el, i) => (i ? [...a, ' ', el] : [el]), [])}
            </h3>
            <div className="go">
              <button type="button" className="kfb-btn" onClick={() => play()}><i><Icon k="play" s={16} /></i>{tr('شاهد التجربة', 'Watch the story')}</button>
              <span className="kfb-seen">{seen.size === 0
                ? <>{tr(<><b>{n}</b> قصص حقيقية</>, <><b>{n}</b> real stories</>)}</>
                : <>{tr('شاهدت', 'Watched')} <b>{seen.size}</b> {tr('من', 'of')} {n}</>}</span>
            </div>
          </div>
        </div>

        <div className="kfb-deck">
          {ITEMS.map((it, i) => {
            const k = (i - cur + n) % n;
            let t: string, o = 1, f = 'none';
            if (k === 0) t = flung ? `translateX(${flung * 140}%) rotate(${flung * 24}deg)` : `translateX(${dx}px) rotate(${dx / 18}deg)`, o = flung ? 0 : 1;
            else if (k === 1) t = `translate(${isEn ? -38 : 38}px,10px) rotate(${isEn ? -5 : 5}deg) scale(.93)`, f = 'brightness(.75)';
            else if (k === 2) t = `translate(${isEn ? 38 : -38}px,18px) rotate(${isEn ? 6 : -6}deg) scale(.87)`, f = 'brightness(.6)';
            else if (k === n - 1) t = `translate(${isEn ? 130 : -130}%,40px) rotate(${isEn ? 22 : -22}deg) scale(.9)`, o = 0;
            else t = 'translateY(30px) scale(.8)', o = 0;
            const top = k === 0;
            return (
              <div key={it.code} className={`kfb-card${top ? ' top' : ''}${top && dx ? ' moving' : ''}`}
                style={{ transform: t, opacity: o, filter: f, zIndex: 10 - k, pointerEvents: k > 2 ? 'none' : 'auto' }}
                aria-hidden={!top || undefined}
                onPointerDown={(e) => { if (top && !playing) drag.current = { x: e.clientX, moved: false }; }}
                onClick={() => { if (justDragged.current) return; if (!top) { if (k <= 2) go(i); return; } if (!playing) play(); }}>
                <img src={it.img} alt="" loading={k < 3 ? 'eager' : 'lazy'} decoding="async" draggable={false} />
                <div className="shade" />
                {top && !playing && (
                  <button type="button" className="kfb-play" aria-label={tr(`شاهد تجربة ${L(it.who)}`, `Watch ${L(it.who)}’s story`)}
                    onClick={(e) => { e.stopPropagation(); play(); }}><Icon k="play" s={24} /></button>
                )}
                {top && playing && <>
                  <Screen code={it.code} title={L(it.who)} />
                  <button type="button" className="kfb-x" onClick={(e) => { e.stopPropagation(); setPlaying(false); }} aria-label={tr('إغلاق الفيديو', 'Close video')}>×</button>
                </>}
              </div>
            );
          })}
          <div className="kfb-nav">
            <button type="button" onClick={() => go(cur - 1)} aria-label={tr('التجربة السابقة', 'Previous story')}>{prev}</button>
            <button type="button" onClick={() => go(cur + 1)} aria-label={tr('التجربة التالية', 'Next story')}>{next}</button>
          </div>
          <div className="kfb-hint" aria-hidden="true"><MoveHorizontal size={14} strokeWidth={2} style={{ verticalAlign: '-2px', marginInlineEnd: 4, flexShrink: 0 }} aria-hidden="true" />{tr('اسحب البطاقة للتجربة التالية', 'Swipe the card for the next story')}</div>
        </div>
      </div>
    </section>
  );
}
