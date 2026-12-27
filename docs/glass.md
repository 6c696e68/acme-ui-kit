# The glass material

Fields, selects, choice cards, tabs, drop areas and the quiet buttons share one material in `kit/src/styles/glass.css`. It has four layers:

1. **Sheen.** A vertical gradient over a translucent tint.
2. **Edge.** One thin ring with one gradient, brighter at the top.
3. **Light and shade.** Blurred inset shadows that touch the very edge.
4. **Shadow.** Soft and close, under the element.

Filled buttons are the same glass in their own colour. The recipe is in section K5 of `tokens.kit.css` and starts from the fill, `--_tone`: the edge is lighter than a dark fill and darker than a light one, the light under the top edge and the shade at the foot are steps of the fill, and the shadow is its darkest step. A new accent needs no shadow or edge of its own.

Outer shadows stay within about 6px of the control; a wider one looks like fog around it.

On a `Backdrop` or a glass `Surface` the fields switch to frosted glass by themselves. Buttons have `variant="glass"` for that place.

## What keeps it smooth

These come from faults that were visible when zooming in on a phone:

- **Draw the ring with `border` and a `padding-box` mask, never with `padding`.** Browsers round padding to whole device pixels side by side. A .75px ring came out twice as thick at the top as at the bottom on a 2x screen. Border widths are rounded the same on all sides.
- **No real border on a glass element.** An inset shadow stops at the border, so light inside a 1px border shows a second contour.
- **One gradient for the whole ring.** Two colours that meet at a rounded corner show a cut.
- **Focus lights the same edge** in the accent. Nothing grows and no halo is added.

Screens with one device pixel per CSS pixel get a 2px focus ring, because 1.5px would be rounded down to a hairline. In forced colours a plain border takes over.

## Using it for a new control

Add the class of the control to the selector lists in `glass.css`, and to the focus list if it takes focus. The element needs `position: relative` and a `border-radius`. Private variables change the ring for one state:

```css
.ui-thing[data-invalid] {
  --_edge: var(--ui-glass-edge-danger);
  --_edge-focus: var(--ui-glass-edge-danger);
  background-color: var(--ui-glass-tint-danger);
}
```
