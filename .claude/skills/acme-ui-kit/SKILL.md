---
name: acme-ui-kit
description: Use when building or changing React screens, forms, tables, dashboards, dialogs or website pages with the Acme UI Kit (imports from kit/src, classes starting with ui-, tokens starting with --ui-), or when adding a component, theme or accent to that kit.
---

# Acme UI Kit

React 19 components with a glass look, in TypeScript and plain CSS. The kit is source code, not an npm package.

## Find the kit

- In its own repository: `kit/src`, imported from `kit/src/index.ts`.
- In another app: look for a folder that holds `tokens.css` next to `kit/src`. If there is none, copy both from https://github.com/6c696e68/acme-ui-kit and keep their relative places: `kit/src/styles/tokens.kit.css` imports `../../../tokens.css`.

## Build a screen

1. **Look for a finished part first**, in this order: page template, website block, component. [references/exports.md](references/exports.md) lists every export with one line each.
2. **Read the props, do not guess them.** They are in `docs/api/{components,site,templates,lib}.md` of the repository, or at the top of the source file the list names.
3. **Wrap the app once** in `ThemeProvider`, and in `ToastProvider` if anything calls `useToast`.
4. **Lay out** with `AppShell` or `AppFrame` for apps, `SiteFrame` and `Band` for websites, and `Stack`, `Grid`, `FormRow` inside.
5. **Cover every state**: loading, empty, error, long text. `DataTable` has `loading`, `error`, `onRetry` and `empty`; other areas use `Skeleton` and `EmptyState`.

## Rules of the props

| Rule | Example |
| --- | --- |
| `onChange` gets the value, not the event | `<Input value={name} onChange={setName} />` |
| Checkboxes and switches use `checked` | `<Switch label="Alerts" checked={on} onChange={setOn} />` |
| Money is an integer in cents | `formatCurrency(1999)` gives "$19.99" |
| Icons are names | `<Button icon="plus">Add</Button>` |
| An icon-only button needs a label | `<IconButton icon="close" label="Close" />` |
| `Field` sets ids and ARIA | `<Field label="Email" error={form.errors.email}><Input {...form.bind('email')} /></Field>` |
| `onSubmit` returns problems | `return { errors: { email: 'Taken.' }, message: '' }` |

## Choosing a look

- One `primary` button per view. `secondary` is the default, `ghost` is for toolbars and rows, `danger` is for what cannot be undone and goes into a `ConfirmDialog`.
- `variant="glass"` and `variant="light"` belong on a `Backdrop` only. Fields on a `Backdrop` turn to frosted glass by themselves.
- Small white text goes on tints 2, 5 and `night` of `Backdrop`, not on the others.
- Status is a `Badge` with a tone and a word, never a colour alone.

## Styling

- Use tokens: `var(--ui-surface)`, `var(--ui-text-muted)`, `var(--ui-line)`. No raw colours, radii or shadows.
- Text in a colour takes the `-text` token (`--ui-danger-text`); a fill under text takes `-solid` with `--ui-on-*`. The plain `--ui-danger` is for icons and edges.
- Do not restyle `.ui-*` classes from outside, and do not add borders, halos or bevels to glass controls: `docs/glass.md` says why.
- Spacing is `calc(n * var(--ui-unit))`, never a bare `px` length.
- Themes are `data-theme="light|dark"`, accents `data-accent="blue|violet|green|orange|pink|graphite|teal|indigo|red|amber"`, on `<html>` or on any element. An own colour is `data-accent="custom"` with `--ui-accent-seed: #rrggbb`.
- Size (`data-scale="small|large"`) and TV screens (`data-screen="tv"`) are set on `<html>` only; for one region use the `size` prop. Details: `docs/theming.md`.

## Change the kit itself

Follow `CONTRIBUTING.md`: tokens, CSS, TSX, a line in `index.ts`, a test, an example page. Then:

```sh
cd kit && npm run docs && npm run check
```

## Common mistakes

| Mistake | Instead |
| --- | --- |
| `onChange={(e) => set(e.target.value)}` on a control of the kit | `onChange={set}` |
| A hand-made modal, dropdown or tooltip | `Dialog`, `Menu`, `Select`, `Tooltip`: they handle focus, Escape and position |
| `price * 100` or a float in state | `MoneyInput`, which gives integer cents |
| An error text under a field by hand | `error` on `Field` |
| A price line drawn by hand, with an old price | `Price`, which takes integer cents and strikes the old price only when it is higher |
| A hand-made toolbar of buttons | `Toolbar`: one Tab stop, arrows and Home/End move between its controls |
| Long text of an article styled by hand | `Prose`, with `ReadMore` for text that collapses to a few lines |
| A row of cards you swipe yourself | `Carousel`, which snaps and announces "2 of 6" |
| A phone or browser frame drawn in CSS | `DeviceFrame` |
| A large menu of links under a header item | `menu` on a `SiteLink` of `SiteHeader`, not a new component |
| Fetching inside a template copy | Fetch in the page above it and pass props |
