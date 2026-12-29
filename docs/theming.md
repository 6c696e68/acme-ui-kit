# Theming

Every colour, size, radius, shadow, duration and layer is a CSS custom property. Raw values live in two files only:

| File | Holds |
| --- | --- |
| `tokens.css` | The scales (type, radius, motion, layers), the page colours, the tokens of the landing page |
| `kit/src/styles/tokens.kit.css` | The tokens of the kit, `--ui-*` |

## Theme, accent, size and screen

`ThemeProvider` owns four settings of the page, and `useTheme` reads and changes them.

| Setting | Values | From `useTheme` | Provider prop | On `<html>` | Storage key |
| --- | --- | --- | --- | --- | --- |
| Theme | `light`, `dark` | `theme`, `setTheme`, `toggleTheme` | `defaultTheme` | `data-theme` | `ui-theme` |
| Accent | a preset or `#rrggbb` | `accent`, `setAccent` | `defaultAccent` | `data-accent` | `ui-accent` |
| Size | `small`, `medium`, `large` | `scale`, `setScale` | `defaultScale` | `data-scale`, none at medium | `ui-scale` |
| Screen | `auto`, `tv` | `screen`, `setScreen` | `defaultScreen` | `data-screen`, none at auto | `ui-screen` |

```tsx
import { Button, ColorSwatches, Segmented, Switch, useTheme, type Accent } from './acme/kit/src';

export function Appearance() {
  const { theme, toggleTheme, accent, setAccent, scale, setScale, screen, setScreen, resetAppearance } = useTheme();
  return (
    <>
      <Switch label="Dark theme" checked={theme === 'dark'} onChange={toggleTheme} />
      <ColorSwatches
        aria-label="Accent"
        options={[
          { value: 'blue', label: 'Blue', accent: 'blue' },
          { value: 'teal', label: 'Teal', accent: 'teal' },
          { value: '#7a1f5c', label: 'Plum', color: '#7a1f5c' },
        ]}
        value={accent}
        onChange={(value) => setAccent(value as Accent)}
      />
      <Segmented
        aria-label="Size"
        options={[
          { value: 'small', label: 'Small' },
          { value: 'medium', label: 'Medium' },
          { value: 'large', label: 'Large' },
        ]}
        value={scale}
        onChange={setScale}
      />
      <Switch label="TV screen" checked={screen === 'tv'} onChange={(on) => setScreen(on ? 'tv' : 'auto')} />
      <Button onClick={resetAppearance}>Reset</Button>
    </>
  );
}
```

- A page starts with the remembered value, then the attribute on `<html>`, then the provider prop, then the built-in value: `light`, `blue`, `medium`, `auto`.
- An invalid value is never applied. A setter given one uses the provider prop instead.
- `resetAppearance` puts accent, size and screen back to the provider props and forgets them. It leaves the theme alone.

### AppearancePanel

`AppearancePanel` is the ready-made form of these settings. It needs a `ThemeProvider` above it, and goes into a `Popover` or a settings page. `sections` is optional and picks the parts to show. Its Reset leaves the theme alone.

```tsx
<AppearancePanel sections={['theme', 'accent', 'scale', 'screen']} />
```

## Accent

- Presets: `blue`, `violet`, `green`, `orange`, `pink`, `graphite`, `teal`, `indigo`, `red`, `amber`.
- Any other colour is `#` and six hex digits: `setAccent('#7a1f5c')` or `defaultAccent="#7a1f5c"`. Short forms and colour names are not accepted.
- `AccentName` is a preset name. `Accent` is a preset name or such a colour, and is what `setAccent` takes. The `accent` field of a `ColorSwatches` option takes an `AccentName` only.
- `ACCENTS` lists the preset names.
- A custom colour is written as `data-accent="custom"` with the colour in `--ui-accent-seed`.
- The kit makes the mark, fill, text and on-fill colours from that one colour, by its luminance. A fill can be darker than the colour picked, so white text reads on it; a light colour keeps its fill and takes dark text.
- The page has one accent at a time.

## Size

`small` and `large` change the root font size to 90% and 112.5%, so type, control heights and everything else in `rem` follow. Spacing in `--ui-unit` does not. The size multiplies with the growth on large screens and TVs. At `small` the steps from 10 to 14 are raised so text stays readable.

`medium` writes no attribute, so below 2560px a font size that the app sets on `<html>` stays.

On touch screens a `small` page still gives medium controls 40px and large ones 44px.

The size applies to the whole page: `data-scale` works on `<html>` only. For one region use the `size` prop of the components.

