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
