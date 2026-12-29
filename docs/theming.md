# Theming

Every colour, size, radius, shadow, duration and layer is a CSS custom property. Raw values live in two files only:

| File | Holds |
| --- | --- |
| `tokens.css` | The scales (type, radius, motion, layers), the page colours, the tokens of the landing page |
| `kit/src/styles/tokens.kit.css` | The tokens of the kit, `--ui-*` |

## Theme and accent

```tsx
import { Segmented, Switch, useTheme } from './acme/kit/src';

export function Appearance() {
  const { theme, toggleTheme, accent, setAccent } = useTheme();
  return (
    <>
      <Switch label="Dark theme" checked={theme === 'dark'} onChange={toggleTheme} />
      <Segmented
        aria-label="Accent"
        options={[
          { value: 'blue', label: 'Blue' },
          { value: 'violet', label: 'Violet' },
          { value: 'graphite', label: 'Graphite' },
        ]}
        value={accent}
        onChange={setAccent}
      />
    </>
  );
}
```

- Themes: `light`, `dark`.
- Accents: `blue`, `violet`, `green`, `orange`, `pink`, `graphite`.

`useTheme` works inside `ThemeProvider`. Without React, set the attributes yourself: `<html data-theme="dark" data-accent="violet">`.

Both attributes also work on a single element, so one part of a page can have a theme of its own:

```tsx
import { Card } from './acme/kit/src';

export const Preview = () => (
  <div data-theme="dark" data-accent="green">
    <Card title="Always dark">This part ignores the theme of the page.</Card>
  </div>
);
```

## The groups in tokens.kit.css

| Group | Holds | Add here when |
| --- | --- | --- |
| K1 | Colours and shadows of each theme | The value differs between light and dark; add it to both blocks |
| K2 | Accent sets | You add an accent |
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
- `px` stays for borders, outlines, hairlines, shadows, blur, radii, transforms, padding, gaps, the glass material and chart plot geometry, so large text does not eat a phone screen and fine lines stay crisp.
- On touch screens (`hover: none` and `pointer: coarse`), controls are 32/40/48px tall (2/2.5/3rem), menu items, options, date cells and calendar arrows at least 40px, checkbox, radio and switch rows at least 2.5rem, and text inputs keep at least 16px so phones do not zoom in.
- A box with a `rem` height takes a `rem` minimum width too (counters, keys, page numbers, month days), so it never turns narrower than it is tall. Menus and text columns keep `px`.
- `size` of `ProgressRing` and `DonutChart` is the diameter at a 16px root; the ring grows with the root font size.
- In a chart, the value names may take up to half the width at a large root font size and are set smaller when that is not enough; a last category label that would run past the edge ends at it.
- On touch, the date range presets are at least 2.5rem tall, and up to 48em they sit above the months, so the days keep 40px beside them.
- A box with a fixed width of 12rem or more also has a `max-width`, so it shrinks on a phone with large text instead of pushing the page sideways.
- A shape that is round because its radius is half its height uses `--radius-pill` or `--radius-round`: its height is in `rem`, so a fixed radius would stop being round at a larger font size.
- `--header-height` is 52px and grows only when the controls in the bar no longer fit.
- Text that does not fit is not cut: a button wraps its label between words, never inside one, so a single long word can make the button wider than its place. `Segmented` and an attached `ButtonGroup` scroll sideways, and `Segmented` and `Tabs` bring the chosen item back into view when their width changes.
- The command palette is at most 460px tall and always ends 16px above the bottom of the window, so it gets shorter on windows under about 553px tall.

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

1. **Accent.** Change one of the sets in K2, or add a set. A new set also needs its name in `ACCENTS` in `kit/src/components/Theme.tsx`.
2. **Fonts.** `--font-family-sans` and `--font-family-rounded` in `tokens.css`.
3. **Neutrals.** The light and dark blocks of K1.
4. **Backdrops.** `--page-backdrop-1` to `--page-backdrop-6` in `tokens.css`, used by `<Backdrop tint={1}>`. White text in small sizes belongs on tints 2, 5 and `night`.

Then run `node tools/check-tokens.mjs`. It reports tokens that are read but not declared, declared but not read, and raw values outside the two token files.
