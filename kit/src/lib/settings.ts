// The names and values of the theme and the accent, as an app writes them.

export type ThemeName = 'light' | 'dark';

/** The accent sets declared in tokens.kit.css (section K2). */
export const ACCENTS = ['blue', 'violet', 'green', 'orange', 'pink', 'graphite', 'teal', 'indigo', 'red', 'amber'] as const;
export type AccentName = (typeof ACCENTS)[number];

/** A preset, or any colour written as # and six hex digits. */
export type Accent = AccentName | `#${string}`;
