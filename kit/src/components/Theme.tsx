import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import type { Accent, ScaleName, ThemeName } from '../lib/settings';
import { APPEARANCE, firstSetting, storeSetting, type AppearanceSetting } from '../lib/appearance';

export { ACCENTS, SCALES, type Accent, type AccentName, type ScaleName, type ThemeName } from '../lib/settings';

type ThemeContext = {
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
  toggleTheme: () => void;
  accent: Accent;
  setAccent: (accent: Accent) => void;
  scale: ScaleName;
  setScale: (scale: ScaleName) => void;
};

const Context = createContext<ThemeContext | null>(null);

/** One setting of the page as state: written on <html> and remembered when changed. */
function useSetting<Value extends string>(setting: AppearanceSetting<Value>, preferred: Value) {
  const [value, setValue] = useState<Value>(() => firstSetting(setting, preferred));

  // A layout effect: it runs before the effects of the children, which may read the new colours.
  useLayoutEffect(() => {
    setting.apply(document.documentElement, value);
  }, [setting, value]);

  const set = useCallback(
    (next: Value) => {
      const valid = setting.parse(next) ?? setting.parse(preferred) ?? setting.fallback;
      setValue(valid);
      storeSetting(setting, valid);
    },
    [setting, preferred],
  );

  return [value, set] as const;
}

export type ThemeProviderProps = { children: ReactNode; defaultTheme?: ThemeName; defaultAccent?: Accent; defaultScale?: ScaleName };

/**
 * Owns the theme, the accent and the size of the page: writes data-theme, data-accent and data-scale on <html>
 * and remembers the choice. A custom accent is data-accent="custom" with its colour in --ui-accent-seed. The
 * medium size is the page without data-scale. A part of the page that needs its own theme sets data-theme on an
 * element instead.
 */
export function ThemeProvider({ children, defaultTheme = 'light', defaultAccent = 'blue', defaultScale = 'medium' }: ThemeProviderProps) {
  const [theme, setTheme] = useSetting(APPEARANCE.theme, defaultTheme);
  const [accent, setAccent] = useSetting(APPEARANCE.accent, defaultAccent);
  const [scale, setScale] = useSetting(APPEARANCE.scale, defaultScale);

  const value = useMemo<ThemeContext>(
    () => ({ theme, setTheme, toggleTheme: () => setTheme(theme === 'dark' ? 'light' : 'dark'), accent, setAccent, scale, setScale }),
    [theme, setTheme, accent, setAccent, scale, setScale],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

/** The theme of the page and the functions that change it. Needs a ThemeProvider above. */
export function useTheme(): ThemeContext {
  const context = useContext(Context);
  if (!context) throw new Error('useTheme needs a <ThemeProvider> above it');
  return context;
}
