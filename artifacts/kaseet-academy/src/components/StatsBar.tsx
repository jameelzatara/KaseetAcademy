import { useEffect, useRef, useState } from 'react';
import wajeezLogo from '@assets/optimized/wajeez-logo-160.webp';
import mediaLogos from '@assets/wajeez-media-logos-light.png';
import { STATS } from '../data/stats';
import HomeImage from './HomeImage';
import { useLang } from '@/i18n/LanguageContext';
import { useTheme } from '@/theme/ThemeContext';

/* ── Smooth counter hook ── */
function useCountUp(target: number, duration = 1800, active = false) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!active) return;
    let start: number | null = null;
    let frame = 0;
    const step = (ts: number) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      // ease-out cubic
      const ease = 1 - Math.pow(1 - progress, 3);
      setVal(Math.round(ease * target));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [active, target, duration]);
  return active ? val : target;
}

const fmt = (n: number) => new Intl.NumberFormat('en').format(n);

export default function StatsBar() {
  const [active, setActive] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { tr, isEn } = useLang();
  const { isLight } = useTheme();

  useEffect(() => {
    if (!ref.current) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setActive(true); obs.disconnect(); } },
      { threshold: 0.3 },
    );
    obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);

  const students = useCountUp(STATS.students, 1800, active);
  const courses  = useCountUp(STATS.courses,  1400, active);
  const hours    = useCountUp(STATS.trainingHours, 2000, active);

  return (
    <div
      id="stats"
      ref={ref}
      className="glass-panel w-full max-w-[950px] rounded-[15px] border border-[rgba(255,193,7,0.32)]  py-4 px-5 md:px-8 flex flex-col md:flex-row items-center justify-between gap-6 md:gap-0"
      style={{ opacity: 1, transform: 'none', boxShadow: isLight ? '0 8px 30px rgb(var(--k-shadow) / 0.12)' : '0 8px 30px rgba(10,14,22,0.45)' }}
    >
      {/* Stats */}
      <div className="flex items-center justify-center gap-[clamp(16px,2.6vw,40px)] w-full md:w-auto order-2 md:order-1">

        {/* طالب درّبناهم */}
        <div className="flex flex-col items-center">
          <div className="text-[color:var(--k-gold-text)] font-bold text-[clamp(18px,2.2vw,26px)] leading-none mb-1 flex items-center font-poppins" dir="ltr">
            {fmt(students)}<span>+</span>
          </div>
          <div className="text-[rgb(var(--k-fg)/0.72)] text-[12.5px] font-medium relative pb-1 mb-1">
            {tr('طالب درّبناهم', 'Students trained')}
            <span className="absolute bottom-0 left-[12.5%] w-[75%] h-[2px] bg-[#FFC107] rounded-full" />
          </div>
        </div>

        <div className="w-[1px] h-10 bg-[rgb(var(--k-w)/0.1)]" />

        {/* دفعة تدريبية */}
        <div className="flex flex-col items-center">
          <div className="text-[color:var(--k-gold-text)] font-bold text-[clamp(18px,2.2vw,26px)] leading-none mb-1 flex items-center font-poppins" dir="ltr">
            {fmt(courses)}<span>+</span>
          </div>
          <div className="text-[rgb(var(--k-fg)/0.72)] text-[12.5px] font-medium relative pb-1 mb-1">
            {tr('دفعة تدريبية', 'Training cohorts')}
            <span className="absolute bottom-0 left-[12.5%] w-[75%] h-[2px] bg-[#FFC107] rounded-full" />
          </div>
        </div>

        <div className="w-[1px] h-10 bg-[rgb(var(--k-w)/0.1)]" />

        {/* ساعة تدريب */}
        <div className="flex flex-col items-center">
          <div className="text-[color:var(--k-gold-text)] font-bold text-[clamp(18px,2.2vw,26px)] leading-none mb-1 flex items-center font-poppins" dir="ltr">
            {fmt(hours)}<span>+</span>
          </div>
          <div className="text-[rgb(var(--k-fg)/0.72)] text-[12.5px] font-medium relative pb-1 mb-1">
            {tr('ساعة تدريب', 'Training hours')}
            <span className="absolute bottom-0 left-[12.5%] w-[75%] h-[2px] bg-[#FFC107] rounded-full" />
          </div>
        </div>

      </div>

      {/* Separator */}
      <div className="hidden md:block w-[1px] h-12 bg-[rgb(var(--k-w)/0.15)] mx-4 order-2" />

      {/* Wajeez badge */}
      <a
        href="https://wajeez.com/"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-3 order-1 md:order-3 no-underline w-full max-w-[290px] md:w-auto md:max-w-none"
        style={{ textDecoration: 'none', cursor: 'pointer' }}
      >
        <div className="text-start min-w-0 flex-1 md:flex-none md:w-[252px]">
          <div className="text-[color:var(--k-strong)] font-bold text-[14px] min-[360px]:text-[15px] leading-snug whitespace-nowrap">{tr('شريك أكاديمي لتطبيق وجيز', 'Academic partner of Wajeez')}</div>
          <div className="text-[rgb(var(--k-fg)/0.66)] text-[12.5px] leading-snug mt-0.5">{tr('شهادة معتمدة لكل خريج', 'Accredited certificate for every graduate')}</div>
          <div className="mt-2.5 pt-2.5 border-t border-[rgb(var(--k-w)/0.12)]">
            <div className="text-[11px] font-semibold tracking-[0.02em] text-[color:var(--k-gold-text)] mb-1.5">{tr('موثوق إعلامياً', 'As seen in the media')}</div>
            {/* Full-size source (1040x110, 12 KB): stays crisp on high-density screens. */}
            <img
              src={mediaLogos}
              alt={tr('BBC، الوطن، وForbes Middle East', 'BBC, Al Watan and Forbes Middle East')}
              width={1040}
              height={110}
              loading="lazy"
              decoding="async"
              className={`block w-full h-auto object-contain ${isEn ? 'object-left' : 'object-right'}`}
              // White logos: darken them on the light theme
              style={isLight ? { filter: 'brightness(0.18)' } : undefined}
            />
          </div>
        </div>
        <div className="w-14 h-14 md:w-[60px] md:h-[60px] bg-white rounded-[14px] flex items-center justify-center shadow-sm shrink-0">
          <HomeImage src={wajeezLogo} alt={tr('وجيز', 'Wajeez')} className="w-10 h-10 md:w-11 md:h-11 object-contain" />
        </div>
      </a>
    </div>
  );
}
