/**
 * Site language (Arabic default, English optional).
 *
 * How to translate a component:
 *   const { tr, isEn } = useLang();
 *   <h2>{tr('دوراتنا المتميّزة', 'Our featured courses')}</h2>
 *
 * For data modules (no hooks), keep both languages side by side and pick at render time:
 *   const TITLE = { ar: 'عنوان', en: 'Title' };   →   pick(TITLE, lang)
 *
 * The choice is stored in localStorage ('kaseet-lang') and can be forced with ?lang=en / ?lang=ar.
 * index.html applies lang/dir before the first paint, so there is no right-to-left flash.
 */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type Lang = 'ar' | 'en';
export type Bi<T = string> = { ar: T; en: T };

const LS_KEY = 'kaseet-lang';

export function readInitialLang(): Lang {
  // Build-time prerender (src/entry-ssr.tsx) sets the language of the copy it is writing.
  const ssr = (globalThis as { __KASEET_SSR_LANG__?: Lang }).__KASEET_SSR_LANG__;
  if (ssr) return ssr;
  try {
    const q = new URLSearchParams(window.location.search).get('lang');
    if (q === 'en' || q === 'ar') return q;
    const v = localStorage.getItem(LS_KEY);
    if (v === 'en' || v === 'ar') return v;
  } catch { /* SSR / private mode */ }
  return 'ar';
}

export function applyLangToDocument(lang: Lang) {
  const el = document.documentElement;
  el.lang = lang;
  el.dir = lang === 'ar' ? 'rtl' : 'ltr';
}

/** Pick the right side of a bilingual value. Plain strings pass through (not yet translated). */
export function pick<T>(v: Bi<T> | T, lang: Lang): T {
  if (v && typeof v === 'object' && 'ar' in (v as object) && 'en' in (v as object)) return (v as Bi<T>)[lang];
  return v as T;
}

interface LangCtx {
  lang: Lang;
  isEn: boolean;
  dir: 'rtl' | 'ltr';
  setLang: (l: Lang) => void;
  /** tr('عربي', 'English') — works for strings and JSX. */
  tr: <T,>(ar: T, en: T) => T;
}

const Ctx = createContext<LangCtx>({
  lang: 'ar', isEn: false, dir: 'rtl', setLang: () => {}, tr: (ar) => ar,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readInitialLang);

  useEffect(() => { applyLangToDocument(lang); }, [lang]);

  const setLang = useCallback((l: Lang) => {
    try { localStorage.setItem(LS_KEY, l); } catch { /* ignore */ }
    // Keep the address in step with the language: English pages live at ?lang=en,
    // so a link copied from the address bar opens in the language it was copied in.
    try {
      const u = new URL(window.location.href);
      if (l === 'en') u.searchParams.set('lang', 'en'); else u.searchParams.delete('lang');
      if (u.href !== window.location.href) window.history.replaceState(window.history.state, '', u.toString());
    } catch { /* ignore */ }
    setLangState(l);
  }, []);

  const value = useMemo<LangCtx>(() => ({
    lang,
    isEn: lang === 'en',
    dir: lang === 'ar' ? 'rtl' : 'ltr',
    setLang,
    tr: (ar, en) => (lang === 'en' ? en : ar),
  }), [lang, setLang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLang() {
  return useContext(Ctx);
}
