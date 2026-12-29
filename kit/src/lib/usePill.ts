import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from 'react';

export type PillRect = { left: number; top: number; width: number; height: number };

const same = (a: PillRect | null, b: PillRect | null): boolean =>
  a === b || (a !== null && b !== null && a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height);

/** How much of a neighbour stays in view beside the chosen item when the host scrolls to it. */
const NEIGHBOUR = 24;

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const leftIn = (host: HTMLElement, current: HTMLElement): number => {
  let left = 0;
  for (let node: HTMLElement | null = current; node && node !== host; node = node.offsetParent as HTMLElement | null) left += node.offsetLeft;
  return left;
};

/** Scrolls only `host`, sideways, so `current` is whole with a little of its neighbour in view. */
export function reveal(host: HTMLElement | null | undefined, current: HTMLElement | null | undefined, instant = false): void {
  if (!host || !current || host.scrollWidth <= host.clientWidth) return;
  const left = leftIn(host, current);
  const view = host.clientWidth;
  const at = host.scrollLeft;
  let next = at;
  if (left - NEIGHBOUR < at) next = left - NEIGHBOUR;
  else if (left + current.offsetWidth + NEIGHBOUR > at + view) next = left + current.offsetWidth + NEIGHBOUR - view;
  else return;
  const max = Math.max(0, host.scrollWidth - view);
  const rtl = typeof getComputedStyle === 'function' && getComputedStyle(host).direction === 'rtl';
  next = rtl ? Math.min(0, Math.max(-max, next)) : Math.min(max, Math.max(0, next));
  if (next === at) return;
  const behavior: ScrollBehavior = instant || prefersReducedMotion() ? 'auto' : 'smooth';
  if (typeof host.scrollTo === 'function') host.scrollTo({ left: next, behavior });
  else host.scrollLeft = next;
}

/**
 * Where a sliding selection pill belongs: the box of the first element in `root` that matches `selector`,
 * measured from `root` (which must be positioned). It follows size changes and attribute changes inside the
 * root. `ready` turns true one frame after the first measure, so the pill appears in place and only slides
 * from its second position on. When the chosen element changes, a host that scrolls sideways scrolls just
 * enough to show the item whole; never the page. It does so again when the host's own width changes, and leaves
 * a scroll by hand alone otherwise.
 */
export function usePill(root: RefObject<HTMLElement | null>, selector: string): { rect: PillRect | null; ready: boolean } {
  const [rect, setRect] = useState<PillRect | null>(null);
  const [ready, setReady] = useState(false);
  const chosen = useRef<HTMLElement | null>(null);
  const first = useRef(true);
  const hostWidth = useRef(0);

  const measure = useCallback(() => {
    const host = root.current;
    const current = host?.querySelector<HTMLElement>(selector) ?? null;
    let next: PillRect | null = null;
    if (host && current) {
      const left = leftIn(host, current);
      let top = 0;
      for (let node: HTMLElement | null = current; node && node !== host; node = node.offsetParent as HTMLElement | null) top += node.offsetTop;
      next = { left, top, width: current.offsetWidth, height: current.offsetHeight };
      const resized = host.clientWidth !== hostWidth.current;
      hostWidth.current = host.clientWidth;
      if (current !== chosen.current) {
        chosen.current = current;
        reveal(host, current, first.current);
        first.current = false;
      } else if (resized) reveal(host, current, true);
    }
    setRect((prev) => (same(prev, next) ? prev : next));
  }, [root, selector]);

  useLayoutEffect(() => {
    const host = root.current;
    if (!host) return undefined;
    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(host);
    for (const child of Array.from(host.children)) sizes.observe(child);
    const changes = new MutationObserver(measure);
    changes.observe(host, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['aria-current', 'aria-checked', 'aria-selected', 'data-state'] });
    const frame = requestAnimationFrame(() => setReady(true));
    return () => {
      sizes.disconnect();
      changes.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [root, measure]);

  return { rect, ready };
}
