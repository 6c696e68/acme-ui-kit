import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';

export type ThemeName = 'light' | 'dark';

/** The accent sets declared in tokens.kit.css (section K2). */
export const ACCENTS = ['blue', 'violet', 'green', 'orange', 'pink', 'graphite'] as const;
export type AccentName = (typeof ACCENTS)[number];

type ThemeContext = {
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
  toggleTheme: () => void;
  accent: AccentName;
  setAccent: (accent: AccentName) => void;
};

const Context = createContext<ThemeContext | null>(null);

const THEME_KEY = 'ui-theme';
const ACCENT_KEY = 'ui-accent';

function stored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage is blocked: the choice lasts for this visit only
  }
}

function store(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // same as above
  }
}

const isAccent = (value: string | null): value is AccentName => ACCENTS.includes(value as AccentName);

function firstTheme(fallback: ThemeName): ThemeName {
  const saved = stored(THEME_KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  const onRoot = document.documentElement.getAttribute('data-theme');
  return onRoot === 'light' || onRoot === 'dark' ? onRoot : fallback;
}

function firstAccent(fallback: AccentName): AccentName {
  const saved = stored(ACCENT_KEY);
  if (isAccent(saved)) return saved;
  const onRoot = document.documentElement.getAttribute('data-accent');
  return isAccent(onRoot) ? onRoot : fallback;
}

export type ThemeProviderProps = { children: ReactNode; defaultTheme?: ThemeName; defaultAccent?: AccentName };

/**
 * Owns the theme and the accent of the page: writes data-theme and data-accent on <html> and remembers the
 * choice. A part of the page that needs its own theme sets data-theme on an element instead.
 */
export function ThemeProvider({ children, defaultTheme = 'light', defaultAccent = 'blue' }: ThemeProviderProps) {
  const [theme, setThemeState] = useState<ThemeName>(() => firstTheme(defaultTheme));
  const [accent, setAccentState] = useState<AccentName>(() => firstAccent(defaultAccent));

  // Layout effects: they run before the effects of the children, which may read the new colours.
  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-accent', accent);
  }, [accent]);

  const setTheme = useCallback((next: ThemeName) => {
    setThemeState(next);
    store(THEME_KEY, next);
  }, []);

  const setAccent = useCallback((next: AccentName) => {
    setAccentState(next);
    store(ACCENT_KEY, next);
  }, []);

  const value = useMemo<ThemeContext>(
    () => ({ theme, setTheme, toggleTheme: () => setTheme(theme === 'dark' ? 'light' : 'dark'), accent, setAccent }),
    [theme, setTheme, accent, setAccent],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

/** The theme of the page and the functions that change it. Needs a ThemeProvider above. */
export function useTheme(): ThemeContext {
  const context = useContext(Context);
  if (!context) throw new Error('useTheme needs a <ThemeProvider> above it');
  return context;
}
