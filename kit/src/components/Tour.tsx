import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { cx } from '../lib/cx';
import { useControllable } from '../lib/useControllable';
import { Button } from './Button';
import { FloatingPanel, type Placement } from './Popover';
import { Portal } from './Portal';
import './panels.css';

export type TourTarget = string | RefObject<HTMLElement | null>;

export type TourStep = {
  /** A selector or a ref to the element this step points at. A step whose target is not on the page is passed over. */
  target: TourTarget;
  title: string;
  text: string;
  placement?: Placement;
};

export type TourCloseReason = 'done' | 'skip';

export type TourProps = {
  steps: TourStep[];
  /** Whether the tour is showing. */
  open: boolean;
  /** Called with `done` after the last step, or with `skip` from Skip, Escape or a press outside. */
  onClose: (reason: TourCloseReason) => void;
  /** The current step, for controlled use. */
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  className?: string;
};

type Box = { top: number; left: number; width: number; height: number };

function resolveTarget(target: TourTarget): HTMLElement | null {
  if (typeof target === 'string') {
    try {
      return document.querySelector<HTMLElement>(target);
    } catch {
      return null; // a selector that cannot be parsed is not on the page
    }
  }
  const node = target.current;
  return node?.isConnected ? node : null;
}

function findStep(steps: TourStep[], from: number, direction: 1 | -1): number | null {
  for (let at = from; at >= 0 && at < steps.length; at += direction) {
    if (resolveTarget(steps[at].target)) return at;
  }
  return null;
}

/**
 * A short guided tour: a floating panel beside the target of the current step, with the rest of the page dimmed
 * around a lit opening over that target. Missing targets are passed over; an empty tour closes at once.
 */
export function Tour({ steps, open, onClose, index, defaultIndex = 0, onIndexChange, className }: TourProps) {
  const [current, setCurrent] = useControllable(index, defaultIndex, onIndexChange);
  const [box, setBox] = useState<Box | null>(null);
  const [, setRevision] = useState(0);
  const nextButton = useRef<HTMLButtonElement | HTMLAnchorElement>(null);
  const step = steps[current];
  const element = open && step ? resolveTarget(step.target) : null;
  // The anchor keeps a new identity per element so positioning and the portal follow it, while its getter
  // reads the live element: an open layer holds the anchor object it was opened with across steps.
  const live = useRef<HTMLElement | null>(null);
  live.current = element;
  const anchor = useMemo<RefObject<HTMLElement | null>>(
    () => ({
      get current() {
        return live.current;
      },
    }),
    [element],
  );

  // Reopening an uncontrolled tour starts again at its first step, before its target is checked.
  const wasOpen = useRef(open);
  // A step whose target vanished is skipped forward; when no target is left there is nothing to show.
  useEffect(() => {
    const reopening = open && !wasOpen.current;
    wasOpen.current = open;
    if (!open) return;
    if (reopening && index === undefined && current !== defaultIndex) {
      setCurrent(defaultIndex);
      return;
    }
    const active = steps[current];
    const target = active ? resolveTarget(active.target) : null;
    if (target) {
      // A ref is attached after the render that first reads it: look again now that the DOM exists.
      if (!element) setRevision((count) => count + 1);
      return;
    }
    const start = current + 1 < 0 ? 0 : current + 1;
    const next = current < steps.length ? findStep(steps, start, 1) : findStep(steps, 0, 1);
    if (next !== null && next !== current) {
      setCurrent(next);
      return;
    }
    onClose('done');
  }, [open, steps, current, element, setCurrent, onClose, index, defaultIndex]);

  useLayoutEffect(() => {
    if (!open || !element) {
      setBox(null);
      return undefined;
    }
    element.scrollIntoView?.({ block: 'center', inline: 'nearest' });
    const measure = () => {
      const rect = element.getBoundingClientRect();
      setBox((prev) =>
        prev && prev.top === rect.top && prev.left === rect.left && prev.width === rect.width && prev.height === rect.height
          ? prev
          : { top: rect.top, left: rect.left, width: rect.width, height: rect.height },
      );
    };
    measure();
    let frame = requestAnimationFrame(measure);
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(onScroll);
    observer?.observe(element);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
      observer?.disconnect();
    };
  }, [open, element, current]);

  const previous = findStep(steps, current - 1, -1);
  const next = findStep(steps, current + 1, 1);
  const goBack = () => {
    if (previous === null) return;
    setCurrent(previous);
    // Back becomes disabled on the first step; keep the keyboard focus inside the panel.
    if (findStep(steps, previous - 1, -1) === null) nextButton.current?.focus({ preventScroll: true });
  };
  const goNext = () => {
    if (next === null) {
      onClose('done');
      return;
    }
    setCurrent(next);
  };

  return (
    <>
      {open && element ? (
        <Portal anchor={anchor}>
          {box ? (
            <div
              className="ui-tour-light"
              aria-hidden="true"
              style={{ top: box.top, left: box.left, width: box.width, height: box.height }}
            />
          ) : null}
        </Portal>
      ) : null}
      <FloatingPanel
        open={open && !!element}
        anchor={anchor}
        onDismiss={() => onClose('skip')}
        placement={step?.placement ?? 'bottom'}
        offset={10}
        trapFocus
        role="dialog"
        aria-label={step?.title}
        className={cx('ui-tour', className)}
      >
        {step && element ? (
          <div className="ui-tour-body">
            <div className="ui-tour-head">
              <span className="ui-tour-count" aria-live="polite">
                {`${current + 1} of ${steps.length}`}
              </span>
              <Button size="sm" variant="ghost" onClick={() => onClose('skip')}>
                Skip
              </Button>
            </div>
            <h2 className="ui-tour-title">{step.title}</h2>
            <p className="ui-tour-text">{step.text}</p>
            <div className="ui-tour-actions">
              <Button size="sm" variant="ghost" disabled={previous === null} onClick={goBack}>
                Back
              </Button>
              <Button size="sm" variant="primary" ref={nextButton} data-autofocus="" onClick={goNext}>
                {next === null ? 'Done' : 'Next'}
              </Button>
            </div>
          </div>
        ) : null}
      </FloatingPanel>
    </>
  );
}