## Large screens and TVs

From a width of `160em` (2560px at a 16px browser font) the root font size grows with the screen: at a 16px browser font, 16px at 2560 x 1440 and 24px at 3840 x 2160. A larger browser font starts later and grows from its own size. The shorter side limits it: the width counts no more than 16:9 of the height, so an ultrawide screen does not grow too much. The content width becomes 96rem. A font size the app sets on `<html>` wins, as long as the size is medium and the screen is auto.

`data-screen="tv"` is for reading from across a room, at any width:

- the root font size is the larger of the browser's and 1/72 of the width of a 16:9 picture;
- the app frame, dialogs, drawers, sheets, toasts, a `Banner` across the top, the website blocks, the auth pages and the error pages keep 5% of the screen free at each edge, because a TV can cut the picture off; backgrounds still reach the edge. Menus and popovers keep it too, where they fit;
- the focus outline is thicker.

It is switched on by hand: `setScreen('tv')`, `defaultScreen="tv"` or the attribute. A browser does not say how far away the reader sits, and a TV reports the same width as a monitor, so the kit cannot detect it.

## Without React

Set the attributes yourself:

```html
<html data-theme="dark" data-accent="custom" style="--ui-accent-seed: #7a1f5c" data-scale="large" data-screen="tv">
```

## A region with its own look

`data-theme` and `data-accent` also work on a single element:

```tsx
import { Card } from './acme/kit/src';

export const Preview = () => (
  <div data-theme="dark" data-accent="green">
    <Card title="Always dark">This part ignores the theme of the page.</Card>
  </div>
);
```

Menus, popovers and dialogs opened from such a region take its theme and accent with them.

## Limits

- From 2560px up, and in TV mode, browser zoom changes little: the root font size follows the width, which shrinks as you zoom in.
- The `160em` query follows the browser's default font size: at 20px the growth starts at 3200px.
- `data-screen` or another attribute written in the HTML beats the provider prop on the next load, also after a reset.
- While a menu is open, a change of `--ui-accent-seed` made by swapping a class is not picked up.
- `useTheme().accent` is an `Accent`, which may be a `#rrggbb` colour, so a variable typed `AccentName` does not take it.
- A TV browser needs Chromium 123 or later, for `light-dark()`.
- `Swatch` is a union type. Extend it with `type ProductSwatch = Swatch & { … }`; an `interface` cannot extend it.

## The groups in tokens.kit.css

