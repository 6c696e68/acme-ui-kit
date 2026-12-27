# Rules for coding agents

Two things live here: the React kit in `kit/`, and the static landing page in the root folder. Both read `tokens.css`.

## Before you finish

```sh
cd kit && npm install && npm run check
```

It must pass: tokens, API docs, types, tests, build. Never start `npm run dev` in the foreground; it does not end.

## Rules

- Building a screen with the kit: follow `.claude/skills/acme-ui-kit/SKILL.md`.
- Raw colours, sizes, radii, shadows, durations and layers belong in `tokens.css` or `kit/src/styles/tokens.kit.css` only.
- `tokens.css` is shared: add steps to its scales, do not change the ones there.
- Generated files, never edited by hand: `relay/index.html` (`tools/make-pages.mjs`), `assets/art/*.svg` (`tools/make-art.mjs`), `docs/api/*.md` and `.claude/skills/acme-ui-kit/references/exports.md` (`tools/make-docs.mjs`).
- After a change to exports, props or their comments, run `npm run docs` in `kit/`.
- No new run-time dependencies in the kit.
- The glass look has rules that are easy to break: read `docs/glass.md` before touching `kit/src/styles/glass.css`.
- A change of behaviour also changes the page in `docs/` that describes it. A design decision goes into `DESIGN.md`, which is written in Vietnamese.

## Where things are

| Path | Contents |
| --- | --- |
| `kit/src/components` | Components with their CSS and tests; `site/` holds the website blocks |
| `kit/src/templates` | Whole pages; data in through props, actions out through callbacks |
| `kit/src/lib` | Hooks and helpers |
| `kit/src/styles` | Tokens of the kit, base styles, the glass material |
| `kit/src/docs`, `kit/src/demo` | Documentation site and its sample data; not exported |
| `docs` | Guides and the API reference |
