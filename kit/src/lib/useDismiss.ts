import { useEffect, useRef, type RefObject } from 'react';

type Layer = { refs: Array<RefObject<HTMLElement | null>>; dismiss: () => void; escape: boolean; outside: boolean };

// Open layers, oldest first. A press inside a newer layer is not "outside" for the layers under it,
// and Escape closes only the newest one.
const layers: Layer[] = [];
let listening = false;

const inside = (layer: Layer, target: Node) => layer.refs.some((ref) => ref.current?.contains(target));

function onPointerDown(event: PointerEvent) {
  const target = event.target as Node | null;
  if (!target) return;
  const hit = layers.findLastIndex((layer) => inside(layer, target));
  // Everything above the layer that was pressed goes away, newest first.
  for (let i = layers.length - 1; i > hit; i--) if (layers[i]?.outside) layers[i]?.dismiss();
}

function onKeyDown(event: KeyboardEvent) {
  if (event.key !== 'Escape' || event.defaultPrevented) return;
  const top = layers.findLast((layer) => layer.escape);
  if (!top) return;
  event.preventDefault();
  top.dismiss();
}

function listen() {
  if (listening) return;
  listening = true;
  document.addEventListener('pointerdown', onPointerDown, true);
  document.addEventListener('keydown', onKeyDown);
}

/** Closes an open layer on Escape and on a press outside `refs` (its panel and its trigger). */
export function useDismiss(
  open: boolean,
  onDismiss: () => void,
  refs: Array<RefObject<HTMLElement | null>>,
  options: { escape?: boolean; outside?: boolean } = {},
): void {
  const { escape = true, outside = true } = options;
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;
  const held = useRef(refs);
  held.current = refs;
  useEffect(() => {
    if (!open) return undefined;
    listen();
    const layer: Layer = { refs: held.current, dismiss: () => dismiss.current(), escape, outside };
    layers.push(layer);
    return () => {
      const at = layers.indexOf(layer);
      if (at >= 0) layers.splice(at, 1);
    };
  }, [open, escape, outside]);
}
