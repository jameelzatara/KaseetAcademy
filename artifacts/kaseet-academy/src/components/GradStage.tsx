import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useLang } from '@/i18n/LanguageContext';
import { STAGE_REELS as GRAD_REELS, cover, coverSet, coverSmall, hasName, igEmbed, reelAccent, reelGroup, type Reel, type ReelGroup } from './ReelPlayer';
import './grad-stage.css';

/*
 * The students' work on a stage: a 3D shelf of reels that turns on its own like stories
 * until the visitor takes over (drag follows the finger, then snaps). The reel in the
 * middle plays inside its own card, straight from Instagram. The stage takes the colour
 * of the kind of work on show (dubbing, narration, studio), from Kaseet's palette.
 */

const AUTO_SECONDS = 7;
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const two = (n: number) => String(n).padStart(2, '0');

type Group = 'all' | ReelGroup;
const GROUPS: { id: Group; name: [string, string] }[] = [
  { id: 'all', name: ['كل الحكايات', 'Every story'] },
  { id: 'dub', name: ['شخصيات نطقت بصوتهم', 'Characters in their voices'] },
  { id: 'tell', name: ['حكايات تُروى', 'Stories told'] },
  { id: 'studio', name: ['من قلب الاستوديو', 'Inside the studio'] },
  { id: 'mc', name: ['خرّيجو الماستركلاس', 'Masterclass graduates'] },
];

