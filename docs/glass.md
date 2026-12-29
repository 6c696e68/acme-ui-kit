# The glass material

Fields, selects, choice cards, tabs, drop areas and the quiet buttons share one material in `kit/src/styles/glass.css`. It has four layers:

1. **Sheen.** A vertical gradient over a translucent tint.
2. **Edge.** One thin ring with one gradient, brighter at the top.
3. **Light and shade.** Blurred inset shadows that touch the very edge.
4. **Shadow.** Soft and close, under the element.

Everything with a fill of its own is the same glass in that colour: filled buttons, a ticked box, a switch, swatches, the chosen day, page or step, and the sliding pill of a segmented control, tabs or the sidebar. The recipe is in section K5 of `tokens.kit.css` and starts from the fill, `--_tone`: the edge is lighter than a dark fill and darker than a light one, the light under the top edge and the shade at the foot are steps of the fill, and the shadow is its darkest step. A new accent needs no shadow or edge of its own.

Cards keep a flat fill so text reads well, and only their edge is glass: the ring `--ui-glass-edge`, drawn through `::after`, so a cover inside the card stays under it. A plain `Surface`, a plan, an article card, a quote, code, an accordion card and a kanban card are all this way, and the featured plan is lit like a chosen card. Icon tiles are glass in their fill: dark and accent ones like a filled button, while soft and status tiles, timeline marks and icon wells take the wash edge of a tag.

Three cases differ a little: an empty box or ring is clear glass with a stronger edge that runs out inward (`--ui-glass-edge-box`, `--ui-glass-shadow-box`), so it can be found without its label and still has no hard line; bars too thin for an edge (slider, progress, password strength) take `--ui-tone-rod`, a gradient from the same steps; tags and the soft button draw the edge in the colour of their text. An alert is tinted glass with its edge in the colour of its icon; neutral is clear glass, and it has no outer shadow because it does not float. A banner is coloured glass too, without a ring because it runs from edge to edge; its light and shade are strips that fade out at the ends, and the announcement bar uses the same recipe. Labels that are not controls (badges, chat bubbles) stay flat.

Menus, option lists, popovers, date panels and toasts float on the same glass, nearly closed: `--ui-glass-float` lets 6% of the page through a blur, so small text keeps its contrast. Their edge and light are in `--ui-shadow-pop`, not in a ring: a menu scrolls, and a ring would scroll away with it. The row you are on works like a field in focus: a deeper body with a shade at its foot, no line. Dialogs, drawers, sheets and the command palette are that glass closed, because they stand on a scrim (`--ui-shadow-modal`); the mobile site menu is closed glass too, because the header above it already blurs the page. A tooltip is coloured glass in `--ui-strong`, like the strong button. The cookie bar and the chart tip float like menus.

States read the same everywhere: a row or a small control under the pointer takes `--ui-hover` with the wash shade `--ui-glass-shade-wash`; a selected row takes `--ui-accent-soft` with `--ui-glass-shade-soft`; the current item of the sidebar, a pill tab, a page and a site link is glass in `--ui-strong`. Every rail — progress, slider, stepper, ring, ranking bars — sits on `--ui-track`. A small close, remove or arrow button is an `IconButton` with `size="sm"`, never a button drawn by hand, and the buttons inside a field or a tag stay small and round.

Outer shadows stay within about 6px of a control; a wider one looks like fog around it.

On a `Backdrop` or a glass `Surface` the fields — input, textarea, OTP cell, segmented, composer, choice card, drop zone, upload item and box tabs — switch to frosted glass by themselves. Buttons have `variant="glass"` for that place.

## What keeps it smooth

These come from faults that were visible when zooming in on a phone:

- **Draw the ring with `border` and a `padding-box` mask, never with `padding`.** Browsers round padding to whole device pixels side by side. A .75px ring came out twice as thick at the top as at the bottom on a 2x screen. Border widths are rounded the same on all sides.
- **No real border on a glass element.** An inset shadow stops at the border, so light inside a 1px border shows a second contour.
- **One gradient for the whole ring.** Two colours that meet at a rounded corner show a cut.
- **Focus fills the glass one step deeper.** The field keeps its edge and its shadow; only the body changes, to `--ui-glass-tint-focus`. No line, no ring and no accent: every line we tried around a pale field looked hard. The caret says the rest; a select has none, so from the keyboard it also gets the outline of a button. The one exception is a field on a picture or a glass surface: a fill gets lost there, so it keeps a line in the text colour of the page.
- **On a filled part the focus ring takes the text colour of the fill.** The current sidebar item, a pill tab, a chosen segment and a chosen day are ringed 4px inside in `--ui-on-*`: an accent ring on an accent or strong fill cannot be seen.
- **A tap deepens the part itself inside its own rounded shape.** Pressed fields and filled parts go one step deeper, flat parts take `--ui-pressed` in their own radius, and the browser's tap square stays off; hover lives behind `hover: hover`.
- **A ring never sits on the element that scrolls.** Its glass stays on the still shell while the inner track or list moves.
- **Colour on a clear glass edge fades in.** A field with an error, a chosen card and a drop zone with a file over it use the `-lit` tokens: the line lets a third of the field through and its colour runs out over about 3px. A solid line of colour on a pale field is one hard step and looks like a wire.

In forced colours a plain border takes over, and a part that says something by being selected keeps it as a `Highlight` border. A disabled or loading button does not react to the pointer.

## Using it for a new control

For a part with its own fill: add its class to the list in K5 and to the ring list in `glass.css`, set `--_tone` and `--_edge: var(--ui-tone-edge)`, and use `--ui-tone-shade` and `--ui-tone-cast` as its shadow. Both private variables are inherited, so a part in a ring list always sets its own.

For clear glass: add the class of the control to the selector lists in `glass.css`, and to the focus list if it takes focus; a card goes into the card list and the `::after` list. The element needs `position: relative` and a `border-radius`. Private variables change the ring for one state:

```css
.ui-thing[data-invalid] {
  --_edge: var(--ui-glass-edge-danger);
  --_lit: var(--ui-danger);
  background-color: var(--ui-glass-tint-danger);
}
```
