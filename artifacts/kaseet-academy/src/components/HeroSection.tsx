import { useState, useEffect } from 'react';
import { homeImages } from '@/data/home-images';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import { useTheme } from '@/theme/ThemeContext';
import StatsBar from './StatsBar';
import Waveform from './Waveform';
import heroBgDesktop from '@assets/optimized/hero-bg-1600.webp';
import HeroWall from './HeroWall';

// PROTOTYPE: the moving wall replaces the group photo on the local dev site only.
const SHOW_WALL = true;

const rotatingWords = [
  'صوتٍ حكاية',
  'نبرةٍ أثر',
  'حرفٍ رسالة',
  'صوتٍ جمهوره',
  'جملةٍ لحظتها',
];
// English twin: "Every …" + rotating phrase
const rotatingWordsEn = [
  'voice has a story',
  'tone leaves a mark',
  'word has a message',
  'voice has an audience',
  'line has its moment',
];

const heroImage = homeImages[heroBgDesktop];

export default function HeroSection() {
  const [activeWordIndex, setActiveWordIndex] = useState(0);
  const { tr, isEn } = useLang();
  const { isLight } = useTheme();
  const words = isEn ? rotatingWordsEn : rotatingWords;
  const [reel, setReel] = useState<number | null>(null);
  // The students' stage sits lower on the page, in a part that loads a moment after the hero.
  const watchStudents = () => {
    const go = (tries: number) => {
      const el = document.getElementById('student-projects');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else if (tries > 0) window.setTimeout(() => go(tries - 1), 250);
    };
    go(12);
  };

  useEffect(() => {
    // Keep the mobile hero static; desktop rotates only while visible.
    if (window.matchMedia('(max-width: 767px)').matches) return;
    const interval = setInterval(() => {
      if (document.hidden || window.matchMedia('(max-width: 767px)').matches || window.scrollY > window.innerHeight) return;
      setActiveWordIndex((prev) => (prev + 1) % rotatingWords.length);
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  // "استكشف" → stats strip at bottom of hero
  const scrollToFirstSection = () => {
    const section = document.getElementById('stats');
    if (section) section.scrollIntoView({ behavior: 'smooth' });
  };

  // "تصفح دوراتنا" → courses section
  const scrollToCourses = () => {
    const section = document.getElementById('courses');
    if (section) section.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className={`sec sec--hero relative w-full min-h-[100dvh] flex flex-col overflow-hidden${SHOW_WALL ? ' is-wall' : ''}`}>
      {!SHOW_WALL && <>
      {/* Background Image */}
      <div className="absolute inset-0 z-0 block">
        <img
          src={heroImage.src}
          srcSet={heroImage.srcSet}
          // Phones: the 1280w file is plenty under the dark overlay (the
          // 1920/2560w files are 267/426 KB and were picked on tall screens).
          // Keep in sync with homeHeroPreload() in prerender.mjs.
          sizes="(max-width: 767px) 1280px, max(100vw, 126.4vh)"
          width={heroImage.width}
          height={heroImage.height}
          loading="eager"
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          decoding="async"
          style={{
            width: '100%',
            height: '100%',
            display: 'block',
            objectFit: 'cover',
            objectPosition: '62% 34%',
          }}
        />
      </div>
      {/* Overlay — slate-navy in dark mode; a warm-white wash in light mode so navy text reads */}
      <div
        className="absolute inset-0 z-0"
        style={{ background: isLight ? 'rgba(251,248,241,0.86)' : 'rgba(18,26,50,0.62)' }}
      />

      {/* ── Cassette reel geometry (top-right, decorative) ── */}
      <div className="geo" aria-hidden="true">
        <svg viewBox="0 0 560 300" fill="none" xmlns="http://www.w3.org/2000/svg"
          style={{position:'absolute',top:0,right:0,width:'46%',height:'auto',maxWidth:520}}>
          <circle cx="420" cy="90" r="180" stroke="rgba(255,193,7,.06)" strokeWidth="1"/>
          <circle cx="420" cy="90" r="116" stroke="rgba(255,193,7,.08)" strokeWidth="1"/>
          <circle cx="420" cy="90" r="40" fill="rgba(255,193,7,.03)" stroke="rgba(255,193,7,.15)" strokeWidth="1.5"/>
          <circle cx="200" cy="70" r="120" stroke="rgba(255,193,7,.05)" strokeWidth="1"/>
          <circle cx="200" cy="70" r="76" stroke="rgba(255,193,7,.07)" strokeWidth="1"/>
          <circle cx="200" cy="70" r="26" fill="rgba(255,193,7,.03)" stroke="rgba(255,193,7,.12)" strokeWidth="1.5"/>
          <path d="M226 70 Q310 80 380 90" stroke="rgba(255,193,7,.06)" strokeWidth="1" strokeDasharray="4 6" fill="none"/>
        </svg>
      </div>

      </>}

      {/* Waveform at bottom */}
      <div className="absolute bottom-0 left-0 right-0 z-0 pointer-events-none">
        <Waveform />
      </div>

      {/* Main Hero Content */}
      <div
        id="main"
        className="relative z-10 flex-1 flex flex-col justify-center items-center text-center px-4"
        style={{ paddingTop: 'clamp(120px,18vh,200px)' }}
      >

        {/* Static Headline */}
        {/* No entrance animation on the headline: it is the page's largest
            content, so it should paint the moment the app renders. */}
        <h1
          className="text-[clamp(30px,6vw,62px)] font-black leading-[1.2]"
          style={{ textShadow: isLight ? 'none' : '0 2px 18px rgba(0,0,0,.55)' }}
        >
          <span className="text-[rgb(var(--k-fg)/0.92)] block">
            {tr('اخفض صوت العالم', 'Turn the world down')}<span style={{ color: 'var(--k-gold-text)' }}>...</span>
          </span>
          <span
            className="block mt-1"
            style={{ color: 'var(--k-gold-text)', textShadow: isLight ? 'none' : '0 0 24px rgba(255,193,7,.28)' }}
          >
            {tr('وارفع صوت الكاسيت', 'and turn the Kaseet up')}
          </span>
        </h1>

        {/* Rotating Text */}
        <div
          className="ka-hero-enter ka-hero-enter--delayed flex flex-col items-center justify-center gap-2"
          style={{ marginTop: 'clamp(20px,4vh,36px)' }}
        >
          <span
            className="font-normal"
            style={{
              fontFamily: 'var(--font-ar)',
              fontSize: 'clamp(16px,1.6vw,20px)',
              color: 'rgb(var(--k-fg) / 0.85)',
              letterSpacing: '0.01em',
            }}
          >
            {tr('لكل', 'Every')}
          </span>
          <div
            className="relative overflow-hidden text-center"
            style={{ height: 'clamp(44px,6vw,68px)', width: isEn ? 'min(92vw, clamp(300px,46vw,560px))' : 'clamp(200px,30vw,340px)' }}
          >
            <span
              key={activeWordIndex}
              className="ka-hero-word absolute inset-0 flex items-center justify-center font-black"
              style={{
                fontFamily: 'var(--font-ar)',
                fontSize: isEn ? 'clamp(22px,3.4vw,40px)' : 'clamp(28px,4.5vw,52px)',
                color: 'var(--k-gold-text)',
                textShadow: isLight ? 'none' : '0 4px 30px rgba(255,193,7,0.35)',
                whiteSpace: 'nowrap',
              }}
            >
              {words[activeWordIndex % words.length]}
            </span>
          </div>
        </div>

        {/* Subtext */}
        <p
          className="ka-hero-enter ka-hero-enter--subtext text-[rgb(var(--k-fg)/0.80)] font-medium text-lg md:text-xl max-w-[640px] leading-relaxed"
          style={{ marginTop: 'clamp(16px,3vh,28px)' }}
        >
          {tr('نُدرّبك على التعليق الصوتي والتقديم والبودكاست، حتى يصير صوتك مهنتك.', 'We train you in voice-over, presenting and podcasting, until your voice becomes your career.')}
        </p>

        {/* ── Primary CTA ── */}
        <div
          className="ka-hero-enter ka-hero-enter--cta"
          style={{ marginTop: 'clamp(24px,4vh,40px)', display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}
        >
          <button
            onClick={scrollToCourses}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              fontFamily: 'var(--font-ar)', fontWeight: 800,
              fontSize: 'clamp(14px,1.4vw,16px)',
              background: '#FFC107',
              border: '1px solid #FFC107',
              color: '#121927',
              padding: '14px 28px', borderRadius: 999, cursor: 'pointer',
              boxShadow: '0 6px 24px rgba(255,193,7,0.40)',
              transition: 'background .2s, border-color .2s, transform .2s, box-shadow .2s',
            }}
            onMouseEnter={e => Object.assign(e.currentTarget.style, {
              background: '#FFD54F', borderColor: '#FFD54F',
              boxShadow: '0 10px 32px rgba(255,193,7,.55)', transform: 'translateY(-2px)',
            })}
            onMouseLeave={e => Object.assign(e.currentTarget.style, {
              background: '#FFC107', borderColor: '#FFC107',
              boxShadow: '0 6px 24px rgba(255,193,7,0.40)', transform: 'none',
            })}
          >
            {tr('اختر دورتك', 'Choose your course')} {isEn
              ? <ArrowRight size={16} strokeWidth={2.4} aria-hidden="true" />
              : <ArrowLeft size={16} strokeWidth={2.4} aria-hidden="true" />}
          </button>
          {SHOW_WALL && (
            <button type="button" className="khw-cta2" onClick={watchStudents} data-testid="button-hero-watch">
              <span><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5l11 7-11 7z" /></svg></span>
              {tr('شاهد مشاريع طلابنا', 'Watch our students')}
            </button>
          )}
        </div>

        {/* Scroll Indicator — equalizer bars → first section */}
        <button
          onClick={scrollToFirstSection}
          className="khw-scroll-hint ka-hero-enter ka-hero-enter--indicator group flex flex-col items-center gap-3 cursor-pointer p-4 hover:opacity-80 transition-opacity"
          style={{ marginTop: 'clamp(20px,5vh,48px)' }}
        >
          <div className="flex items-end justify-center gap-1 h-[20px]">
            {[1, 2, 3, 4, 5].map((i) => {
              const speed = 1 + (i % 3) * 0.3;
              const peak = i % 2 === 0 ? '18px' : '12px';
              return (
                <div
                  key={i}
                  className="w-1 bg-[#FFC107] rounded-full animate-equalizer"
                  style={{
                    '--peak': peak,
                    '--speed': `${speed}s`,
                    animationDelay: `${i * 0.15}s`,
                  } as React.CSSProperties}
                />
              );
            })}
          </div>
          <span className="text-[10px] tracking-[3px] text-[rgb(var(--k-fg)/0.42)] uppercase font-semibold block">
            {tr('استكشف', 'Explore')}
          </span>
        </button>
      </div>

      {SHOW_WALL && <HeroWall open={reel} setOpen={setReel} />}

      {/* Stats Bar at bottom */}
      <div className="relative z-20 w-full px-4 md:px-6 pb-6 mt-auto flex justify-center">
        <StatsBar />
      </div>
    </section>
  );
}
