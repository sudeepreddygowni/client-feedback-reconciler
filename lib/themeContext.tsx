'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

export type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeContextType {
  theme: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'system',
  resolvedTheme: 'light',
  setTheme: () => {},
  toggleTheme: () => {},
});

export const THEME_STORAGE_KEY = 'crtheme';
export const LEGACY_THEME_STORAGE_KEY = 'cfr_theme';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>('system');
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    try {
      const crStored = localStorage.getItem(THEME_STORAGE_KEY);
      const legacyStored = localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
      const stored = (crStored || legacyStored) as ThemeMode | null;
      if (stored === 'light' || stored === 'dark' || stored === 'system') {
        setThemeState(stored);
      }
    } catch {
      // Ignore localStorage errors in private browsing
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const root = document.documentElement;
      let isDark = false;
      if (theme === 'dark') {
        isDark = true;
        root.dataset.theme = 'dark';
      } else if (theme === 'light') {
        isDark = false;
        root.dataset.theme = 'light';
      } else {
        isDark = mediaQuery.matches;
        root.removeAttribute('data-theme');
      }

      setResolvedTheme(isDark ? 'dark' : 'light');

      if (isDark) {
        root.classList.add('dark');
        root.classList.remove('light');
      } else {
        root.classList.remove('dark');
        root.classList.add('light');
      }
    };

    applyTheme();

    const handler = () => {
      if (theme === 'system') {
        applyTheme();
      }
    };

    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, [theme]);

  const setTheme = useCallback((newTheme: ThemeMode) => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.add('tsw');
      window.setTimeout(() => {
        document.documentElement.classList.remove('tsw');
      }, 400);
    }
    setThemeState(newTheme);
    try {
      if (newTheme === 'system') {
        localStorage.removeItem(THEME_STORAGE_KEY);
        localStorage.setItem(LEGACY_THEME_STORAGE_KEY, 'system');
      } else {
        localStorage.setItem(THEME_STORAGE_KEY, newTheme);
        localStorage.setItem(LEGACY_THEME_STORAGE_KEY, newTheme);
      }
    } catch {
      // Ignore localStorage errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    const next: ThemeMode = resolvedTheme === 'dark' ? 'light' : 'dark';
    setTheme(next);
  }, [resolvedTheme, setTheme]);

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

export default ThemeProvider;
