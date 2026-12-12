import { useState, useEffect, useRef, useContext, CSSProperties, ReactNode } from 'react';
import { HomeMediaContext } from './HomeImage';
import { ChevronLeft, ChevronRight, Play, Star } from 'lucide-react';
import SectionHeader, { Gold } from './SectionHeader';
import reelCovers from '../data/reel-covers.json';
import { useLang } from '@/i18n/LanguageContext';
import { useTheme } from '@/theme/ThemeContext';

interface ReelsSectionProps {
  badge?: string;
  heading?: ReactNode;
  description?: string;
  urls?: string[];
  lightEmbed?: boolean;
}

const REEL_URLS = [
  "https://www.instagram.com/p/DYcvgQesju9/",
  "https://www.instagram.com/p/DbGBYbhsHNp/",
  "https://www.instagram.com/p/DW6yTEvDMgv/",
  "https://www.instagram.com/p/DWCVkWoDPLS/",
  "https://www.instagram.com/p/DbYqCDzMLPJ/",
];

const CARD_W  = 300;
const GAP     = 24;   // 24px gap per spec
const CARD_H  = 580;
const AUTO_MS = 4500; // autoplay interval

function getOffset(i: number, current: number, total: number): number {
  let off = (i - current + total) % total;
  if (off >= Math.ceil(total / 2)) off -= total;
  return off;
}

function cardStyle(offset: number, light = false): CSSProperties {
  const tx  = offset * (CARD_W + GAP);
  const abs = Math.abs(offset);

  if (abs === 0) return {
    transform:     `translateX(${tx}px) scale(1.0)`,
    opacity:       1,
    zIndex:        5,
    border:        '1.5px solid rgba(255,193,7,0.85)',
    boxShadow: [
      '0 0 0 1px rgba(255,193,7,0.20)',
      '0 0 28px 4px rgba(255,193,7,0.24)',
      '0 0 64px 8px rgba(255,193,7,0.10)',
      light ? '0 24px 56px rgb(var(--k-shadow) / 0.22)' : '0 24px 56px rgba(0,0,0,0.65)',
    ].join(', '),
    filter:        'none',
    pointerEvents: 'auto',
    borderRadius:  22,
  };

  if (abs === 1) return {
    transform:     `translateX(${tx}px) scale(0.90)`,
    opacity:       0.50,
    zIndex:        2,
    border:        '1px solid rgb(var(--k-w) / 0.07)',
    boxShadow:     light ? '0 8px 28px rgb(var(--k-shadow) / 0.14)' : '0 8px 28px rgba(0,0,0,0.40)',
    filter:        'blur(0.5px)',
    pointerEvents: 'auto',
    borderRadius:  22,
  };

  return {
    transform:     `translateX(${tx}px) scale(0.72)`,
    opacity:       0,
    zIndex:        0,
    border:        '1px solid transparent',
    boxShadow:     'none',
    filter:        'none',
    pointerEvents: 'none',
    borderRadius:  22,
  };
}

function instagramEmbedUrl(url: string): string {
  return `${url.replace(/\/+$/, '')}/embed/`;
}

// 48px glass circle arrows
const arrowBase: CSSProperties = {
  position:             'absolute',
  top:                  '50%',
  transform:            'translateY(-50%)',
  zIndex:               20,
  width:                48,
  height:               48,
  borderRadius:         '50%',
  display:              'grid',
  placeItems:           'center',
  background:           'rgb(var(--k-w) / 0.06)',
  border:               '1px solid rgb(var(--k-w) / 0.14)',
  backdropFilter:       'blur(12px)',
  WebkitBackdropFilter: 'blur(12px)',
  boxShadow:            '0 6px 24px rgb(var(--k-shadow) / 0.30)',
  color:                'var(--k-gold-text)',
  cursor:               'pointer',
  transition:           'background 200ms, color 200ms, box-shadow 200ms',
  flexShrink:           0,
};

