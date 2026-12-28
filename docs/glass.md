# The glass material

Fields, selects, choice cards, tabs, drop areas and the quiet buttons share one material in `kit/src/styles/glass.css`. It has four layers:

1. **Sheen.** A vertical gradient over a translucent tint.
2. **Edge.** One thin ring with one gradient, brighter at the top.
3. **Light and shade.** Blurred inset shadows that touch the very edge.
4. **Shadow.** Soft and close, under the element.

Everything with a fill of its own is the same glass in that colour: filled buttons, a ticked box, a switch, swatches, the chosen day, page or step, and the sliding pill of a segmented control, tabs or the sidebar. The recipe is in section K5 of `tokens.kit.css` and starts from the fill, `--_tone`: the edge is lighter than a dark fill and darker than a light one, the light under the top edge and the shade at the foot are steps of the fill, and the shadow is its darkest step. A new accent needs no shadow or edge of its own.

Three cases differ a little: an empty box or ring is clear glass with a stronger edge that runs out inward (`--ui-glass-edge-box`, `--ui-glass-shadow-box`), so it can be found without its label and still has no hard line; bars too thin for an edge (slider, progress, password strength) take `--ui-tone-rod`, a gradient from the same steps; tags and the soft button draw the edge in the colour of their text. An alert is tinted glass with its edge in the colour of its icon; neutral is clear glass, and it has no outer shadow because it does not float. A banner is coloured glass too, without a ring because it runs from edge to edge; its light and shade are strips that fade out at the ends. Labels that are not controls (badges, chat bubbles) stay flat.

Menus, option lists, popovers, date panels and toasts float on the same glass, nearly closed: `--ui-glass-float` lets 6% of the page through a blur, so small text keeps its contrast. Their edge and light are in `--ui-shadow-pop`, not in a ring: a menu scrolls, and a ring would scroll away with it. The row you are on works like a field in focus: a deeper body with a shade at its foot, no line. Dialogs, drawers, sheets and the command palette are that glass closed, because they stand on a scrim (`--ui-shadow-modal`). A tooltip is coloured glass in `--ui-strong`, like the strong button.

Outer shadows stay within about 6px of a control; a wider one looks like fog around it.

On a `Backdrop` or a glass `Surface` the fields switch to frosted glass by themselves. Buttons have `variant="glass"` for that place.

## What keeps it smooth

These come from faults that were visible when zooming in on a phone:

- **Draw the ring with `border` and a `padding-box` mask, never with `padding`.** Browsers round padding to whole device pixels side by side. A .75px ring came out twice as thick at the top as at the bottom on a 2x screen. Border widths are rounded the same on all sides.
- **No real border on a glass element.** An inset shadow stops at the border, so light inside a 1px border shows a second contour.
- **One gradient for the whole ring.** Two colours that meet at a rounded corner show a cut.
- **Focus fills the glass one step deeper.** The field keeps its edge and its shadow; only the body changes, to `--ui-glass-tint-focus`. No line, no ring and no accent: every line we tried around a pale field looked hard. The caret says the rest; a select has none, so from the keyboard it also gets the outline of a button. The one exception is a field on a picture or a glass surface: a fill gets lost there, so it keeps a line in the text colour of the page.
- **Colour on a clear glass edge fades in.** A field with an error, a chosen card and a drop zone with a file over it use the `-lit` tokens: the line lets a third of the field through and its colour runs out over about 3px. A solid line of colour on a pale field is one hard step and looks like a wire.

In forced colours a plain border takes over.

## Using it for a new control

For a part with its own fill: add its class to the list in K5 and to the ring list in `glass.css`, set `--_tone` and `--_edge: var(--ui-tone-edge)`, and use `--ui-tone-shade` and `--ui-tone-cast` as its shadow.

For clear glass: add the class of the control to the selector lists in `glass.css`, and to the focus list if it takes focus. The element needs `position: relative` and a `border-radius`. Private variables change the ring for one state:

```css
.ui-thing[data-invalid] {
  --_edge: var(--ui-glass-edge-danger);
  --_lit: var(--ui-danger);
  background-color: var(--ui-glass-tint-danger);
}
```
