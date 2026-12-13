// ── Home "ماستركلاسات كاسيت": a dark studio stage ──────────────
// Two masterclasses side by side; the one you point at opens up, counts its
// hours and lights its stations one by one. Always dark, like GradStage.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'wouter';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import HomeImage from './HomeImage';
import { useLang } from '@/i18n/LanguageContext';
import './masterclass-stage.css';

import mediaTrackImg     from '@assets/optimized/auto/media-track_1785431174381.webp';
import voiceoverTrackImg from '@assets/optimized/auto/voiceover-track_1785431174382.webp';

interface MC {
  key: 'voice' | 'media';
  route: string;
  image: string;
  imgPos: string;
  hours: number;
  stations: number;
  outputs: number;
  title: [string, string];
  desc: [string, string];
  stationsLabel: [string, string];
  outputsLabel: [string, string];
}

const MASTERCLASSES: MC[] = [
  {
    key: 'voice', route: '/masterclass-voice', image: voiceoverTrackImg, imgPos: 'center 30%',
    hours: 44, stations: 12, outputs: 13,
    title: ['ماستركلاس التعليق والأداء الصوتي', 'Voice-over & Voice Performance Masterclass'],
    desc: [
      'رحلة متكاملة لتطوير نبرات الصوت، التنفس الصحيح، وتدريب الأداء الصوتي لمختلف الإعلانات، الوثائقيات والبودكاست.',
      'A complete journey to develop your vocal tone and breathing, and to train your voice performance for commercials, documentaries and podcasts.',
    ],
    stationsLabel: ['محطة', 'stages'],
    outputsLabel: ['مخرجاً', 'deliverables'],
  },
  {
    key: 'media', route: '/masterclass-elam', image: mediaTrackImg, imgPos: 'center 45%',
    hours: 40, stations: 10, outputs: 8,
    title: ['ماستركلاس الإعلام', 'Media Masterclass'],
    desc: [
      'برنامج شامل للتدريب على التقديم التلفزيوني والإذاعي، إعداد البرامج، وإتقان الحضور أمام الكاميرا بثقة واحتراف.',
      'A comprehensive programme in TV and radio presenting, show preparation and a confident, professional presence on camera.',
    ],
    stationsLabel: ['محطات', 'stages'],
    outputsLabel: ['مشاريع', 'projects'],
  },
];

const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Counts up to `to` each time `run` changes to true. */
function useCount(to: number, run: boolean) {
  const [n, setN] = useState(to);
  useEffect(() => {
    if (!run || reduceMotion()) { setN(to); return; }
    let raf = 0, start = 0;
    const step = (ts: number) => {
      start ||= ts;
      const k = Math.min(1, (ts - start) / 1100);
      setN(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, run]);
  return n;
}

/** Small live meter / timecode shown in a panel's top bar. */
function Meter({ kind, on, live }: { kind: MC['key']; on: boolean; live: boolean }) {
  const bars = useRef<HTMLSpanElement>(null);
  const tc = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!live || reduceMotion()) return;
    let raf = 0, t = 0, f = 0;
    const tick = () => {
      t += 0.016; f++;
      if (kind === 'voice' && bars.current) {
        [...bars.current.children].forEach((b, i) => {
          const v = on ? Math.abs(Math.sin(t * 3.2 + i * 0.7) * Math.cos(t * 1.3 + i * 0.31)) * 0.85 + 0.12 : 0.18;
          (b as HTMLElement).style.transform = `scaleY(${v})`;
        });
      }
      if (kind === 'media' && tc.current) {
        const s = Math.floor(f / 25);
        tc.current.textContent = `00:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}:${String(f % 25).padStart(2, '0')}`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [kind, on, live]);

  if (kind === 'voice') {
    return <span className="kms-wave" ref={bars} aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} />)}</span>;
  }
  return <span className="kms-tc" ref={tc} aria-hidden="true">00:00:00:00</span>;
}