const I = {
  play: <path d="M8 5l11 7-11 7z" />,
  heart: <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.4 2.6.8-1.4 2.3-2.6 4.4-2.6 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z" />,
  like: <path d="M2 10h4v11H2zM8 21V10l5-8c1.7 0 2.6 1.4 2.2 3L14.4 9H20a2 2 0 0 1 2 2.3l-1.4 8A2 2 0 0 1 18.6 21z" />,
  star: <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />,
  note: <path d="M9 17.5V5l11-2v12.5a2.5 2.5 0 1 1-2-2.45V7.1l-7 1.3v9.1a2.5 2.5 0 1 1-2-2.45z" />,
};
const Fill = ({ d, s = 18 }: { d: keyof typeof I; s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{I[d]}</svg>;
const Line = ({ children }: { children: React.ReactNode }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>;
const FLOAT_ICONS = [
  <Fill key="h" d="heart" />, <Fill key="p" d="play" />,
  <Line key="c"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" /></Line>,
  <Line key="m"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></Line>,
  <Fill key="n" d="note" />, <Line key="s"><path d="M22 3L11 13M22 3l-7 19-4-9-9-4z" /></Line>,
  <Fill key="l" d="like" />, <Line key="b"><path d="M6 3h12v18l-6-4-6 4z" /></Line>,
  <Line key="hp"><path d="M3 18v-6a9 9 0 0 1 18 0v6" /><rect x="3" y="14" width="5" height="7" rx="2" /><rect x="16" y="14" width="5" height="7" rx="2" /></Line>,
  <Fill key="st" d="star" />,
];
const BURST: { d: keyof typeof I; c: string }[] = [
  { d: 'heart', c: '#E0A526' }, { d: 'star', c: '#FFC107' }, { d: 'like', c: '#8FA8C8' }, { d: 'heart', c: '#F2B350' },
  { d: 'note', c: '#E0A526' }, { d: 'heart', c: '#FFC107' }, { d: 'star', c: '#8FA8C8' }, { d: 'heart', c: '#E0A526' },
];

const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function useWide() {
  const [wide, setWide] = useState(() => typeof window === 'undefined' || window.innerWidth >= 700);
  useEffect(() => {
    const on = () => setWide(window.innerWidth >= 700);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return wide;
}

/** Three soft sine lines under the heading, like a voice assistant listening. */
function VoiceWave() {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = ref.current; if (!svg || reduceMotion()) return;
    const paths = [...svg.querySelectorAll('path')];
    const lines = [[1, 2.2, 1], [0.7, 3.1, -1.3], [0.45, 1.6, 2.1]];
    let raf = 0, on = false;
    const draw = (ts: number) => {
      if (!on) return;
      const tt = ts / 1000, amp = 0.55 + 0.45 * Math.sin(tt * 1.3) * Math.sin(tt * 0.7 + 1);
      lines.forEach(([a, f, ph], k) => {
        let d = '';
        for (let x = 0; x <= 600; x += 6) {
          const u = x / 600, env = Math.sin(Math.PI * u) ** 2.2;
          d += `${x ? 'L' : 'M'}${x} ${(30 + Math.sin(u * Math.PI * 2 * f + tt * (2.4 + k * 0.6) + ph) * 24 * a * env * amp).toFixed(1)}`;
        }
        paths[k].setAttribute('d', d);
      });
      raf = requestAnimationFrame(draw);
    };
    const io = new IntersectionObserver(([e]) => {
      const was = on; on = e.isIntersecting;
      if (on && !was) raf = requestAnimationFrame(draw);
    });
    io.observe(svg);
    return () => { on = false; cancelAnimationFrame(raf); io.disconnect(); };
  }, []);
  const flat = Array.from({ length: 101 }, (_, i) => `${i ? 'L' : 'M'}${i * 6} 30`).join('');
  return (
    <svg ref={ref} className="kgs-wave" viewBox="0 0 600 60" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="kgs-wave-g" x1="0" x2="1">
          <stop offset="0" style={{ stopColor: '#8FA8C8' }} stopOpacity="0" />
          <stop offset=".3" style={{ stopColor: '#8FA8C8' }} />
          <stop offset=".5" style={{ stopColor: 'var(--acc)' }} />
          <stop offset=".7" style={{ stopColor: '#FFC107' }} />
          <stop offset="1" style={{ stopColor: '#FFC107' }} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={flat} strokeWidth="2.5" /><path d={flat} strokeWidth="1.5" opacity=".55" /><path d={flat} strokeWidth="1" opacity=".3" />
    </svg>
  );
}

/** The reel itself, cropped out of Instagram's embed so only the video shows. */
function Screen({ reel, title }: { reel: Reel; title: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [fw, setFw] = useState(0);
  useEffect(() => { if (ref.current) setFw(ref.current.clientWidth); }, []);
  const W = (fw + 2) / (1.25 * 9 / 16) + 15;
  return (
    <div ref={ref} className="kgs-scr">
      {fw > 0 && (
        <iframe title={title} src={igEmbed(reel.code)} scrolling="no" allow="autoplay; encrypted-media; picture-in-picture"
          style={{ width: W, height: 54 + (W - 15) * 1.25 + 320, left: -(W - fw) / 2, top: -55 }} />
      )}
    </div>
  );
}

export default function GradStage() {
  const { tr, isEn, dir } = useLang();
  const L = (p: [string, string]) => (isEn ? p[1] : p[0]);
  const wide = useWide();
  const gap = wide ? 235 : 150;
  const side = isEn ? -1 : 1; // in Arabic the next reel sits on the left

  const [group, setGroup] = useState<Group>('all');
  const list = useMemo(() => GRAD_REELS.map((_, i) => i).filter((i) => group === 'all' || reelGroup(GRAD_REELS[i]) === group), [group]);
  const [cur, setCur] = useState(0);
  const [playing, setPlaying] = useState<number | null>(null);
  const [auto, setAuto] = useState(true);
  const [inView, setInView] = useState(false);
  const [seen, setSeen] = useState(false);
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [pops, setPops] = useState<{ id: number; d: keyof typeof I; c: string; x: number; delay: number }[]>([]);
  const secRef = useRef<HTMLElement>(null);
  // The blurred backdrop is hidden on phones (CSS); don't build it there at all, to save phone memory.
  const [ambOn, setAmbOn] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 700px)');
    const upd = () => setAmbOn(mq.matches);
    upd();
    mq.addEventListener('change', upd);
    return () => mq.removeEventListener('change', upd);
  }, []);
  const stageRef = useRef<HTMLDivElement>(null);
  const drag0 = useRef<{ x: number; moved: boolean } | null>(null);
  const justDragged = useRef(false);

  const n = list.length;
  const reel = GRAD_REELS[list[cur] ?? 0];
  const accent = reelAccent(reel);

  const takeOver = () => setAuto(false);
  const go = useCallback((p: number) => { setPlaying(null); setCur(((p % n) + n) % n); }, [n]);

  useEffect(() => {
    const el = secRef.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { setInView(e.isIntersecting); if (e.isIntersecting) setSeen(true); }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Pick a reel from the hero ("Watch our students") or a deep link: #reels=<index>
  useEffect(() => {
    const pick = (e: Event) => {
      const i = (e as CustomEvent<number>).detail;
      setGroup('all'); setAuto(false); setPlaying(null); setCur(Math.max(0, Math.min(GRAD_REELS.length - 1, i | 0)));
    };
    window.addEventListener('kaseet:stage-pick', pick);
    return () => window.removeEventListener('kaseet:stage-pick', pick);
  }, []);

  const burst = () => {
    if (reduceMotion()) return;
    const base = Date.now();
    const out = BURST.map((b, j) => ({ id: base + j, ...b, delay: j * 0.12, x: (j % 2 ? 1 : -1) * (Math.round(Math.random() * (wide ? 60 : 30)) + (wide ? 190 : 150)) }));
    setPops((p) => [...p, ...out]);
    window.setTimeout(() => setPops((p) => p.filter((q) => q.id < base || q.id > base + BURST.length)), 3800);
  };

  const onCard = (p: number) => {
    if (justDragged.current) return;
    takeOver();
    if (p !== cur) { go(p); return; }
    if (playing === null) { setPlaying(list[p]); burst(); }
  };

  // Drag that follows the finger, then snaps to the nearest reel.
  const onDown = (e: React.PointerEvent) => {
    if (playing !== null) return;
    drag0.current = { x: e.clientX, moved: false };
  };
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const d = drag0.current; if (!d) return;
      const dx = e.clientX - d.x;
      if (!d.moved && Math.abs(dx) > 8) { d.moved = true; setDragging(true); setAuto(false); }
      if (d.moved) setDrag((side * dx) / gap);
    };
    const up = (e: PointerEvent) => {
      const d = drag0.current; drag0.current = null; if (!d || !d.moved) return;
      const off = (side * (e.type === 'pointercancel' ? 0 : e.clientX - d.x)) / gap;
      let s = Math.round(off); if (!s && Math.abs(off) > 0.17) s = off > 0 ? 1 : -1;
      setDragging(false); setDrag(0); go(cur + s);
      justDragged.current = true; window.setTimeout(() => { justDragged.current = false; }, 60);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
  }, [cur, gap, side, go]);

  // 3D tilt + glare on the reel in the middle (mouse only)
  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || playing !== null) return;
    const c = stageRef.current?.querySelector<HTMLElement>('.kgs-card.on'); if (!c) return;
    const b = c.getBoundingClientRect(), px = (e.clientX - b.left) / b.width, py = (e.clientY - b.top) / b.height;
    const inside = px > -0.2 && px < 1.2 && py > -0.1 && py < 1.1;
    c.style.setProperty('--rx', inside ? `${(0.5 - py) * 10}deg` : '0deg');
    c.style.setProperty('--ry', inside ? `${(px - 0.5) * 14}deg` : '0deg');
    c.style.setProperty('--mx', `${px * 100}%`); c.style.setProperty('--my', `${py * 100}%`);
    c.style.setProperty('--px', inside ? `${(px - 0.5) * 22}px` : '0px'); c.style.setProperty('--py', inside ? `${(py - 0.5) * 22}px` : '0px');
  };
  const onLeave = () => {
    const c = stageRef.current?.querySelector<HTMLElement>('.kgs-card.on'); if (!c) return;
    ['--rx', '--ry'].forEach((k) => c.style.setProperty(k, '0deg')); ['--px', '--py'].forEach((k) => c.style.setProperty(k, '0px'));
  };

  const onKey = (e: React.KeyboardEvent) => {
    const next = isEn ? 'ArrowRight' : 'ArrowLeft', prev = isEn ? 'ArrowLeft' : 'ArrowRight';
    if (e.key === next) { takeOver(); go(cur + 1); } else if (e.key === prev) { takeOver(); go(cur - 1); }
  };

  const running = auto && inView && !dragging && playing === null && !reduceMotion();
  const chevron = (toLeft: boolean) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{toLeft ? <path d="M15 5l-7 7 7 7" /> : <path d="M9 5l7 7-7 7" />}</svg>;
  const words = isEn
    ? ['They', 'made', 'it', 'with', 'their', 'voices…', '|', 'and', 'we’re', '*proud*', 'of', 'them']
    : ['صنعوها', 'بأصواتهم…', '|', 'و*نفخر*', 'بها', 'معهم'];

  return (
    <section ref={secRef} id="student-reels" className={`kgs${seen ? ' in' : ''}${running ? ' auto' : ''}`} dir={dir}
      style={{ '--acc': accent } as CSSProperties} aria-labelledby="kgs-title" data-testid="section-student-reels">
      <div className="kgs-amb" aria-hidden="true">
        {ambOn && GRAD_REELS.map((r, i) => <img key={r.code} src={coverSmall(r.code)} alt="" loading="lazy" decoding="async" className={i === list[cur] ? 'on' : ''} />)}
      </div>
      <div className="kgs-fx" aria-hidden="true">
        {Array.from({ length: wide ? 11 : 6 }, (_, i) => {
          const s = wide ? 30 + (i * 11) % 40 : 26 + (i * 7) % 22, near = s > 52;
          return (
            <span key={i} style={{ left: `${(i * 37 + 7) % 96}%`, '--s': `${s}px`, '--o': near ? 0.22 : 0.13, '--x': `${((i * 53) % 80) - 40}px`, '--d': `${28 + (i * 7) % 16}s`, '--dl': `-${(i * 4.1) % 40}s` } as CSSProperties}>
              {FLOAT_ICONS[i % FLOAT_ICONS.length]}
            </span>
          );
        })}
      </div>

      <div className="kgs-head">
        <span className="k-eyebrow kgs-eyebrow">{tr('من مقاعد الدورة… إلى الميكروفون', 'From the classroom… to the microphone')}</span>
        <h2 id="kgs-title">
          {words.map((w, i) => w === '|' ? <br key={i} /> : (
            <span key={i} className="w" style={{ transitionDelay: `${i * 0.12}s` }}>
              {w.split('*').map((part, k) => (k === 1 ? <span key={k} className="hl">{part}</span> : part))}
            </span>
          )).reduce<React.ReactNode[]>((acc, el, i) => (i ? [...acc, ' ', el] : [el]), [])}
        </h2>
        <p className="kgs-sub">{tr('كانوا يتردّدون أمام الميكروفون، واليوم يملؤون الشاشة. كل عمل هنا حكاية طالب نحبّه ونفخر به.', 'They used to freeze in front of the microphone. Now they fill the screen. Every piece here is the story of a student we love and are proud of.')}</p>
        <a href="/student-work" className="kgs-go" data-testid="link-student-work">
          {tr('اسمع أصواتهم واطلبها لمشروعك', 'Hear their voices and book one')}
          <span aria-hidden="true">{isEn ? '→' : '←'}</span>
        </a>
        <VoiceWave />
      </div>

      <div className="kgs-chips" role="tablist" aria-label={tr('نوع العمل', 'Kind of work')}>
        {GROUPS.map((g) => (
          <button key={g.id} type="button" role="tab" aria-selected={group === g.id} className={group === g.id ? 'on' : ''}
            onClick={() => { takeOver(); setGroup(g.id); setCur(0); setPlaying(null); }}>
            {L(g.name)} <small>{g.id === 'all' ? GRAD_REELS.length : GRAD_REELS.filter((r) => reelGroup(r) === g.id).length}</small>
          </button>
        ))}
      </div>

      <div ref={stageRef} className={`kgs-stage${dragging ? ' drag' : ''}`} tabIndex={0} onKeyDown={onKey}
        aria-roledescription={tr('عارض أعمال', 'carousel')} aria-label={tr('أعمال طلاب كاسيت', 'Kaseet student work')}
        onPointerDown={onDown} onPointerMove={onMove} onPointerLeave={onLeave}
        onAnimationEnd={(e) => { if (e.animationName === 'kgs-fill' && running) go(cur + 1); }}>
        {GRAD_REELS.map((r, i) => {
          const p = list.indexOf(i);
          if (p < 0) return <div key={r.code} className="kgs-card off" aria-hidden="true" />;
          let d = p - cur - drag; if (d > n / 2) d -= n; if (d < -n / 2) d += n;
          const a = Math.abs(d), on = a < 0.5, x = -side * d * gap * (1 - Math.min(a, 3) * 0.06);
          const style: CSSProperties = {
            transform: `translateX(${x}px) translateZ(${-a * 170}px) rotateY(${side * d * -24}deg) scale(${a < 1 ? 1.04 - 0.12 * a : 1 - 0.08 * a})${on && !drag ? ' rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg))' : ''}`,
            opacity: a > 3 ? 0 : 1 - a * 0.24,
            filter: a < 0.02 ? 'none' : `brightness(${a < 1 ? 1 - 0.53 * a : 0.55 - 0.08 * a}) saturate(${a < 1 ? 1 - 0.2 * a : 0.8})`,
            zIndex: 50 - Math.round(a * 2),
            pointerEvents: a > 3 ? 'none' : 'auto',
          };
          const isPlaying = playing === i;
          return (
            <div key={r.code} className={`kgs-card${on ? ' on' : ''}${isPlaying ? ' playing' : ''}`} style={style}
              onClick={() => onCard(p)} role="group" aria-label={`${L(r.kind)}: ${L(r.title)}`} aria-hidden={a > 3 || undefined}>
              <img src={cover(r.code)} srcSet={coverSet(r.code)} sizes="(max-width: 767px) 210px, 330px" alt="" loading={a < 2 ? 'eager' : 'lazy'} decoding="async" draggable={false} />
              <div className="kgs-sh" />
              {on && <div className="kgs-prog" key={`${group}-${cur}`}><i /></div>}
              <div className="kgs-glare" />
              <span className="kgs-kind">{L(r.kind)}</span>
              {r.dur > 0 && <span className="kgs-dur">{fmt(r.dur)}</span>}
              {!isPlaying && (
                <div className="kgs-ov" aria-hidden="true">
                  <i className="ln" />
                  <b>{L(r.title)}</b>
                  {hasName(r) && <span className="by">
                    <svg viewBox="0 0 16 12" width="16" height="12"><path d="M1 6v0M4 3v6M7 1v10M10 4v4M13 2v8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                    {tr('بصوت ', 'Voiced by ')}{L(r.who)}
                  </span>}
                  <small>{tr('من أعمال طلاب كاسيت', 'Kaseet student work')} · KASEET</small>
                </div>
              )}
              {on && !isPlaying && (
                <button type="button" className="kgs-play" onClick={(e) => { e.stopPropagation(); onCard(p); }} aria-label={tr(`شاهد: ${L(r.title)}`, `Watch: ${L(r.title)}`)}>
                  <span className="pi"><Fill d="play" s={22} /></span><span>{tr('شاهد', 'Watch')}</span>{r.dur > 0 && <span className="pd">{fmt(r.dur)}</span>}
                </button>
              )}
              {isPlaying && <>
                <Screen reel={r} title={L(r.title)} />
                <button type="button" className="kgs-x" onClick={(e) => { e.stopPropagation(); setPlaying(null); }} aria-label={tr('إغلاق الفيديو', 'Close video')}>×</button>
              </>}
            </div>
          );
        })}
        {pops.map((q) => (
          <i key={q.id} className="kgs-pop" style={{ '--c': q.c, '--x': `${q.x}px`, animationDelay: `${q.delay}s` } as CSSProperties}><Fill d={q.d} /></i>
        ))}
      </div>

      <div className="kgs-cap" aria-live="polite" key={reel.code}>
        <div className="maker">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
          {tr('صنعها: ', 'Made by: ')}{L(reel.who)}
        </div>
        <h3>{L(reel.title)}</h3>
        <div className="course">{L(reel.course)}</div>
      </div>

      <div className="kgs-ctl">
        <button type="button" onClick={() => { takeOver(); go(cur - 1); }} aria-label={tr('العمل السابق', 'Previous')}>{chevron(isEn)}</button>
        <div className="kgs-count" dir="ltr"><b>{two(cur + 1)}</b> / {n}</div>
        <button type="button" onClick={() => { takeOver(); go(cur + 1); }} aria-label={tr('العمل التالي', 'Next')}>{chevron(!isEn)}</button>
      </div>
      <div className="kgs-bar">
        {list.map((i, p) => <button key={i} type="button" className={p === cur ? 'on' : ''} onClick={() => { takeOver(); go(p); }} aria-label={`${p + 1}`} />)}
      </div>
    </section>
  );
}
