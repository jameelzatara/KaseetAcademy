import { useState } from 'react';
import { useLang } from '@/i18n/LanguageContext';
import type { CSSProperties } from 'react';
import { GRAD_REELS, cover, Player, reelAccent } from './ReelPlayer';
import './hero-wall.css';

/*
 * Hero wall: columns of graduation reels drifting up and down.
 * A tile opens the full-screen player. Each tile carries the colour of its kind of work.
 */

// Spread the reels over the columns so neighbours differ: three columns on laptops,
// plus extra phone/tablet columns that mix them in other orders.
const N = GRAD_REELS.length;
const ORDERS = [0, 1, 2].map((c) => Array.from({ length: N }, (_, i) => i).filter((i) => i % 3 === c));
ORDERS.push(Array.from({ length: N }, (_, i) => N - 1 - i).filter((i) => i % 2 === 1));
// Columns 5 and 6 only show on tablets.
ORDERS.push(Array.from({ length: N }, (_, i) => N - 1 - i).filter((i) => i % 2 === 0));
ORDERS.push(Array.from({ length: N }, (_, i) => (i * 5) % N));

const Play = ({ s = 16 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5l11 7-11 7z" /></svg>;

export default function HeroWall({ open, setOpen }: { open: number | null; setOpen: (i: number | null) => void }) {
  const { tr, isEn } = useLang();
  const [paused, setPaused] = useState(false);
  const L = (p: [string, string]) => (isEn ? p[1] : p[0]);

  // Only the first copy of the three laptop columns takes keyboard focus: the rest repeat the same reels.
  const tile = (i: number, k: string, hidden: boolean) => {
    const r = GRAD_REELS[i];
    return (
      <button key={k} type="button" className="khw-tile" onClick={() => setOpen(i)} style={{ '--acc': reelAccent(r) } as CSSProperties}
        tabIndex={hidden ? -1 : 0} aria-hidden={hidden || undefined} aria-label={tr(`شاهد: ${L(r.title)}`, `Watch: ${L(r.title)}`)}>
        <img src={cover(r.code)} alt="" loading="lazy" decoding="async" />
        <span className="khw-shade" />
        <span className="khw-play"><Play s={20} /></span>
        <span className="khw-cap">{L(r.kind)}</span>
      </button>
    );
  };

  return (
    <>
      <div className={`khw${paused ? ' is-paused' : ''}`} aria-label={tr('مشاريع طلاب كاسيت', 'Kaseet student projects')} role="region">
        <div className="khw-cols">
          {ORDERS.map((order, c) => (
            <div key={c} className={`khw-col khw-col--${c}`}>
              <div className="khw-track">
                {[0, 1].map((copy) => (
                  <div key={copy} className="khw-set">
                    {order.map((i, j) => tile(i, `${copy}-${j}`, copy === 1 || c >= 3))}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <button type="button" className="khw-pause" onClick={() => setPaused((p) => !p)}
          aria-label={paused ? tr('تشغيل الحركة', 'Play motion') : tr('إيقاف الحركة', 'Pause motion')} data-testid="button-wall-pause">
          {paused
            ? <Play s={14} />
            : <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>}
        </button>
      </div>
      {open !== null && <Player start={open} onClose={() => setOpen(null)} />}
    </>
  );
}
