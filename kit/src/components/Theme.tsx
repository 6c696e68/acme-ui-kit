import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import type { Accent, ScaleName, ScreenName, ThemeName } from '../lib/settings';
import { APPEARANCE, firstSetting, forgetSetting, storeSetting, type AppearanceSetting } from '../lib/appearance';

export { ACCENTS, SCALES, SCREENS, type Accent, type AccentName, type ScaleName, type ScreenName, type ThemeName } from '../lib/settings';

type ThemeContext = {
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
  toggleTheme: () => void;
  accent: Accent;
  setAccent: (accent: Accent) => void;
  scale: ScaleName;
  setScale: (scale: ScaleName) => void;
  screen: ScreenName;
  setScreen: (screen: ScreenName) => void;
  /** Accent, size and screen go back to the defaults of the provider and are forgotten; the theme stays. */
  resetAppearance: () => void;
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

  const reset = useCallback(() => {
    setValue(setting.parse(preferred) ?? setting.fallback);
    forgetSetting(setting);
  }, [setting, preferred]);

  return [value, set, reset] as const;
}

export type ThemeProviderProps = { children: ReactNode; defaultTheme?: ThemeName; defaultAccent?: Accent; defaultScale?: ScaleName; defaultScreen?: ScreenName };

/**
 * Owns the theme, the accent, the size and the screen of the page: writes data-theme, data-accent, data-scale
 * and data-screen on <html> and remembers the choice. A custom accent is data-accent="custom" with its colour in
 * --ui-accent-seed. The medium size is the page without data-scale, and the auto screen the page without
 * data-screen; the tv screen is for reading from across a room. A part of the page that needs its own theme sets
 * data-theme on an element instead.
 */
export function ThemeProvider({ children, defaultTheme = 'light', defaultAccent = 'blue', defaultScale = 'medium', defaultScreen = 'auto' }: ThemeProviderProps) {
  const [theme, setTheme] = useSetting(APPEARANCE.theme, defaultTheme);
  const [accent, setAccent, resetAccent] = useSetting(APPEARANCE.accent, defaultAccent);
  const [scale, setScale, resetScale] = useSetting(APPEARANCE.scale, defaultScale);
  const [screen, setScreen, resetScreen] = useSetting(APPEARANCE.screen, defaultScreen);

  const resetAppearance = useCallback(() => {
    resetAccent();
    resetScale();
    resetScreen();
  }, [resetAccent, resetScale, resetScreen]);

  const value = useMemo<ThemeContext>(
    () => ({ theme, setTheme, toggleTheme: () => setTheme(theme === 'dark' ? 'light' : 'dark'), accent, setAccent, scale, setScale, screen, setScreen, resetAppearance }),
    [theme, setTheme, accent, setAccent, scale, setScale, screen, setScreen, resetAppearance],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

/** The theme of the page and the functions that change it. Needs a ThemeProvider above. */
export function useTheme(): ThemeContext {
  const context = useContext(Context);
  if (!context) throw new Error('useTheme needs a <ThemeProvider> above it');
  return context;
}
