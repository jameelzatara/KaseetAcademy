import { useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import { useReloadScrollPosition } from '../hooks/useReloadScrollPosition';

/** Scrolls to top instantly on every route change — mount once inside <Router> */
export default function ScrollToTop() {
  const [location] = useLocation();
  useReloadScrollPosition(location);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
      // Do not override the browser's saved position on refresh/back-forward.
      if (navigation?.type === 'reload' || navigation?.type === 'back_forward' || window.location.hash) return;
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [location]);
  return null;
}