export default function ReelsSection({
  badge: badgeProp,
  heading: headingProp,
  description: descriptionProp,
  urls,
  lightEmbed = false,
}: ReelsSectionProps = {}) {
  const { tr, isEn } = useLang();
  const { isLight } = useTheme();
  const badge = badgeProp ?? tr('من الاستوديو مباشرةً', 'Straight from the studio');
  const heading = headingProp ?? tr<ReactNode>(<><Gold>أصوات</Gold> صنعناها معاً</>, <><Gold>Voices</Gold> we made together</>);
  const description = descriptionProp ?? tr('من ورشنا ومن أعمال متدرّبينا، اسمع الفرق قبل أن تسجّل.', 'From our workshops and our trainees’ work: hear the difference before you enrol.');
  const activeUrls = urls && urls.length > 0 ? urls : REEL_URLS;
  const n = activeUrls.length;
  const homeMemory = useContext(HomeMediaContext);
  const [audioActive, setAudioActive] = useState(false);
  const [cur,     setCur]     = useState(0);
  const [paused,  setPaused]  = useState(false);
  const [nearby, setNearby] = useState(false);
  const [mobile, setMobile] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches);
  const [pageVisible, setPageVisible] = useState(() => typeof document === 'undefined' || !document.hidden);
  const [loadedReels, setLoadedReels] = useState<Set<number>>(() => new Set());
  // Instagram's player is >1 MB of third-party code. Show the cover + play
  // button until the visitor taps one; after that, the center reel mounts its
  // player directly (they have shown they want to watch).
  const [started, setStarted] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const go = (dir: 1 | -1) => setCur(prev => (prev + dir + n) % n);

  // All devices: the center card is the only possible live embed, and only
  // after the visitor has tapped play (or when a reel has no cover image).
  // Neighbors use compressed, genuine cover images instead.
  const coverFor = (index: number) => {
    const code = activeUrls[index]?.replace(/\/+$/, '').split('/').pop() ?? '';
    return (reelCovers as Record<string, { src: string; bytes: number }>)[code];
  };
  const preloadIndices = new Set(
    nearby && pageVisible && !audioActive && (started || !coverFor(cur))
      ? [cur]
      : [],
  );

  // Do not retain a cross-origin video player while a homepage sample plays.
  useEffect(() => {
    if (!homeMemory) return;
    const stop = () => setAudioActive(true);
    window.addEventListener('kaseet:media-play', stop);
    return () => window.removeEventListener('kaseet:media-play', stop);
  }, [homeMemory]);
  useEffect(() => { if (nearby) setAudioActive(false); }, [nearby]);

  useEffect(() => {
    const query = window.matchMedia('(max-width: 767px)');
    const updateMobile = () => setMobile(query.matches);
    const updateVisibility = () => setPageVisible(!document.hidden);
    query.addEventListener('change', updateMobile);
    document.addEventListener('visibilitychange', updateVisibility);
    return () => {
      query.removeEventListener('change', updateMobile);
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);

  // Wait until the section is near the viewport before mounting any embeds.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !('IntersectionObserver' in window)) {
      setNearby(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setNearby(entry.isIntersecting);
      },
      { rootMargin: '0px', threshold: 0.01 },
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  // A reel that leaves the preload window is unmounted, so don't let its old
  // load state make autoplay skip ahead to an iframe that is no longer ready.
  useEffect(() => {
    setLoadedReels(previous => {
      const next = new Set([...previous].filter(index => preloadIndices.has(index)));
      if (next.size === previous.size && [...next].every(index => previous.has(index))) {
        return previous;
      }
      return next;
    });
  }, [nearby, cur, mobile, pageVisible, audioActive, homeMemory]);

  useEffect(() => {
    // Before the first tap the carousel rotates through covers; once a player
    // is mounted, wait for it to load before advancing (as before).
    const waitingForPlayer = preloadIndices.has(cur) && !loadedReels.has(cur);
    if (paused || mobile || homeMemory || !pageVisible || !nearby || n < 2 || waitingForPlayer) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    timerRef.current = setInterval(() => {
      setCur(previous => (previous + 1) % n);
    }, AUTO_MS);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [paused, nearby, cur, n, loadedReels, mobile, pageVisible, homeMemory, started, audioActive]);

  return (
    <section
      ref={sectionRef}
      id="voices"
      className="sec sec--reels section-block relative overflow-hidden text-center"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* ── Audio waveform geometry (bottom) ── */}
      <div className="geo geo--btm" aria-hidden="true">
        <svg viewBox="0 0 1440 120" preserveAspectRatio="none" fill="none"
          style={{width:'100%',height:'100%',display:'block'}}>
          <path d="M0 80 C200 20 400 100 600 60 S1000 20 1200 60 S1440 90 1440 80"
            stroke="rgba(74,130,196,.12)" strokeWidth="1.5" fill="none"/>
          <path d="M0 60 C200 100 400 20 600 60 S1000 100 1200 60 S1440 40 1440 60"
            stroke="rgba(74,130,196,.07)" strokeWidth="1" fill="none"/>
          <path d="M0 90 C360 50 720 90 1080 50 S1440 90 1440 90"
            stroke="rgba(255,193,7,.05)" strokeWidth="1" fill="none"/>
        </svg>
      </div>


      {/* Section header — centered */}
      <div className="relative z-10 px-4">
        <SectionHeader
          badge={badge}
          heading={heading}
          description={description}
          style={{ marginBottom: 48 }}
        />
      </div>

      {/* ── Carousel — visible overflow: 40px each side ── */}
      <div className="relative mx-auto" style={{ maxWidth: 1100, padding: '0 80px' }}>

        {/* Right arrow (RTL: previous) */}
        <button
          onClick={() => go(-1)}
          aria-label={tr('السابق', 'Previous')}
          style={{ ...arrowBase, insetInlineStart: 16 }}
          onMouseEnter={e => Object.assign(e.currentTarget.style, { background: '#FFC107', color: '#18202c', boxShadow: '0 0 20px rgba(255,193,7,0.45)' })}
          onMouseLeave={e => Object.assign(e.currentTarget.style, { background: 'rgb(var(--k-w) / 0.06)', color: 'var(--k-gold-text)', boxShadow: '0 6px 24px rgb(var(--k-shadow) / 0.30)' })}
        >
          <ChevronLeft size={20} strokeWidth={2.2} />
        </button>

        {/* Left arrow (RTL: next) */}
        <button
          onClick={() => go(1)}
          aria-label={tr('التالي', 'Next')}
          style={{ ...arrowBase, insetInlineEnd: 16 }}
          onMouseEnter={e => Object.assign(e.currentTarget.style, { background: '#FFC107', color: '#18202c', boxShadow: '0 0 20px rgba(255,193,7,0.45)' })}
          onMouseLeave={e => Object.assign(e.currentTarget.style, { background: 'rgb(var(--k-w) / 0.06)', color: 'var(--k-gold-text)', boxShadow: '0 6px 24px rgb(var(--k-shadow) / 0.30)' })}
        >
          <ChevronRight size={20} strokeWidth={2.2} />
        </button>

        {/* Stage — overflow visible so adjacent cards peek 40px */}
        <div style={{ position: 'relative', overflow: 'visible', height: CARD_H + 20, touchAction: 'pan-y' }}
          onTouchStart={event => {
            const t = event.touches[0];
            touchStart.current = t ? { x: t.clientX, y: t.clientY } : null;
          }}
          onTouchCancel={() => { touchStart.current = null; }}
          onTouchEnd={event => {
            const start = touchStart.current;
            touchStart.current = null;
            const end = event.changedTouches[0];
            if (!start || !end) return;
            const dx = end.clientX - start.x;
            const dy = end.clientY - start.y;
            if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
              event.preventDefault();
              go(dx < 0 ? 1 : -1);
            }
          }}>
          {activeUrls.map((url, i) => {
            const off      = getOffset(i, cur, n);
            const cstyle   = cardStyle(off, isLight);
            const isCenter = off === 0;
            const code = url.replace(/\/+$/, '').split('/').pop() ?? '';
            const cover = (reelCovers as Record<string, { src: string; bytes: number }>)[code];
            const cardBg = lightEmbed
              ? (isCenter ? '#ffffff' : 'rgba(255,255,255,0.80)')
              : isLight
                ? '#FFFFFF'
                : (isCenter ? 'rgba(18,26,42,0.88)' : '#0C1220');

            return (
              <div
                key={i}
                className={[isCenter ? 'reel-wrap is-active' : 'reel-wrap', lightEmbed ? 'reel-wrap--light' : ''].join(' ').trim()}
                onClick={() => { if (off !== 0) go(off > 0 ? 1 : -1); }}
                style={{
                  position:   'absolute',
                  top:        0,
                  left:       '50%',
                  marginLeft: -(CARD_W / 2),
                  width:      CARD_W,
                  overflow:   'hidden',
                  background: cardBg,
                  display:    'flex',
                  flexDirection: 'column',
                  transition: 'transform 0.50s cubic-bezier(0.25,0.8,0.25,1), opacity 0.50s ease, box-shadow 0.50s ease, border 0.28s ease',
                  ...cstyle,
                }}
              >
                <div className="reel-embed-wrap" style={{
                  flex: 1, minHeight: 490,
                  background: lightEmbed || isLight ? '#F7F5EF' : '#101A27',
                  overflow: 'hidden',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  position: 'relative',
                }}>
                  {!preloadIndices.has(i) && cover && (
                    <button
                      type="button"
                      aria-label={tr(`تشغيل مقطع إنستغرام ${i + 1}`, `Play Instagram reel ${i + 1}`)}
                      tabIndex={Math.abs(off) <= 1 ? 0 : -1}
                      onClick={event => {
                        event.stopPropagation();
                        setCur(i);
                        setAudioActive(false);
                        setStarted(true);
                      }}
                      style={{ position: 'absolute', inset: 0, padding: 0, border: 0, background: 'transparent', cursor: 'pointer' }}
                    >
                      <img
                        src={nearby && pageVisible && Math.abs(off) <= 1 ? cover.src : undefined}
                        // Center cover is the visible card: fetch it first.
                        fetchPriority={isCenter ? 'high' : 'low'}
                        alt={tr(`غلاف مقطع إنستغرام ${i + 1}`, `Instagram reel ${i + 1} cover`)}
                        loading="lazy"
                        decoding="async"
                        width={480}
                        height={784}
                        style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      <span aria-hidden="true" style={{
                        position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)',
                        width: 48, height: 48, borderRadius: '50%', display: 'grid', placeItems: 'center',
                        background: 'rgba(0,0,0,.32)', border: '1px solid rgb(var(--k-w) / .55)', color: '#fff',
                      }}>
                        <Play size={21} fill="currentColor" strokeWidth={1.5} />
                      </span>
                    </button>
                  )}
                  {preloadIndices.has(i) && (
                    <iframe
                      className="reel-embed-frame"
                      src={instagramEmbedUrl(url)}
                      title={tr(`مقطع إنستغرام ${i + 1}`, `Instagram reel ${i + 1}`)}
                      loading={isCenter ? 'eager' : 'lazy'}
                      scrolling="no"
                      allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                      allowFullScreen
                      tabIndex={isCenter ? 0 : -1}
                      onLoad={() => setLoadedReels(previous => {
                        if (previous.has(i)) return previous;
                        const next = new Set(previous);
                        next.add(i);
                        return next;
                      })}
                      style={{
                        position: 'absolute', inset: 0, width: '100%', height: '100%',
                        border: 'none', opacity: 1,
                        transition: 'opacity 220ms ease',
                      }}
                    />
                  )}
                </div>


                {/* Footer */}
                <div style={{
                  padding: '12px 16px 14px',
                  background: isLight ? 'var(--k-surface)' : 'rgba(10,16,28,0.98)',
                  borderTop: '1px solid rgb(var(--k-w) / 0.07)',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  flexShrink: 0,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{
                      width: 24, height: 24, borderRadius: '50%',
                      background: '#FFC107', color: '#18202c',
                      display: 'grid', placeItems: 'center',
                      fontFamily: 'var(--font-ar)', fontWeight: 900, fontSize: 12, flexShrink: 0,
                    }}>{isEn ? 'K' : 'ك'}</div>
                    <span dir="ltr" style={{ fontFamily: 'Poppins, Tajawal, sans-serif', fontWeight: 600, fontSize: 12.5, color: 'rgb(var(--k-w) / 0.85)' }}>
                      @kaseetmedia
                    </span>
                  </div>
                  <span style={{ display: 'inline-flex', gap: 1 }}>
                    {[...Array(5)].map((_, i) => <Star key={i} size={11} fill="#FFC107" color="#FFC107" />)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Dot indicators — 12px, animated active */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          gap: 8, marginTop: 32,
        }}>
          {activeUrls.map((_, i) => (
            <button
              key={i}
              onClick={() => setCur(i)}
              aria-label={tr(`الرييل ${i + 1}`, `Reel ${i + 1}`)}
              style={{
                width:        i === cur ? 28 : 12,
                height:       12,
                borderRadius: 999,
                background:   i === cur ? '#FFC107' : 'rgb(var(--k-w) / 0.20)',
                border:       'none', padding: 0, cursor: 'pointer',
                transition:   'all 350ms cubic-bezier(0.4,0,0.2,1)',
                boxShadow:    i === cur ? '0 0 10px rgba(255,193,7,0.55)' : 'none',
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
