import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { useRootSize, useScreenMode, useUnit } from './useRootSize';

export type Side = 'top' | 'bottom' | 'left' | 'right';
export type Placement = Side | `${Side}-start` | `${Side}-end`;

type Box = { left: number; top: number; width: number; height: number };
type Size = { width: number; height: number };

const OPPOSITE: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };

/**
 * Where a floating panel goes next to its anchor, in viewport coordinates. The panel flips to the other side
 * when it does not fit and the other side has more room, and it is pushed back inside the viewport margin.
 * A `kept` side on the axis of the placement wins for as long as the panel fits there, if need be at the plain
 * margin.
 * `safe` is a wider margin, at the left and right (`inline`) and at the top and bottom (`block`), that holds on
 * an axis only while the panel fits inside it.
 */
export function computePosition(
  anchor: Box,
  floating: Size,
  viewport: Size,
  placement: Placement,
  offset = 6,
  margin = 8,
  kept?: Side,
  safe: { inline: number; block: number } = { inline: 0, block: 0 },
): { left: number; top: number; placement: Placement } {
  const [wanted, align = 'center'] = placement.split('-') as [Side, 'start' | 'end' | 'center' | undefined];
  const vertical = wanted === 'top' || wanted === 'bottom';
  const need = (vertical ? floating.height : floating.width) + offset;
  const inset = (wider: number, size: number, full: number) => (wider > margin && size + 2 * wider <= full ? wider : margin);
  let marginX = inset(safe.inline, floating.width, viewport.width);
  let marginY = inset(safe.block, floating.height, viewport.height);
  const room = (side: Side): number =>
    ({
      top: anchor.top - marginY,
      bottom: viewport.height - (anchor.top + anchor.height) - marginY,
      left: anchor.left - marginX,
      right: viewport.width - (anchor.left + anchor.width) - marginX,
    })[side];
  // Next to its anchor the panel has no place inside the wider margin: give that up rather than move or cover it.
  const narrow = () => {
    if (vertical) marginY = margin;
    else marginX = margin;
  };
  const choose = (): Side => (room(wanted) < need && room(OPPOSITE[wanted]) > room(wanted) ? OPPOSITE[wanted] : wanted);
  const held = kept === wanted || kept === OPPOSITE[wanted] ? kept : undefined;
  // What the wider margin of this axis takes from the room of a side.
  const spared = (vertical ? marginY : marginX) - margin;
  let side: Side;
  if (held && room(held) + spared >= need) {
    if (room(held) < need) narrow();
    side = held;
  } else {
    side = choose();
    if (room(side) < need) {
      narrow();
      side = choose();
    }
  }

  let left: number;
  let top: number;
  if (vertical) {
    top = side === 'top' ? anchor.top - floating.height - offset : anchor.top + anchor.height + offset;
    left = align === 'start' ? anchor.left : align === 'end' ? anchor.left + anchor.width - floating.width : anchor.left + (anchor.width - floating.width) / 2;
  } else {
    left = side === 'left' ? anchor.left - floating.width - offset : anchor.left + anchor.width + offset;
    top = align === 'start' ? anchor.top : align === 'end' ? anchor.top + anchor.height - floating.height : anchor.top + (anchor.height - floating.height) / 2;
  }
  const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), Math.max(low, high));
  left = clamp(left, marginX, viewport.width - floating.width - marginX);
  top = clamp(top, marginY, viewport.height - floating.height - marginY);
  return { left: Math.round(left), top: Math.round(top), placement: (align === 'center' ? side : `${side}-${align}`) as Placement };
}

/**
 * --ui-safe-inline and --ui-safe-block in px at this place: 0 outside TV mode. A custom property is read as it
 * was written, so a box property of a new element works them out; a new one has no transition to report late.
 */
