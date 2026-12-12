import { lazy, Suspense, useEffect, useState } from 'react';
import HeroSection        from '@/components/HeroSection';
import FeedbackSection    from '@/components/FeedbackSection';
import CoursesSection     from '@/components/CoursesSection';
import { usePageMeta }    from '@/hooks/usePageMeta';
import { useLang }        from '@/i18n/LanguageContext';
import { HomeMediaContext } from '@/components/HomeImage';
import './home-memory.css';

const HomeSecondaryContent = lazy(() => import('@/components/HomeSecondaryContent'));

function DeferredHomeSecondaryContent() {
  // At build time (no window) render everything, so the prerendered page carries the full home content.
  const [ready, setReady] = useState(() => typeof window === 'undefined' || ['#student-projects', '#graduation-projects'].includes(window.location.hash));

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
      {/* ── Page content — z-index above global layers ── */}
      <HomeMediaContext.Provider value={true}>
      <main className="w-full home-memory" style={{ position: 'relative', zIndex: 1 }}>
        <HeroSection />
        <div id="reels"><FeedbackSection /></div>
        <div id="courses"><CoursesSection /></div>
        <DeferredHomeSecondaryContent />
      </main>
      </HomeMediaContext.Provider>
    </>
  );
}
