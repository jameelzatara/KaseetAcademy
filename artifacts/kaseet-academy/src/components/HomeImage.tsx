import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { ImgHTMLAttributes } from 'react';
import { homeImages } from '@/data/home-images';

export const HomeMediaContext = createContext(false);

/** Shared sections retain their original behavior outside the homepage. */
export default function HomeImage(props: ImgHTMLAttributes<HTMLImageElement>) {
  const enabled = useContext(HomeMediaContext);
  const eager = props.fetchPriority === 'high' || props.loading === 'eager';
  const [near, setNear] = useState(eager);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (!enabled || eager || near || !ref.current) return;
    if (!('IntersectionObserver' in window)) { setNear(true); return; }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setNear(true); observer.disconnect(); }
    }, { rootMargin: '200px' });
    observer.observe(ref.current);
    return () => observer.disconnect();
  // A source change can replace <picture><img /></picture> with <img />.
  // Observe the new node rather than leaving the old detached image watched.
  }, [enabled, eager, near, props.src]);
  if (!enabled) return <img {...props} />;
  const optimized = props.src ? homeImages[props.src] : undefined;
  const image = <img {...props} ref={ref}
    src={near ? optimized?.src ?? props.src : undefined}
    srcSet={near ? optimized?.srcSet ?? props.srcSet : undefined}
    sizes={props.sizes ?? '(max-width: 767px) 100vw, 600px'}
    width={props.width ?? optimized?.width}
    height={props.height ?? (props.width ? undefined : optimized?.height)}
    loading={eager ? 'eager' : 'lazy'} decoding="async" />;
  if (!optimized) return image;
  return <picture style={{ display: 'contents' }}>
    <source media="(max-width: 767px)" srcSet={near ? optimized.srcSet.split(', ')[0] : undefined} sizes={props.sizes ?? '100vw'} />
    {image}
  </picture>;
}
