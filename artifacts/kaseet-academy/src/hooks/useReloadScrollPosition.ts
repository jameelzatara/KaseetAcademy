import { useEffect, useRef } from 'react';

/**
 * Native restoration can run before a lazy route has enough height.
 * Restore only full-document reloads/history restores, never ordinary links.
 */
export function useReloadScrollPosition(route: string) {
  const firstRoute = useRef(true);
  useEffect(() => {
    const key = `kaseet:scroll:${window.location.pathname}`;
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    const restore = firstRoute.current && !window.location.hash && navigation
      && new URL(navigation.name).pathname === window.location.pathname
      && (navigation.type === 'reload' || navigation.type === 'back_forward');
    firstRoute.current = false;
    let target = 0;
    try { target = restore ? Number(sessionStorage.getItem(key) ?? 0) : 0; } catch { /* Storage may be disabled. */ }
    if (!Number.isFinite(target) || target < 0) target = 0;
    let restoring = target > 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let frame = 0;
    let observer: ResizeObserver | undefined;
    let restoreTimeout: ReturnType<typeof setTimeout> | undefined;

    const save = () => {
      if (restoring) return;
      try { sessionStorage.setItem(key, String(window.scrollY)); } catch { /* Best effort. */ }
    };
    const finishRestoring = () => {
      restoring = false;
      observer?.disconnect();
      clearTimeout(restoreTimeout);
    };
    const tryRestore = () => {
      if (!restoring) return;
      if (document.documentElement.scrollHeight - window.innerHeight >= target) {
        window.scrollTo({ top: target, left: 0, behavior: 'instant' });
        finishRestoring();
      }
    };
    if (restoring) {
      if ('ResizeObserver' in window) {
        observer = new ResizeObserver(tryRestore);
        observer.observe(document.documentElement);
      }
      frame = requestAnimationFrame(tryRestore);
      restoreTimeout = setTimeout(finishRestoring, 10000);
    }
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(save, 120);
    };
    // User input takes precedence over any pending restoration.
    const interrupt = () => finishRestoring();
    const onVisibility = () => { if (document.hidden) save(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pagehide', save);
    window.addEventListener('touchstart', interrupt, { passive: true });
    window.addEventListener('wheel', interrupt, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      save();
      clearTimeout(timer);
      clearTimeout(restoreTimeout);
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', save);
      window.removeEventListener('touchstart', interrupt);
      window.removeEventListener('wheel', interrupt);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [route]);
}
