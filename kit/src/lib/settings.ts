// The names and values of the theme and the accent, as an app writes them.

export type ThemeName = 'light' | 'dark';

/** The accent sets declared in tokens.kit.css (section K2). */
export const ACCENTS = ['blue', 'violet', 'green', 'orange', 'pink', 'graphite', 'teal', 'indigo', 'red', 'amber'] as const;
export type AccentName = (typeof ACCENTS)[number];

/** A preset, or any colour written as # and six hex digits. */
export type Accent = AccentName | `#${string}`;

/** The sizes of the whole interface: data-scale on <html>. Medium is the page without the attribute. */
export const SCALES = ['small', 'medium', 'large'] as const;
export type ScaleName = (typeof SCALES)[number];

/** The kind of screen the interface is read on: data-screen on <html>. Auto is the page without the attribute. */
export const SCREENS = ['auto', 'tv'] as const;
export type ScreenName = (typeof SCREENS)[number];
