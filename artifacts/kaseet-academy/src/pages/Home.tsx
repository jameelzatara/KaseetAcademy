import { lazy, Suspense, useEffect, useState } from 'react';
import HeroSection        from '@/components/HeroSection';
import ReelsSection       from '@/components/ReelsSection';
import CoursesSection     from '@/components/CoursesSection';
import { usePageMeta }    from '@/hooks/usePageMeta';
import { useLang }        from '@/i18n/LanguageContext';
import { HomeMediaContext } from '@/components/HomeImage';
import './home-memory.css';

const HomeSecondaryContent = lazy(() => import('@/components/HomeSecondaryContent'));

function DeferredHomeSecondaryContent() {
  const [ready, setReady] = useState(() => ['#student-projects', '#graduation-projects'].includes(window.location.hash));

  useEffect(() => {
    const load = () => setReady(true);
    const idleCallback = window.requestIdleCallback?.(load, { timeout: 1500 });

    if (idleCallback !== undefined) {
      return () => window.cancelIdleCallback?.(idleCallback);
    }

    const timeout = window.setTimeout(load, 400);
    return () => window.clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if (!ready || !window.location.hash) return;
    const frame = window.requestAnimationFrame(() => {
      document.querySelector(window.location.hash)?.scrollIntoView({ block: 'start' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [ready]);

  if (!ready) return null;

  return (
    <Suspense fallback={null}>
      <HomeSecondaryContent />
    </Suspense>
  );
}

export default function Home() {
  const { tr } = useLang();
  usePageMeta({
    title: tr('كاسيت أكاديمي', 'Kaseet Academy'),
    description: tr(
      'ماستركلاسات احترافية في الأداء الصوتي والإعلام وفن الخطابة في عمّان. طوّر صوتك ومهاراتك الإعلامية مع مدرّبي كاسيت أكاديمي.',
      'Professional masterclasses in voice performance, media and public speaking in Amman. Grow your voice and media skills with Kaseet Academy trainers.',
    ),
  });

  return (
    <>
      {/* ── Global ambient light orbs (fixed behind all content) ── */}
      <div className="home-memory-orbs" aria-hidden="true" style={{
        position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', overflow: 'hidden',
      }}>
        {/* Gold orb — upper-right quadrant */}
        <div style={{
          position: 'absolute', top: '-8%', right: '-6%',
          width: 960, height: 960, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255,193,7,0.05) 0%, transparent 68%)',
        }} />
        {/* Blue orb — lower-left quadrant */}
        <div style={{
          position: 'absolute', bottom: '8%', left: '-6%',
          width: 860, height: 860, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(67,145,255,0.05) 0%, transparent 68%)',
        }} />
      </div>

      {/* ── Page content — z-index above global layers ── */}
      <HomeMediaContext.Provider value={true}>
      <main className="w-full home-memory" style={{ position: 'relative', zIndex: 1 }}>
        <HeroSection />
        <div id="reels"><ReelsSection lightEmbed /></div>
        <div id="courses"><CoursesSection /></div>
        <DeferredHomeSecondaryContent />
      </main>
      </HomeMediaContext.Provider>
    </>
  );
}
