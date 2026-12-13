import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import StatsBar from './StatsBar';
import { HERO_REELS, cover, coverSet, coverSmall, Player } from './ReelPlayer';

/** Matches a media query after mount. Starts true so the first render matches the prerendered page. */
function useMedia(query: string) {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const upd = () => setOn(mq.matches);
    upd();
    mq.addEventListener('change', upd);
    return () => mq.removeEventListener('change', upd);
  }, [query]);
  return on;
}
import './hero.css';

/*
 * Home hero: a midnight sky that fades into the site navy.
 * Text on one side, a wall of student reels drifting up and down on the other.
 * On wide screens dim reel columns fill the edges; on phones and tablets the wall
 * becomes one moving ribbon under the buttons so "Choose your course" stays in view.
 */

const rotatingWords = ['صوتٍ حكاية', 'نبرةٍ أثر', 'حرفٍ رسالة', 'صوتٍ جمهوره', 'جملةٍ لحظتها'];
const rotatingWordsEn = ['voice has a story', 'tone leaves a mark', 'word has a message', 'voice has an audience', 'line has its moment'];

const N = HERO_REELS.length;
// Three wall columns, every reel once: neighbours never repeat.
const WALL_COLS = [0, 1, 2].map((c) => Array.from({ length: N }, (_, i) => i).filter((i) => i % 3 === c).slice(0, 9));
// Edge columns for wide screens: a different order in each column.
const AMB_COLS = Array.from({ length: 14 }, (_, c) => Array.from({ length: 6 }, (_, i) => (i * 7 + c * 5 + 3) % N));
const WALL_SPEEDS = [62, 50, 66];

