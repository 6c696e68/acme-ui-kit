import { useLayoutEffect, useRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { length } from '../lib/length';
import './panels.css';

export type ScrollAreaProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** The accessible name of the region, used only while the content overflows. */
  label: string;
  /** The direction the content scrolls in. */
  axis?: 'x' | 'y';
  /** The greatest height before the content scrolls; a number grows with --ui-unit, a string is taken as written. */
  maxHeight?: number | string;
  children?: ReactNode;
};

/**
 * A scrolling box that fades the side where there is more content, and becomes a focusable labelled region only
 * while it actually overflows.
 */
export function ScrollArea({ label, axis = 'y', maxHeight, children, className, style, ...rest }: ScrollAreaProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });
  const overflowing = edges.start || edges.end;

  useLayoutEffect(() => {
    const node = scroller.current;
    if (!node) return undefined;
    const measure = () => {
      const position = axis === 'y' ? node.scrollTop : Math.abs(node.scrollLeft);
      const client = axis === 'y' ? node.clientHeight : node.clientWidth;
      const scroll = axis === 'y' ? node.scrollHeight : node.scrollWidth;
      const overflows = scroll > client + 1;
      const start = overflows && position > 1;
      const end = overflows && position + client < scroll - 1;
      setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
    };
    measure();
    node.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(node);
    for (const child of Array.from(node.children)) observer?.observe(child);
    return () => {
      node.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
      observer?.disconnect();
    };
  }, [axis, children]);

  return (
    <div
      {...rest}
      ref={scroller}
      className={cx('ui-scroll-area', className)}
      data-axis={axis}
      data-start={edges.start ? '' : undefined}
      data-end={edges.end ? '' : undefined}
      role={overflowing ? 'region' : undefined}
      aria-label={overflowing ? label : undefined}
      tabIndex={overflowing ? 0 : undefined}
      style={{ maxHeight: length(maxHeight), ...style }}
    >
      {children}
    </div>
  );
}
