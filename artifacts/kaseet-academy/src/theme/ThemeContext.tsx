/**
 * Dark (default, the original Kaseet look) / light theme.
 * Sets <html data-theme="light|dark">; colours come from CSS variables in src/theme.css.
 * index.html applies the stored theme before the first paint (no flash).
 */
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type Theme = 'dark' | 'light';
const LS_KEY = 'kaseet-theme';

function readInitial(): Theme {
  try {
    const v = localStorage.getItem(LS_KEY);
    if (v === 'light' || v === 'dark') return v;
  } catch { /* ignore */ }
  return 'dark';
}

interface ThemeCtx { theme: Theme; isLight: boolean; setTheme: (t: Theme) => void; toggle: () => void }
const Ctx = createContext<ThemeCtx>({ theme: 'dark', isLight: false, setTheme: () => {}, toggle: () => {} });

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(readInitial);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#FBF8F1' : '#1A2533');
  }, [theme]);

  const setTheme = useCallback((t: Theme) => {
    try { localStorage.setItem(LS_KEY, t); } catch { /* ignore */ }
    setThemeState(t);
  }, []);
  const toggle = useCallback(() => setTheme(theme === 'dark' ? 'light' : 'dark'), [theme, setTheme]);

  return <Ctx.Provider value={{ theme, isLight: theme === 'light', setTheme, toggle }}>{children}</Ctx.Provider>;
}

export function useTheme() {
  return useContext(Ctx);
}