function Panel({ mc, on, live, onOpen }: { mc: MC; on: boolean; live: boolean; onOpen: () => void }) {
  const { isEn, tr } = useLang();
  const L = isEn ? 1 : 0;
  const hours = useCount(mc.hours, on);
  const Fwd = isEn ? ArrowRight : ArrowLeft;
  const ref = useRef<HTMLElement>(null);

  return (
    <article
      ref={ref}
      className={`kms-mc kms-mc--${mc.key}${on ? ' on' : ''}`}
      onMouseEnter={onOpen}
      onFocus={onOpen}
      onClick={onOpen}
      onPointerMove={e => {
        const el = ref.current; if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - r.left}px`);
        el.style.setProperty('--my', `${e.clientY - r.top}px`);
      }}
    >
      <HomeImage src={mc.image} alt={mc.title[L]} loading="lazy" decoding="async" className="kms-cv"
        style={{ objectPosition: mc.imgPos }} sizes="(max-width: 860px) 100vw, 760px" />
      <div className="kms-shade" aria-hidden="true" />
      <div className="kms-tint" aria-hidden="true" />
      <div className="kms-glow" aria-hidden="true" />
      {mc.key === 'media' && <div className="kms-vf" aria-hidden="true"><i /><i /><i /><i /></div>}

      <div className="kms-bar" aria-hidden="true">
        {mc.key === 'voice'
          ? <span className="kms-sign"><span className="kms-led" />VOICE</span>
          : <span className="kms-sign kms-onair"><span className="kms-led" />ON AIR</span>}
        <Meter kind={mc.key} on={on} live={live} />
      </div>

      <div className="kms-body">
        <div className="kms-big"><b>{hours}</b><span>{tr('ساعة', 'hours')}</span></div>
        <h3>{mc.title[L]}</h3>
        <div className="kms-hint" aria-hidden="true">{tr('اكتشف المسار', 'Explore the track')}</div>
        <div className="kms-reveal"><div>
          <p className="kms-desc">{mc.desc[L]}</p>
          <div className="kms-journey">
            <div className="kms-lbl">
              <span><b>{mc.stations}</b> {mc.stationsLabel[L]}</span>
              <span><b>{mc.outputs}</b> {mc.outputsLabel[L]}</span>
            </div>
            <div className="kms-track" aria-hidden="true">
              <span className="kms-fill" />
              {Array.from({ length: mc.stations }, (_, i) => <i key={i} style={{ ['--i' as string]: i }} />)}
            </div>
          </div>
          <Link href={mc.route} className="kms-cta">
            {tr('اكتشف الماستركلاس', 'Explore the Masterclass')} <Fwd size={17} />
          </Link>
        </div></div>
      </div>
    </article>
  );
}

/** Slow sound line across the floor of the section. */
function Floor({ live }: { live: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const cx = cv.getContext('2d'); if (!cx) return;
    const size = () => { cv.width = cv.offsetWidth * devicePixelRatio; cv.height = cv.offsetHeight * devicePixelRatio; };
    size(); addEventListener('resize', size);
    let raf = 0, t = 0;
    const lines: [string, number, number][] = [['rgba(224,165,38,.7)', 1, 0], ['rgba(143,168,200,.6)', 1.4, 2], ['rgba(242,179,80,.45)', 0.8, 4]];
    const draw = () => {
      t += 0.016;
      const w = cv.width, h = cv.height;
      cx.clearRect(0, 0, w, h);
      for (const [c, sp, ph] of lines) {
        cx.beginPath();
        for (let x = 0; x <= w; x += 6) {
          const y = h * 0.55 + Math.sin(x * 0.006 + t * sp + ph) * h * 0.18 * Math.sin(x * 0.0018 + t * 0.5) + Math.sin(x * 0.02 + t * 2 * sp) * h * 0.04;
          if (x) cx.lineTo(x, y); else cx.moveTo(x, y);
        }
        cx.strokeStyle = c; cx.lineWidth = 1.5 * devicePixelRatio; cx.stroke();
      }
      if (live && !reduceMotion()) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', size); };
  }, [live]);
  return <canvas className="kms-floor" ref={ref} aria-hidden="true" />;
}

const DUST = Array.from({ length: 30 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;   // stable pseudo-random
  const s = 1 + r(1) * 2.5;
  return { left: `${r(2) * 100}%`, top: `${30 + r(3) * 70}%`, width: s, height: s, animationDuration: `${7 + r(4) * 9}s`, animationDelay: `${-r(5) * 12}s` };
});

export default function MasterclassStage() {
  const { tr } = useLang();
  const [open, setOpen] = useState(0);
  const [live, setLive] = useState(false);
  const sec = useRef<HTMLElement>(null);

  // Only run the canvas and meters while the section is on screen.
  useEffect(() => {
    const el = sec.current; if (!el || !('IntersectionObserver' in window)) { setLive(true); return; }
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting), { rootMargin: '100px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={sec} className={`kms${live ? ' is-live' : ''}`}>
      <span className="kms-beam kms-b1" aria-hidden="true" />
      <span className="kms-beam kms-b2" aria-hidden="true" />
      <div className="kms-dust" aria-hidden="true">{DUST.map((d, i) => <i key={i} style={d} />)}</div>
      <Floor live={live} />

      <div className="kms-wrap">
        <header className="kms-head">
          <div className="k-eyebrow kms-eyebrow">{tr('ماستركلاسات كاسيت', 'Kaseet Masterclasses')}</div>
          <h2>{tr(<>حين تريد أن <span className="kms-grad">تتجاوز الأساسيات</span></>, <>When you want to <span className="kms-grad">go beyond the basics</span></>)}</h2>
          <p>{tr('مسارات من 40 ساعة وأكثر، تخرج منها بمشاريع حقيقية تُسمِعها لأي عميل.', 'Tracks of 40+ hours that leave you with real projects you can play to any client.')}</p>
        </header>

        <div className="kms-stage">
          {MASTERCLASSES.map((mc, i) => (
            <Panel key={mc.key} mc={mc} on={open === i} live={live} onOpen={() => setOpen(i)} />
          ))}
        </div>
      </div>
    </section>
  );
}