const Play = ({ s = 16 }: { s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5l11 7-11 7z" /></svg>
);

export default function HeroSection() {
  const { tr, isEn } = useLang();
  const L = (p: [string, string]) => (isEn ? p[1] : p[0]);
  const words = isEn ? rotatingWordsEn : rotatingWords;
  const [wordIndex, setWordIndex] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [offscreen, setOffscreen] = useState(false);
  const heroRef = useRef<HTMLElement>(null);
  const wallRef = useRef<HTMLDivElement>(null);
  // Each screen size shows one set of reels; the others are not built at all (phone memory).
  const showAmb = useMedia('(min-width: 1300px)');
  const showWall = useMedia('(min-width: 981px)');
  const showRibbon = useMedia('(max-width: 980px)');

  // The rotating word: phones and desktop, only while the hero is on screen. It only moves
  // opacity/transform, so it costs nothing on phones; slower there so it reads calmly.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const phone = window.matchMedia('(max-width: 767px)').matches;
    const id = window.setInterval(() => {
      if (document.hidden || window.scrollY > window.innerHeight) return;
      setWordIndex((p) => (p + 1) % rotatingWords.length);
    }, phone ? 3000 : 2500);
    return () => window.clearInterval(id);
  }, []);

  // Stop every moving part once the hero leaves the screen.
  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOffscreen(!e.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Spotlight: every few seconds one reel in the middle column lights up.
  useEffect(() => {
    const wall = wallRef.current;
    if (!wall || paused || offscreen || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let cur: Element | null = null;
    const pick = () => {
      if (document.hidden || wall.matches(':hover') || wall.offsetParent === null) return;
      const wr = wall.getBoundingClientRect();
      const mid = wr.top + wr.height / 2;
      const tiles = [...wall.querySelectorAll('.kh-col--1 .kh-tile')].filter((t) => {
        const r = t.getBoundingClientRect();
        return t !== cur && Math.abs(r.top + r.height / 2 - mid) < wr.height * 0.3;
      });
      if (!tiles.length) return;
      cur?.classList.remove('is-lit');
      cur = tiles[Math.floor(Math.random() * tiles.length)];
      cur.classList.add('is-lit');
    };
    const first = window.setTimeout(pick, 900);
    const id = window.setInterval(pick, 2800);
    return () => { window.clearTimeout(first); window.clearInterval(id); cur?.classList.remove('is-lit'); };
  }, [paused, offscreen]);

  const scrollToCourses = () => document.getElementById('courses')?.scrollIntoView({ behavior: 'smooth' });
  // The students' stage sits lower on the page, in a part that loads a moment after the hero.
  const watchStudents = () => {
    const go = (tries: number) => {
      const el = document.getElementById('student-projects');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else if (tries > 0) window.setTimeout(() => go(tries - 1), 250);
    };
    go(12);
  };

  // A reel tile; repeats of the same reel are hidden from keyboards and screen readers.
  const tile = (i: number, key: string, repeat: boolean) => {
    const r = HERO_REELS[i];
    return (
      <button key={key} type="button" className="kh-tile" onClick={() => setOpen(i)}
        tabIndex={repeat ? -1 : 0} aria-hidden={repeat || undefined} aria-label={tr(`شاهد: ${L(r.title)}`, `Watch: ${L(r.title)}`)}>
        <img src={cover(r.code)} srcSet={coverSet(r.code)} sizes="(max-width: 980px) 118px, 240px" alt="" loading="lazy" decoding="async" width={480} height={853} />
        {r.dur > 0 && <span className="kh-kind">{L(r.kind)}</span>}
        <span className="kh-play"><Play s={14} /></span>
      </button>
    );
  };

  const state = `${paused ? ' is-paused' : ''}${offscreen ? ' is-off' : ''}`;

  return (
    <section ref={heroRef} className={`kh${state}`} aria-label={tr('كاسيت أكاديمي', 'Kaseet Academy')}>
      <div className="kh-sky" aria-hidden="true" />

      {/* Wide screens: dim reels along the edges */}
      {showAmb && <div className="kh-amb" aria-hidden="true">
        {AMB_COLS.map((col, c) => (
          <div key={c} className="kh-amb-col">
            <div className="kh-amb-track" style={{ '--d': `${80 + ((c * 13) % 40)}s` } as CSSProperties}>
              {[0, 1].map((copy) => col.map((i, j) => (
                <div key={`${copy}-${j}`} className="kh-amb-tile"><img src={coverSmall(HERO_REELS[i].code)} alt="" loading="lazy" decoding="async" /></div>
              )))}
            </div>
          </div>
        ))}
      </div>}

      <div id="main" className="kh-in">
        <div className="kh-txt">
          <div className="kh-chip"><i />{tr('حضوري في عمّان أو مباشر عن بُعد', 'In Amman or live remote')}</div>
          <h1 className="kh-h1">
            <span className="kh-l1">{tr('اخفض صوت العالم…', 'Turn the world down…')}</span>
            <span className="kh-l2">{tr('وارفع صوت الكاسيت', 'and turn the Kaseet up')}</span>
          </h1>
          <div className="kh-every">
            <small>{tr('لكل', 'Every')}</small>
            <span key={wordIndex} className="kh-word ka-hero-word">{words[wordIndex % words.length]}</span>
          </div>
          <p className="kh-sub">
            <b>{tr('أكبر منصة تدريب في الشرق الأوسط', 'The largest training platform in the Middle East')}</b>{' '}
            {tr('على التعليق الصوتي والتقديم والبودكاست.', 'for voice-over, presenting and podcasting.')}
          </p>
          <div className="kh-btns">
            <button type="button" className="kh-b1" onClick={scrollToCourses} data-testid="button-hero-courses">
              {tr('اختر دورتك', 'Choose your course')}
              {isEn ? <ArrowRight size={16} strokeWidth={2.4} aria-hidden="true" /> : <ArrowLeft size={16} strokeWidth={2.4} aria-hidden="true" />}
            </button>
            <button type="button" className="kh-b2" onClick={watchStudents} data-testid="button-hero-watch">
              <i><Play s={11} /></i>{tr('شاهد مشاريع طلابنا', 'Watch our students')}
            </button>
          </div>
        </div>

        {/* Phones and tablets: one moving ribbon */}
        {showRibbon && <div className="kh-ribbon" role="region" aria-label={tr('مشاريع طلاب كاسيت', 'Kaseet student projects')}>
          <div className="kh-ribbon-track">
            {[0, 1].map((copy) => HERO_REELS.map((_, i) => tile(i, `r${copy}-${i}`, copy === 1)))}
          </div>
        </div>}

        {/* Laptops and up: the wall */}
        {showWall && <div ref={wallRef} className="kh-wall" role="region" aria-label={tr('مشاريع طلاب كاسيت', 'Kaseet student projects')}>
          <div className="kh-glow" aria-hidden="true" />
          <div className="kh-cols">
            {WALL_COLS.map((col, c) => (
              <div key={c} className={`kh-col kh-col--${c}`}>
                <div className="kh-track" style={{ '--d': `${WALL_SPEEDS[c]}s` } as CSSProperties}>
                  {[0, 1].map((copy) => col.map((i, j) => tile(i, `w${copy}-${j}`, copy === 1)))}
                </div>
              </div>
            ))}
          </div>
        </div>}

        <button type="button" className="kh-pause" onClick={() => setPaused((p) => !p)}
          aria-label={paused ? tr('تشغيل الحركة', 'Play motion') : tr('إيقاف الحركة', 'Pause motion')} data-testid="button-wall-pause">
          {paused
            ? <Play s={13} />
            : <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>}
        </button>
      </div>

      <div className="kh-strip">
        <StatsBar />
      </div>

      {open !== null && <Player start={open} list={HERO_REELS} onClose={() => setOpen(null)} />}
    </section>
  );
}
