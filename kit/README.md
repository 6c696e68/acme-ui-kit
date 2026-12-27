# kit

The React part of the [Acme UI Kit](../README.md).

| Task | Command |
| --- | --- |
| Install | `npm install` |
| Documentation site with live reload | `npm run dev`, then http://127.0.0.1:5173 |
| Everything: tokens, docs, types, tests, build | `npm run check` |
| Write the API reference again | `npm run docs` |
| Static build | `npm run build`; `dist/` opens from any folder of a static server |

| Folder | Contents |
| --- | --- |
| `src/components` | Components and their CSS; `site/` holds the website blocks |
| `src/templates` | Whole pages: website, account, admin, app |
| `src/lib` | Hooks and helpers: forms, dates, formats, CSV |
| `src/styles` | Tokens of the kit, base styles, the glass material |
| `src/demo`, `src/docs` | Sample data and the documentation site; `index.ts` does not export them |

Guides: [getting started](../docs/getting-started.md), [theming](../docs/theming.md), [forms](../docs/forms.md), [templates](../docs/templates.md), [glass](../docs/glass.md). Adding a component: [CONTRIBUTING](../CONTRIBUTING.md).
