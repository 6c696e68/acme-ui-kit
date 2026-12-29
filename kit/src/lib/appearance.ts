// The settings of the page that a visitor may change, without React. One row per setting: the key it is
// remembered under, what counts as a valid value, how it is read from the markup and written to <html>.

import { ACCENTS, SCALES, SCREENS, type Accent, type ScaleName, type ScreenName, type ThemeName } from './settings';

/** The property a custom accent is made from; data-accent="custom" reads it. */
export const ACCENT_SEED = '--ui-accent-seed';

export type AppearanceSetting<Value extends string> = {
  key: string;
  /** For when neither the caller, the storage nor the markup gives a valid value. */
  fallback: Value;
  parse: (value: unknown) => Value | null;
  fromMarkup: (root: HTMLElement) => Value | null;
  apply: (root: HTMLElement, value: Value) => void;
};

const parseTheme = (value: unknown): ThemeName | null => (value === 'light' || value === 'dark' ? value : null);

const parseHex = (value: unknown): `#${string}` | null =>
  typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? (value.toLowerCase() as `#${string}`) : null;

const parseAccent = (value: unknown): Accent | null => ACCENTS.find((name) => name === value) ?? parseHex(value);

const parseScale = (value: unknown): ScaleName | null => SCALES.find((name) => name === value) ?? null;

const parseScreen = (value: unknown): ScreenName | null => SCREENS.find((name) => name === value) ?? null;

const theme: AppearanceSetting<ThemeName> = {
  key: 'ui-theme',
  fallback: 'light',
  parse: parseTheme,
  fromMarkup: (root) => parseTheme(root.getAttribute('data-theme')),
  apply: (root, value) => root.setAttribute('data-theme', value),
};

const accent: AppearanceSetting<Accent> = {
  key: 'ui-accent',
  fallback: 'blue',
  parse: parseAccent,
  fromMarkup: (root) => {
    const name = root.getAttribute('data-accent');
    if (name === 'custom') return parseHex(root.style.getPropertyValue(ACCENT_SEED).trim());
    return ACCENTS.find((preset) => preset === name) ?? null;
  },
  apply: (root, value) => {
    const seed = parseHex(value);
    root.setAttribute('data-accent', seed ? 'custom' : value);
    if (seed) root.style.setProperty(ACCENT_SEED, seed);
    else root.style.removeProperty(ACCENT_SEED);
  },
};

const scale: AppearanceSetting<ScaleName> = {
  key: 'ui-scale',
  fallback: 'medium',
  parse: parseScale,
  fromMarkup: (root) => parseScale(root.getAttribute('data-scale')),
  // No attribute at medium: the kit then sets no root font size, and one an app sets itself stays.
  apply: (root, value) => {
    if (value === 'medium') root.removeAttribute('data-scale');
    else root.setAttribute('data-scale', value);
  },
};

const screen: AppearanceSetting<ScreenName> = {
  key: 'ui-screen',
  fallback: 'auto',
  parse: parseScreen,
  fromMarkup: (root) => parseScreen(root.getAttribute('data-screen')),
  apply: (root, value) => {
    if (value === 'auto') root.removeAttribute('data-screen');
    else root.setAttribute('data-screen', value);
  },
};

export const APPEARANCE = { theme, accent, scale, screen };

/** The value a page starts with: the remembered one, then the one in the markup, then `preferred`. */
export function firstSetting<Value extends string>(setting: AppearanceSetting<Value>, preferred: unknown): Value {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(setting.key);
  } catch {
    // storage is blocked: the choice lasts for this visit only
  }
  return setting.parse(saved) ?? setting.fromMarkup(document.documentElement) ?? setting.parse(preferred) ?? setting.fallback;
}

/** Remembers a choice for the next visit, where the browser allows it. */
export function storeSetting<Value extends string>(setting: AppearanceSetting<Value>, value: Value) {
  try {
    localStorage.setItem(setting.key, value);
  } catch {
    // storage is blocked: the choice lasts for this visit only
  }
}

/** Drops the remembered choice: the next visit starts as if none had been made. */
export function forgetSetting<Value extends string>(setting: AppearanceSetting<Value>) {
  try {
    localStorage.removeItem(setting.key);
  } catch {
    // storage is blocked: nothing was remembered
  }
}
