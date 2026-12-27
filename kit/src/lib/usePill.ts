import { useCallback, useLayoutEffect, useState, type RefObject } from 'react';

export type PillRect = { left: number; top: number; width: number; height: number };

const same = (a: PillRect | null, b: PillRect | null): boolean =>
  a === b || (a !== null && b !== null && a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height);

/**
 * Where a sliding selection pill belongs: the box of the first element in `root` that matches `selector`,
 * measured from `root` (which must be positioned). It follows size changes and attribute changes inside the
 * root. `ready` turns true one frame after the first measure, so the pill appears in place and only slides
 * from its second position on.
 */
export function usePill(root: RefObject<HTMLElement | null>, selector: string): { rect: PillRect | null; ready: boolean } {
  const [rect, setRect] = useState<PillRect | null>(null);
  const [ready, setReady] = useState(false);

  const measure = useCallback(() => {
    const host = root.current;
    const current = host?.querySelector<HTMLElement>(selector) ?? null;
    let next: PillRect | null = null;
    if (host && current) {
      let left = 0;
      let top = 0;
      for (let node: HTMLElement | null = current; node && node !== host; node = node.offsetParent as HTMLElement | null) {
        left += node.offsetLeft;
        top += node.offsetTop;
      }
      next = { left, top, width: current.offsetWidth, height: current.offsetHeight };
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
