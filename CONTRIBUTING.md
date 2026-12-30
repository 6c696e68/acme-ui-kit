# Contributing

## Checks

Run this in `kit/` before every commit:

```sh
npm run check
```

| Step | Command | Fails when |
| --- | --- | --- |
| Tokens | `npm run tokens` | A raw colour, size or shadow stands outside the token files, or a token is unused or undeclared |
| Docs | `npm run docs:check` | The API reference no longer matches the source; run `npm run docs` |
| Types | `npm run typecheck` | TypeScript finds an error |
| Tests | `npm run test` | A test fails |
| Build | `npm run build` | The documentation site does not build |

## Conventions

- Classes: `ui-<component>-<part>`. Variants are `data-*` attributes; states are ARIA or `data-*`.
- CSS reads tokens only. Variables private to a rule start with `--_`.
- Units: type, controls, tags, rows, day cells, icons beside text and max-widths of text panels use `rem`; widths in `@media` use `em` and in `@container` use `rem`. `px` stays for borders, hairlines (the grid and crosshair of a chart too), shadows, blur, radii and the glass material; no `px` `line-height`. The focus outline and the marks of a chart follow `--ui-unit`.
- Spacing: `padding: calc(12 * var(--ui-unit))`, not `padding: 12px`. `--ui-unit` is 1px and grows on very large screens and TVs; other fixed lengths that should grow with the text use it too.
- Touch: `--ui-control-*` rises to 32/40/48px and text inputs keep at least 16px on coarse pointers; `kit/src/styles/units.test.ts` guards these unit rules.
- Token names are written out: `--button-filter-hover`, not `--btn-fh`.
- No run-time dependency besides `react` and `react-dom`.
- Money is an integer in the smallest unit.
- A small close, remove or arrow button is an `IconButton` with `size="sm"`, never a button of its own.
- A comment in the code says why, not what. The `/** … */` line above an exported component is its description in the API reference.
- The brand in examples is "Acme". Texts in the interface are English.

## Adding a component

1. **Tokens.** New values go into `kit/src/styles/tokens.kit.css`, in the group its header names. A colour that differs per theme goes into both blocks.
2. **CSS.** One file next to the component, or the file of its family.
3. **TSX.** One file in `kit/src/components` with a `/** … */` line, then one line in `kit/src/index.ts`.
4. **Test.** Behaviour and keyboard, next to the component.
5. **Example.** In `kit/src/docs/pages`; a new page also goes into `kit/src/docs/routes.tsx`.
6. **Reference.** `npm run docs`.

## Adding an accent preset

1. A seed line in K2 of `kit/src/styles/tokens.kit.css`: `[data-accent=name] { --ui-accent-seed: #rrggbb; }`.
2. `[data-accent=name]` in the selector list of the shared block below it, which makes the four roles from the seed.
3. The name in `ACCENTS` in `kit/src/lib/settings.ts`.
4. The name in the list in the script of `kit/index.html`.
5. The name in the lists of `docs/theming.md`, `.claude/skills/acme-ui-kit/SKILL.md` and `README.vi.md`.

Then `npm run docs`.

## Adding a setting of the page

1. A row in `kit/src/lib/appearance.ts`: storage key, fallback, how it is checked, read from the markup and written to `<html>`. Add it to `APPEARANCE`.
2. Its public names and values in `kit/src/lib/settings.ts`.
3. A `useSetting` call in `kit/src/components/Theme.tsx`, with the value and setter in the context, the provider prop, and its reset in `resetAppearance`.
4. The same check in the script of `kit/index.html`, so the first paint is right.
5. A row in `kit/src/components/AppearancePanel.tsx`.
6. A row in the table of `docs/theming.md`, and the lines on page settings in `docs/getting-started.md`, `README.vi.md` and `.claude/skills/acme-ui-kit/SKILL.md`.
7. Its attribute is removed after each test in `kit/vitest.setup.ts`.

Then `npm run docs`.

## The landing page

It has no build. After a change to `index.html` run `node tools/make-pages.mjs`, which writes `relay/index.html`. `tools/make-art.mjs` draws the pictures in `assets/art`. The reasons behind the design are in [DESIGN.md](DESIGN.md).
