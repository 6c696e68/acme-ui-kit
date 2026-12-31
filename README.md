# Acme UI Kit

[Tiếng Việt](README.vi.md)

A React UI kit with a smooth glass look, and the static landing page its design system comes from.
It covers forms, tables, charts, overlays, navigation, website blocks, and whole pages for a website, an admin area and a web app.
At run time the kit needs only `react` and `react-dom`.

![Overview page of the kit](docs/images/overview.png)

| Forms | Dashboard, dark |
| --- | --- |
| ![Complete forms](docs/images/forms.png) | ![Dashboard in the dark theme](docs/images/dashboard-dark.png) |

## What is inside

| Part | Contents |
| --- | --- |
| Controls | Buttons, text fields, money and masked fields, one-time code, select, combobox, tags, checkbox, radio, switch, toggle, toggle group, toolbar, split button, inline editing, choice cards, sliders, date and range pickers, file upload |
| Data | Table with sorting, selection and pages, charts, cards, lists, board, month, timeline, tree, chat, comments |
| Overlays | Dialog, confirm, drawer, sheet, menu, popover, tooltip, hover card, tour, command palette, toast, plus the split pane and the scroll area |
| Media and reading | Image frames with ratio and fallback, carousel, gallery with lightbox, marquee, prose, quote, highlight, read more, table of contents |
| Website blocks | Header with a large menu, hero, features, bento grid, comparison table, team grid, contact, device frames, proof, prices, product cards, countdown, questions, newsletter, footer |
| Page templates | Landing, pricing, blog, sign in and register, dashboard, orders, reports, people, inbox, calendar, board, files, settings, error pages, shop floor work (stock, picking, returns, prices, invoices), a tea shop with basket and booking, product, developer and company pages |
| Foundations | Design tokens, light and dark themes, ten accents or your own colour, three sizes, a TV mode, icons, hooks for forms, focus and position |

## Live demo

- [Components and page templates](https://6c696e68.github.io/acme-ui-kit/)
- [Landing page](https://6c696e68.github.io/acme-ui-kit/landing/)

GitHub Actions publishes both from `main` after the checks pass.

## Quick start

You need Node.js 22.22.2 or later in the 22 line, 24.15 or later in the 24 line, or 26 and up.

```sh
git clone https://github.com/6c696e68/acme-ui-kit.git
cd acme-ui-kit/kit
npm install
npm run dev
```

Open http://127.0.0.1:5173. Every component has a live example there; Cmd+K or Ctrl+K searches them.

The kit is not on npm. To use it in your own app, copy two things and keep them side by side; see [Getting started](docs/getting-started.md).

## Documentation

| Read | For |
| --- | --- |
| [Getting started](docs/getting-started.md) | Bringing the kit into an app, the first form |
| [Theming](docs/theming.md) | Themes, accents, size, TVs, tokens, your own brand |
| [Forms](docs/forms.md) | `Field`, `useForm`, errors from a server, money and dates |
| [Page templates](docs/templates.md) | Whole pages and how data gets in and out |
| [The glass material](docs/glass.md) | How the look is built, and what keeps it smooth |
| [API reference](docs/api/components.md) | Props of every [component](docs/api/components.md), [block](docs/api/site.md), [template](docs/api/templates.md) and [helper](docs/api/lib.md) |
| [Contributing](CONTRIBUTING.md) | Checks, conventions, adding a component |
| [DESIGN.md](DESIGN.md) | Design record of the landing page and the kit, in Vietnamese |

## For coding agents

- [AGENTS.md](AGENTS.md) holds the rules of this repository. `CLAUDE.md` points to it.
- [`.claude/skills/acme-ui-kit`](.claude/skills/acme-ui-kit/SKILL.md) is a skill that teaches an agent to build screens with the kit. Claude Code finds it when it runs in this repository. For another project, copy that folder into its `.claude/skills/`.

## Repository

| Path | Contents |
| --- | --- |
| `kit/` | The React kit: components, templates, documentation site, tests |
| `tokens.css` | The scales and page tokens, shared by the kit and the landing page |
| `index.html`, `relay/`, `*.css`, `*.js`, `assets/` | The landing page: static, no build, two demo products |
| `tools/` | Token check, page and art generators, API docs generator |
| `docs/` | Guides and the API reference |

To see the landing page, serve the root folder with any static server, for example `python3 -m http.server 8765 --bind 127.0.0.1`, and open http://127.0.0.1:8765.

## Checks

`npm run check` in `kit/` runs the token check, the docs check, TypeScript, the tests and the build. GitHub Actions runs the same on pushes to `main` and on pull requests.

## Origin

The layout and visual style of the landing page follow [macos.telegram.org](https://macos.telegram.org/), measured on 27 December 2026, and the kit takes its glass from there.
Names, logos, texts, icons and pictures are not taken from that site: "Acme" and "Relay" are made-up brands, and the artwork is drawn by `tools/make-art.mjs`.
This project is not affiliated with or endorsed by Telegram.

## License

[MIT](LICENSE). Keep the copyright notice when you copy the kit into your own project.
