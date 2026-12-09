import React, { lazy, Suspense, useState, useEffect, useRef } from 'react';
import logo from '@assets/optimized/kaseet-logo-160.webp';
import { useCurrency } from '../context/CurrencyContext';
import { CURRENCY_LIST, CURRENCY_SYMBOLS, CURRENCY_NAMES, CURRENCY_NAMES_EN, CURRENCY_SYMBOLS_EN } from '../data/currency';
import { useLang } from '@/i18n/LanguageContext';
import { useTheme } from '@/theme/ThemeContext';
import { Sun, Moon } from 'lucide-react';

const QuickMenu = lazy(() => import('./QuickMenu'));

const toggleStyle: React.CSSProperties = {
  width: 40, height: 40, flexShrink: 0,
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
  borderRadius: '50%', border: '1px solid rgb(var(--k-w) / 0.14)',
  background: 'rgb(var(--k-w) / 0.05)', color: 'var(--k-gold-text)',
  cursor: 'pointer', transition: 'background .2s',
};

export default function Navbar() {
  const [solid,        setSolid]        = useState(false);
  const [showCurrency, setShowCurrency] = useState(false);
  const [showMenu,     setShowMenu]     = useState(false);
  const [menuLoaded,   setMenuLoaded]   = useState(false);
  useEffect(() => { if (showMenu) setMenuLoaded(true); }, [showMenu]);
  const { currency, setCurrency } = useCurrency();
  const { tr, isEn, setLang, dir } = useLang();
  const { isLight, toggle } = useTheme();
  const dropRef  = useRef<HTMLDivElement>(null);
  // Use a native URL for the brand mark so it always returns visitors to the
  // homepage even if an embedded browser has lost the SPA router state.
  const homeHref = import.meta.env.BASE_URL || '/';

  // ── Solid nav: always solid on non-hero pages or light-hero pages; follows scroll on dark hero ──
  useEffect(() => {
    const hero = document.querySelector('.sec--hero');
    if (!hero) {
      setSolid(true);   // sub-pages have no hero — always solid
      return;
    }
    // If hero has a light background, keep nav solid always
    const isLightHero = hero.classList.contains('sec--hero-light') ||
      (hero as HTMLElement).dataset.navTheme === 'light';
    if (isLightHero) {
      setSolid(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([entry]) => setSolid(!entry.isIntersecting),
      { rootMargin: '-72px 0px 0px 0px' },
    );
    obs.observe(hero);
    return () => obs.disconnect();
  }, []);

  // ── Close currency dropdown on outside click ───────────────
  useEffect(() => {
    function handle(e: MouseEvent) {
      if (showCurrency && dropRef.current && !dropRef.current.contains(e.target as Node)) {
        setShowCurrency(false);
      }
    }
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [showCurrency]);

  return (
    <>
      {/* Skip-to-content link */}
      <a
        href="#main"
        style={{
          position: 'absolute', top: -60, left: 8, zIndex: 9999,
          background: '#FFC107', color: '#121927',
          padding: '8px 16px', borderRadius: 8,
          fontFamily: 'var(--font-ar)', fontWeight: 700, fontSize: 14,
          textDecoration: 'none', transition: 'top .2s',
        }}
        onFocus={e => (e.currentTarget.style.top = '8px')}
        onBlur={e  => (e.currentTarget.style.top = '-60px')}
      >
        {tr('تجاوز إلى المحتوى', 'Skip to content')}
      </a>

      <header
        className={`nav${solid ? ' is-solid' : ''}`}
        style={{
          position: 'fixed', top: 0, left: 0, right: 0,
          zIndex: 9999, height: solid ? 62 : 72,
          background: solid ? 'rgb(var(--k-nav) / .92)' : 'transparent',
          backdropFilter: solid ? 'blur(10px)' : 'none',
          WebkitBackdropFilter: solid ? 'blur(10px)' : 'none',
          borderBottom: `1px solid ${solid ? 'rgba(255,193,7,0.18)' : 'transparent'}`,
          boxShadow: solid ? '0 8px 30px rgb(var(--k-shadow) / .22)' : 'none',
          transition: 'background .28s ease, border-color .28s ease, height .28s ease, box-shadow .28s ease',
          padding: '0 clamp(16px,3vw,40px)',
          display: 'flex', alignItems: 'center',
        }}
      >
        <div style={{ maxWidth: 1280, width: '100%', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>

          {/* Logo — right (RTL start) */}
          <div style={{ flexShrink: 0 }}>
            <a
              href={homeHref}
              aria-label={tr('كاسيت أكاديمي — الصفحة الرئيسية', 'Kaseet Academy — home')}
              onClick={() => setShowMenu(false)}
              style={{ display: 'flex', alignItems: 'center' }}
            >
              <img src={logo} alt={tr('كاسيت أكاديمي', 'Kaseet Academy')} style={{ height: 46, width: 'auto', objectFit: 'contain' }} />
            </a>
          </div>

          {/* Actions — left (RTL end) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 'clamp(8px,1.5vw,20px)' }}>

            {/* CTA */}
            <a
              href={`${import.meta.env.BASE_URL}voice-test`}
              className="nav-cta"
              style={{
                background: '#FFC107', color: '#121927',
                fontFamily: 'var(--font-ar)', fontWeight: 700,
                padding: '10px clamp(16px,2vw,28px)', borderRadius: 999,
                fontSize: 'clamp(13px,1.2vw,15px)',
                textDecoration: 'none', display: 'inline-block', whiteSpace: 'nowrap',
                transition: 'transform .2s, box-shadow .2s',
              }}
              onMouseEnter={(event) => {
                event.currentTarget.style.transform = 'translateY(-2px)';
                event.currentTarget.style.boxShadow = '0 8px 25px rgba(255,193,7,0.40)';
              }}
              onMouseLeave={(event) => {
                event.currentTarget.style.transform = 'none';
                event.currentTarget.style.boxShadow = 'none';
              }}
            >
              {tr('سمّعنا صوتك', 'Test your voice')}
            </a>

            {/* Currency pill */}
            <div ref={dropRef} style={{ position: 'relative' }}>
              <button
                onClick={() => setShowCurrency(v => !v)}
                style={{
                  display: 'none',
                  alignItems: 'center', gap: 5,
                  background: 'rgb(var(--k-w) / 0.07)',
                  border: '1px solid rgb(var(--k-w) / 0.14)',
                  borderRadius: 999, padding: '7px 14px',
                  color: 'rgb(var(--k-fg) / 0.86)',
                  fontFamily: 'Poppins, sans-serif', fontWeight: 600, fontSize: 13,
                  cursor: 'pointer', transition: 'background .2s',
                }}
                className="currency-pill-btn"
              >
                {(isEn ? CURRENCY_SYMBOLS_EN : CURRENCY_SYMBOLS)[currency]} {currency}
                <span style={{ fontSize: 9, opacity: 0.6, marginInlineStart: 2 }}>▾</span>
              </button>

              {showCurrency && (
                <div
                  className="ka-pop-in"
                  style={{
                    position: 'absolute', top: 'calc(100% + 8px)', insetInlineEnd: 0,
                    background: 'var(--k-pop)', border: '1px solid rgba(255,193,7,0.18)',
                    borderRadius: 14, overflow: 'hidden',
                    boxShadow: '0 12px 40px rgb(var(--k-shadow) / 0.3)',
                    minWidth: 210, zIndex: 9999,
                    direction: dir,
                    maxHeight: 380, overflowY: 'auto',
                  }}
                >
                  {CURRENCY_LIST.map(c => (
                    <button
                      key={c}
                      onClick={() => { setCurrency(c); setShowCurrency(false); }}
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        width: '100%', padding: '10px 16px',
                        background: c === currency ? 'rgba(255,193,7,0.10)' : 'transparent',
                        border: 'none', cursor: 'pointer',
                        color: c === currency ? 'var(--k-gold-text)' : 'rgb(var(--k-fg) / 0.78)',
                        fontFamily: 'var(--font-ar)', fontSize: 13, fontWeight: c === currency ? 700 : 500,
                        transition: 'background .15s',
                        textAlign: 'start',
                      }}
                      onMouseEnter={e => { if (c !== currency) (e.currentTarget as HTMLButtonElement).style.background = 'rgb(var(--k-w) / 0.05)'; }}
                      onMouseLeave={e => { if (c !== currency) (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
                    >
                      <span style={{ fontFamily: 'Poppins, sans-serif', fontSize: 11, opacity: 0.7 }}>
                        {(isEn ? CURRENCY_SYMBOLS_EN : CURRENCY_SYMBOLS)[c]} {c}
                      </span>
                      <span>{isEn ? CURRENCY_NAMES_EN[c] : CURRENCY_NAMES[c]}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Language + theme toggles */}
            <button
              onClick={() => setLang(isEn ? 'ar' : 'en')}
              aria-label={isEn ? 'التبديل إلى العربية' : 'Switch to English'}
              title={isEn ? 'العربية' : 'English'}
              lang={isEn ? 'ar' : 'en'}
              style={toggleStyle}
              className="nav-toggle"
            >
              <span style={{ fontFamily: isEn ? 'var(--font-ar)' : 'Poppins, sans-serif', fontWeight: 700, fontSize: isEn ? 15 : 12.5, lineHeight: 1 }}>
                {isEn ? 'ع' : 'EN'}
              </span>
            </button>
            <button
              onClick={toggle}
              aria-label={isLight ? tr('الوضع الغامق', 'Dark mode') : tr('الوضع الفاتح', 'Light mode')}
              title={isLight ? tr('الوضع الغامق', 'Dark mode') : tr('الوضع الفاتح', 'Light mode')}
              style={toggleStyle}
              className="nav-toggle"
            >
              {isLight ? <Moon size={17} strokeWidth={2.2} /> : <Sun size={17} strokeWidth={2.2} />}
            </button>

            {/* Hamburger — opens QuickMenu overlay */}
            <button
              aria-label={tr('القائمة', 'Menu')}
              aria-expanded={showMenu}
              onClick={() => setShowMenu(v => !v)}
              className="glass-panel nav-burger"
              style={{
                width: 48, height: 48, display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center', gap: 5,
                borderRadius: '50%', border: '1px solid rgb(var(--k-w) / 0.10)',
                cursor: 'pointer', background: 'rgb(var(--k-w) / 0.04)',
                transition: 'background .2s',
              }}
              onMouseEnter={e => (e.currentTarget.style.background = 'rgb(var(--k-w) / 0.12)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'rgb(var(--k-w) / 0.04)')}
            >
              <span style={{ width: 20, height: 2, background: '#FFC107', borderRadius: 2, display: 'block' }} />
              <span style={{ width: 20, height: 2, background: '#FFC107', borderRadius: 2, display: 'block' }} />
              <span style={{ width: 20, height: 2, background: '#FFC107', borderRadius: 2, display: 'block' }} />
            </button>

          </div>
        </div>
      </header>

      <style>{`
        @media (min-width: 768px) {
          .currency-pill-btn { display: inline-flex !important; }
        }
        @media (max-width: 420px) {
          .nav-toggle { width: 34px !important; height: 34px !important; }
          .nav-burger { width: 40px !important; height: 40px !important; }
          .nav-cta { padding: 9px 13px !important; font-size: 12.5px !important; }
          header.nav img { height: 38px !important; }
        }
      `}</style>

      {/* Quick Menu — centered overlay panel */}
      {/* Stays mounted after the first open so the close animation can play */}
      {menuLoaded && (
        <Suspense fallback={null}>
          <QuickMenu open={showMenu} onClose={() => setShowMenu(false)} />
        </Suspense>
      )}
    </>
  );
}
