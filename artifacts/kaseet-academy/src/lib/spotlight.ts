/** Feeds the mouse position to cards marked .k-spot, so their light can follow it (see brand.css). */
export function installSpotlight() {
  if (typeof window === 'undefined' || !window.matchMedia('(hover: hover)').matches) return;
  let raf = 0, ev: PointerEvent | null = null;
  window.addEventListener('pointermove', (e) => {
    ev = e;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const el = (ev?.target as Element | null)?.closest?.('.k-spot') as HTMLElement | null;
      if (!el || !ev) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${ev.clientX - r.left}px`);
      el.style.setProperty('--my', `${ev.clientY - r.top}px`);
    });
  }, { passive: true });
}
