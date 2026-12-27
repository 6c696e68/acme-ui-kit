import { useLayoutEffect } from 'react';

let locks = 0;
let before = { overflow: '', padding: '' };

/** While active the page behind an overlay does not scroll. Overlays may nest: the last one to close gives the scroll back. */
export function useScrollLock(active: boolean): void {
  useLayoutEffect(() => {
    if (!active) return undefined;
    const root = document.documentElement;
    if (locks === 0) {
      before = { overflow: root.style.overflow, padding: root.style.paddingInlineEnd };
      // The width of the scroll bar, so the page does not jump when it goes away.
      const bar = window.innerWidth - root.clientWidth;
      root.style.overflow = 'hidden';
      if (bar > 0) root.style.paddingInlineEnd = `${bar}px`;
    }
    locks += 1;
    return () => {
      locks -= 1;
      if (locks > 0) return;
      root.style.overflow = before.overflow;
      root.style.paddingInlineEnd = before.padding;
    };
  }, [active]);
}
