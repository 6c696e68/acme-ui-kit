---
name: verify-acme-ui-kit
description: Use when a change to the Acme UI Kit must be proven in a real browser, such as a new or changed component, docs page, template or style; also for a UI review of this repository. Builds the docs site, drives it in Chrome and reports pass or fail.
---

# Verify the kit in a browser

Vitest runs in jsdom without CSS, so it cannot see overflow, covered controls, clipped focus rings, scrolling or colours. This does.

`verify.py` lies beside this file. Call it by its absolute path; the second argument is the checkout or worktree to test, which needs its own `kit/node_modules`.

```sh
python3 verify.py doctor   <checkout>                                  # can it build, serve and open? seconds
python3 verify.py sweep    <checkout> --only /forms/actions,/data/media
python3 verify.py features <checkout> --only carousel,tour
python3 verify.py routes   <checkout>                                  # every route, read from the sidebar
python3 verify.py selftest <checkout> --only carousel                  # breaks the page and expects the checks to fail
```

- **sweep**: for each route at 390 and 1280, light and dark: it renders, the theme applies, no sideways overflow, no console error, a full screenshot.
- **features**: drives a component by click and key at 390 and 1280.
- Only failures are printed; every line is in `results.txt` next to the screenshots, outside the repository. Exit 0 pass, 1 fail, 2 blocked.
- Name what changed with `--only`. After a fix run only what failed. A full sweep takes minutes: split the routes over two or three calls at once.
- It builds into a temporary folder and serves on a free port, so a running `npm run dev` neither blocks it nor is touched.

## Features

| name | route | covers | not covered |
| --- | --- | --- | --- |
| split-button | /forms/actions | opens, Escape | arrows inside the menu, loading |
| toggle | /forms/actions | click, Space | toggle group arrows |
| toolbar | /forms/actions | one Tab stop, arrows, Home, End | a control that turns disabled while focused |
| inline-edit | /forms/actions | Enter, Escape, focus back | error message, saving |
| carousel | /data/media | buttons, direction change in mid-scroll, arrows, ends | swipe, controlled `index` |
| lightbox | /data/media | open, arrows, landscape phone, focus back | swipe |
| marquee | /data/media | Pause | reduced motion, seam of the loop |
| highlight | /data/reading | accents | |
| read-more | /data/reading | open, close | resize |
| contents | /data/reading | mark follows the scroll both ways, link press | |
| hover-card | /overlays/guides | hover, leave, keyboard | touch tap |
| tour | /overlays/guides | Next, Back, Escape, focus | missing target |
| splitter | /overlays/guides | arrows, drag; stacked when narrow | |
| scroll-area | /overlays/guides | both fades | |

Older components have only the sweep.

## Add a feature

Write one function `(page, add)` in `verify.py`, an entry in `FEATURES` and a row above. Find elements by role and name; wait with `until`, not with fixed pauses. Then run `selftest --only <name>`: a check that still passes on dead controls proves nothing.

The `/data/media` page shows a broken picture on purpose; its 404 is in `EXPECTED`. Do not add other errors there to make a run pass.
