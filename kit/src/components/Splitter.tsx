import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { useControllable } from '../lib/useControllable';
import { clampNumber } from './Input';
import './panels.css';

export type SplitterOrientation = 'horizontal' | 'vertical';

export type SplitterProps = {
  /** The accessible name of the splitter and its separator. */
  label: string;
  /** The first pane: on the start side when the panes sit side by side. */
  start: ReactNode;
  /** The second pane: on the end side when the panes sit side by side. */
  end: ReactNode;
  /** Which way the panes sit: horizontal side by side (default), vertical stacked. The separator takes the opposing ARIA orientation. */
  orientation?: SplitterOrientation;
  value?: number;
  defaultValue?: number;
  /** Called with the new percentage while dragging and when a key or double click changes it. */
  onChange?: (value: number) => void;
  min?: number;
  max?: number;
  className?: string;
};

/**
 * Two panes with a draggable separator between them. The separator takes arrows by two, Home and End for the
 * limits, and a double click for the default. Below 40rem of its own width the panes stack and the separator hides.
 */
export function Splitter({ label, start, end, orientation = 'horizontal', value, defaultValue = 50, onChange, min = 20, max = 80, className }: SplitterProps) {
  const [current, setCurrent] = useControllable(value, defaultValue, onChange);
  const root = useRef<HTMLDivElement>(null);
  const dragging = useRef<number | null>(null);
  const grab = useRef(0);
  const shown = clampNumber(current, min, max);
  const resetValue = clampNumber(defaultValue, min, max);
  const separatorOrientation = orientation === 'horizontal' ? 'vertical' : 'horizontal';
  const style = { '--_split': `${shown}%` } as CSSProperties;

  const commit = (raw: number) => {
    const next = clampNumber(raw, min, max);
    if (next === current) return;
    setCurrent(next);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button > 0 || dragging.current !== null) return;
    const rect = root.current?.getBoundingClientRect();
    if (rect) {
      const span = orientation === 'horizontal' ? rect.width : rect.height;
      const origin = orientation === 'horizontal' ? rect.left : rect.top;
      const pointer = orientation === 'horizontal' ? event.clientX : event.clientY;
      grab.current = pointer - (origin + (shown / 100) * span);
    } else {
      grab.current = 0;
    }
    dragging.current = event.pointerId ?? 0;
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      // A synthetic pointer has no active capture; dragging still follows the moves that reach the handle.
    }
    event.currentTarget.focus({ preventScroll: true });
    event.preventDefault();
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragging.current === null) return;
    const rect = root.current?.getBoundingClientRect();
    if (!rect) return;
    const span = orientation === 'horizontal' ? rect.width : rect.height;
    if (span <= 0) return;
    const origin = orientation === 'horizontal' ? rect.left : rect.top;
    const pointer = orientation === 'horizontal' ? event.clientX : event.clientY;
    const offset = pointer - origin - grab.current;
    commit(Math.round((offset / span) * 100));
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (dragging.current === null) return;
    const pointer = dragging.current;
    dragging.current = null;
    try {
      if (event.currentTarget.hasPointerCapture?.(pointer)) event.currentTarget.releasePointerCapture?.(pointer);
    } catch {
      // The capture already ended, or the pointer was never a real one.
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    let target: number | undefined;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') target = shown - 2;
    else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') target = shown + 2;
    else if (event.key === 'Home') target = min;
    else if (event.key === 'End') target = max;
    if (target === undefined) return;
    event.preventDefault();
    commit(target);
  };

  return (
    <div ref={root} className={cx('ui-splitter', className)} data-orientation={orientation} role="group" aria-label={label} style={style}>
      <div className="ui-splitter-panes">
        <div className="ui-splitter-pane" data-part="start">
          {start}
        </div>
        <div
          className="ui-splitter-handle"
          role="separator"
          tabIndex={0}
          aria-label={label}
          aria-orientation={separatorOrientation}
          aria-valuenow={shown}
          aria-valuemin={min}
          aria-valuemax={max}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={() => {
            dragging.current = null;
          }}
          onKeyDown={onKeyDown}
          onDoubleClick={() => commit(resetValue)}
        >
          <span className="ui-splitter-grip" aria-hidden="true" />
        </div>
        <div className="ui-splitter-pane" data-part="end">
          {end}
        </div>
      </div>
    </div>
  );
}