| Group | Holds | Add here when |
| --- | --- | --- |
| K1 | Colours and shadows of each theme | The value differs between light and dark; add it to both blocks |
| K2 | Accent sets | You add an accent ([how](../CONTRIBUTING.md#adding-an-accent-preset)) |
| K3 | Colours mixed from K1 and K2 | The value follows from other theme tokens |
| K4 | Sizes, motion, constants of components | The value is the same in every theme |

## Type sizes

Text of one rank has one size. Pick the size by what the text does, not by how much room there is.

| Size | Weight | Used for |
| --- | --- | --- |
| 12px | regular, medium on tags, semibold on group labels | Times, hints, chart axes, table heads, tags, labels of sidebar and menu groups |
| 13px | regular, muted | Only the second line right under a title of 14 or 16px; code |
| 14px | regular; medium on buttons, labels, tabs and the chosen item | Body text, tables, menus, sidebar, controls |
| 16px | semibold; medium on large controls and accordion questions | Titles of cards, form sections, dialogs and the top bar; accordion questions; large controls |
| 24px, 28px | bold, semibold | Page title; figures |

- Text under 12px is kept for initials in avatars and counts in round boxes.
- Website blocks use larger steps for headings and lead text.
- On touch screens, items of the sidebar, menus and option lists are 16px, like the text in inputs.

## Units

- `rem` follows the root font size. Type, controls, tags, rows, day cells, icons beside text and the max width of text panels use `rem`, so the kit follows the default font size of the browser. A host page that sets `html { font-size: 62.5% }` changes that base (1rem becomes 10px instead of 16px) and shrinks the kit.
- `em` is relative to the surrounding font size; `@media` width breakpoints use it because there it follows the browser default font size, and letter spacing uses it too. Breakpoints: 560px = 35em, 640px = 40em, 720px = 45em, 899px = 56.1875em, 1200px = 75em. Width queries inside `@container` use `rem`.
- `px` stays for borders, hairlines (the grid and crosshair of a chart too), shadows, blur, radii and the glass material, so fine lines stay crisp. The focus outline and the marks of a chart follow `--ui-unit`.
- Spacing and other fixed lengths are written in `--ui-unit`. It is 1px, so large text does not eat a phone screen, and grows with the root font size from `160em` up and in TV mode. See [Spacing](#spacing).
- On touch screens (`hover: none` and `pointer: coarse`), controls are 32/40/48px tall (2/2.5/3rem), menu items, options, date cells and calendar arrows at least 40px, checkbox, radio and switch rows at least 2.5rem, and text inputs keep at least 16px so phones do not zoom in.
- A box with a `rem` height takes a `rem` minimum width too (counters, keys, page numbers, month days), so it never turns narrower than it is tall. Menus and text columns have their width in `--ui-unit`.
- `size` of `ProgressRing` and `DonutChart` is the diameter at a 16px root; the ring grows with the root font size.
- In a chart, the value names may take up to half the width at a large root font size and are set smaller when that is not enough; a last category label that would run past the edge ends at it.
- On touch, the date range presets are at least 2.5rem tall, and up to 48em they sit above the months, so the days keep 40px beside them.
- A box with a fixed width of 12rem or more also has a `max-width`, so it shrinks on a phone with large text instead of pushing the page sideways.
- A shape that is round because its radius is half its height uses `--radius-pill` or `--radius-round`: its height is in `rem`, so a fixed radius would stop being round at a larger font size.
- `--header-height` is 52 units. It grows when the controls in the bar no longer fit, and by the safe area in TV mode.
- Text that does not fit is not cut: a button wraps its label between words, never inside one, so a single long word can make the button wider than its place. `Segmented` and an attached `ButtonGroup` scroll sideways, and `Segmented` and `Tabs` bring the chosen item back into view when their width changes.
- The command palette is at most 460 units tall and always ends 16 units above the bottom of the window, so it gets shorter on short windows.
- An open menu or popover stays on the side it opened on for as long as it fits there.
- A drawing laid out in `px` reads the root font size with `useRootSize()` and the value of `--ui-unit` in px with `useUnit()`.

### Spacing

Write `calc(n * var(--ui-unit))` for `padding`, `margin` and `gap`, never a bare `px` length.

```css
/* Good: 12px, and larger on a 4K screen or a TV. */
.ui-note { padding: calc(12 * var(--ui-unit)); }

/* Bad: stays 12px while the text around it grows. */
.ui-note { padding: 12px; }
```

`kit/src/styles/units.test.ts` fails on a bare length over 1.5px in those properties, except in `glass.css`. A floor such as `max(16px, …)` is allowed.

## Colour roles

| Token | Use |
| --- | --- |
| `--ui-page`, `--ui-surface`, `--ui-box`, `--ui-raised` | Page, card, grouped box, floating layer |
| `--ui-text`, `--ui-text-muted`, `--ui-text-soft` | Text, from strong to quiet |
| `--ui-line`, `--ui-line-strong` | Hairlines |
| `--ui-accent`, `--ui-danger`, `--ui-positive`, `--ui-warning` | Icons, edges and bars only |
| The same with `-text` | Small text in that colour |
| The same with `-solid` | A fill that carries text; pair it with `--ui-on-*` |
| The same with `-soft` | A quiet tint behind text |
| `--ui-chart-1` to `--ui-chart-6` | Bars, donut parts, area washes and sparklines |
| `--ui-chart-line-1` to `--ui-chart-line-6` | LineChart strokes, their dots and legend and tooltip markers, at 3:1 on the surface |

The `-text` and `-solid` colours keep a contrast of at least 4.5. The plain ones do not promise that, so never set text in them.

In a `LineChart`, set `dashed: true` on a `ChartSeries` to draw it as a broken line for the series you compare against, such as the period before; its legend and tooltip markers show the same dash, and the line colours come from `--ui-chart-line-1` to `--ui-chart-line-6`.

## Your own brand

1. **Accent.** Pass your colour as `defaultAccent="#7a1f5c"`. For a named one, change a set in K2 or [add a preset](../CONTRIBUTING.md#adding-an-accent-preset).
2. **Fonts.** `--font-family-sans` and `--font-family-rounded` in `tokens.css`.
3. **Neutrals.** The light and dark blocks of K1.
4. **Backdrops.** `--page-backdrop-1` to `--page-backdrop-6` in `tokens.css`, used by `<Backdrop tint={1}>`. White text in small sizes belongs on tints 2, 5 and `night`.

Then run `node tools/check-tokens.mjs`. It reports tokens that are read but not declared, declared but not read, and raw values outside the two token files.