function safeArea(panel: HTMLElement): { inline: number; block: number } {
  const probe = panel.appendChild(document.createElement('span'));
  probe.style.cssText = 'position:absolute;scroll-margin-left:var(--ui-safe-inline);scroll-margin-top:var(--ui-safe-block)';
  const style = getComputedStyle(probe);
  const safe = { inline: parseFloat(style.scrollMarginLeft) || 0, block: parseFloat(style.scrollMarginTop) || 0 };
  probe.remove();
  return safe;
}

/**
 * Keeps a floating panel next to its anchor while it is open: on open, on scroll, on resize of the window, when
 * the anchor or the panel changes size, when the root font size changes and when TV mode is turned on or off. While it stays open it keeps to the
 * side it is on for as long as it fits there; a `point` that moves chooses the side anew. `offset` and the margin
 * to the window edge are px that grow with --ui-unit, and in TV mode the safe area stays free when the panel fits.
 */
export function usePosition(
  anchor: RefObject<HTMLElement | null>,
  floating: RefObject<HTMLElement | null>,
  options: { open: boolean; placement?: Placement; offset?: number; matchWidth?: boolean; point?: { x: number; y: number } | null },
): { style: CSSProperties; placement: Placement; ready: boolean } {
  const { open, placement = 'bottom-start', offset = 6, matchWidth = false, point = null } = options;
  const [state, setState] = useState<{ left: number; top: number; placement: Placement; width?: number } | null>(null);
  // A new root size moves the anchor even where neither box changes its size.
  const rootSize = useRootSize(open);
  const unit = useUnit(open);
  const screenMode = useScreenMode(open);
  // The side of the current opening, and the placement and the point it was chosen for.
  const kept = useRef<{ placement: Placement; side: Side; x?: number; y?: number } | null>(null);
  // The safe area as last measured, and the window and root size it was measured at.
  const measured = useRef<{ at: string; safe: { inline: number; block: number } } | null>(null);

  const update = useCallback(() => {
    const panel = floating.current;
    const rect = point ? { left: point.x, top: point.y, width: 0, height: 0 } : anchor.current?.getBoundingClientRect();
    if (!panel || !rect) return;
    const width = matchWidth ? rect.width : undefined;
    if (width !== undefined) panel.style.width = `${width}px`;
    const size = { width: panel.offsetWidth, height: panel.offsetHeight };
    const last = kept.current;
    const side = last && last.placement === placement && last.x === point?.x && last.y === point?.y ? last.side : undefined;
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    // Only the TV screen has a safe area, and it follows the window and the root size: no need to ask on every scroll.
    if (screenMode !== 'tv') measured.current = null;
    else {
      const at = `${viewport.width} ${viewport.height} ${rootSize}`;
      if (measured.current?.at !== at) measured.current = { at, safe: safeArea(panel) };
    }
    const next = computePosition(rect, size, viewport, placement, offset * unit, 8 * unit, side, measured.current?.safe);
    kept.current = { placement, side: next.placement.split('-')[0] as Side, x: point?.x, y: point?.y };
    setState((prev) => (prev && prev.left === next.left && prev.top === next.top && prev.placement === next.placement && prev.width === width ? prev : { ...next, width }));
  }, [anchor, floating, placement, offset, matchWidth, point, unit, rootSize, screenMode]);

  useLayoutEffect(() => {
    if (!open) {
      kept.current = null;
      measured.current = null;
      setState(null);
      return undefined;
    }
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    // In the next frame: a matched width set from inside the observer would be a resize loop.
    let frame = 0;
    // An older test environment has no ResizeObserver; the panel then follows scrolling and the window only.
    const sizes =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(update);
          });
    for (const node of [anchor.current, floating.current]) if (node) sizes?.observe(node, { box: 'border-box' });
    return () => {
      sizes?.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [open, update, anchor, floating]);

  return {
    // Until it has been measured the panel is laid out off screen, so its size is real but nothing flashes.
    style: state
      ? { position: 'fixed', left: state.left, top: state.top, width: state.width }
      : { position: 'fixed', left: 0, top: 0, visibility: 'hidden' },
    placement: state?.placement ?? placement,
    // False until the panel has its place: it cannot take the focus while it is hidden.
    ready: state !== null,
  };
}
