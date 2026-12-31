import { Children, isValidElement, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { length } from '../lib/length';
import { useControllable } from '../lib/useControllable';
import { useMediaQuery } from '../lib/useMediaQuery';
import { IconButton } from './Button';
import { clampNumber } from './Input';
import './media.css';

type Bounds = { start: boolean; end: boolean; scrollable: boolean };

type Geometry = {
  node: HTMLDivElement;
  items: HTMLElement[];
  offsets: number[];
  positions: number[];
  max: number;
  scrollLeft: number;
};

export type CarouselProps = {
  /** Accessible name of the carousel. */
  label: string;
  /** One slide per child. */
  children: ReactNode;
  /** Width of one slide: a number grows with the text on very large screens, a string is CSS. */
  itemWidth?: number | string;
  /** The slide in view, when the parent owns it. */
  index?: number;
  /** The first slide when the carousel keeps its own position. */
  defaultIndex?: number;
  /** Called with the new slide index when a button or a scroll changes it. */
  onIndexChange?: (index: number) => void;
  className?: string;
};

/**
 * A row of slides that scrolls natively with scroll-snap. Buttons move one slide at a time and stop at the
 * ends; the current position is read from the scroll offset and announced in a polite live region.
 */
export function Carousel({ label, children, itemWidth = 240, index, defaultIndex = 0, onIndexChange, className }: CarouselProps) {
  const slides = Children.toArray(children);
  const count = slides.length;
  const track = useRef<HTMLDivElement>(null);
  const previousButton = useRef<HTMLButtonElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const target = useRef<number | null>(null);
  const reported = useRef<number | null>(null);
  const focusedArrow = useRef<'previous' | 'next' | null>(null);
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const within = (value: number) => clampNumber(Math.trunc(Number.isFinite(value) ? value : 0), 0, Math.max(count - 1, 0));
  const [position, setPosition] = useControllable(index, within(defaultIndex), onIndexChange);
  const current = within(position);
  const [bounds, setBounds] = useState<Bounds | null>(null);

  const readGeometry = (): Geometry | null => {
    const node = track.current;
    if (!node || count <= 1) return null;
    const items = [...node.querySelectorAll<HTMLElement>('[data-slide]')];
    if (!items.length) return null;
    const base = items[0]?.offsetLeft ?? 0;
    const max = Math.max(0, node.scrollWidth - node.clientWidth);
    const offsets = items.map((item) => item.offsetLeft - base);
    const positions = offsets.map((offset) => clampNumber(offset, 0, max));
    return { node, items, offsets, positions, max, scrollLeft: node.scrollLeft };
  };

  const readBounds = (): Bounds | null => {
    const node = track.current;
    if (!node || count <= 1) return null;
    const scrollWidth = node.scrollWidth;
    const clientWidth = node.clientWidth;
    if (!(scrollWidth > 0 && clientWidth > 0)) return null;
    const max = scrollWidth - clientWidth;
    if (max <= 0) return { start: true, end: true, scrollable: false };
    return { start: node.scrollLeft <= 1, end: node.scrollLeft >= max - 1, scrollable: true };
  };

  const syncBounds = () => {
    const next = readBounds();
    setBounds((old) => {
      if (!next) return old === null ? old : null;
      if (old && old.start === next.start && old.end === next.end && old.scrollable === next.scrollable) return old;
      return next;
    });
  };

  const measure = (geometry: Geometry | null) => {
    if (!geometry || !geometry.items.length) return 0;
    if (geometry.max > 0 && geometry.scrollLeft >= geometry.max - 1) return geometry.items.length - 1;
    let best = 0;
    let distance = Infinity;
    geometry.positions.forEach((positionAt, at) => {
      const gap = Math.abs(positionAt - geometry.scrollLeft);
      if (gap < distance) {
        distance = gap;
        best = at;
      }
    });
    return best;
  };

  const report = (next: number) => {
    const at = within(next);
    if (current === at) {
      reported.current = null;
      return;
    }
    reported.current = at;
    setPosition(at);
  };

  const onScroll = () => {
    const node = track.current;
    if (!node) return;
    const pending = target.current;
    if (pending !== null) {
      const max = Math.max(0, node.scrollWidth - node.clientWidth);
      const goal = clampNumber(pending, 0, max);
      // A smooth scroll reports offsets on the way: wait for the goal or a takeover.
      if (Math.abs(node.scrollLeft - goal) > 1) return;
      target.current = null;
    }
    syncBounds();
    report(measure(readGeometry()));
  };

  const scrollToIndex = (next: number, smooth: boolean) => {
    const node = track.current;
    if (!node || count <= 1) return;
    const items = [...node.querySelectorAll<HTMLElement>('[data-slide]')];
    const item = items[next];
    if (!item) return;
    const max = Math.max(0, node.scrollWidth - node.clientWidth);
    const base = items[0]?.offsetLeft ?? 0;
    const left = clampNumber(item.offsetLeft - base, 0, max);
    const behavior: ScrollBehavior = smooth && !reduced ? 'smooth' : 'auto';
    target.current = behavior === 'smooth' ? left : null;
    if (typeof node.scrollTo === 'function') node.scrollTo({ left, behavior });
    else node.scrollLeft = left;
    if (behavior === 'smooth' && Math.abs(node.scrollLeft - left) <= 1) target.current = null;
  };

  // Layout timing keeps a continuous-priority scroll event from clearing the echo before this effect reads it.
  useLayoutEffect(() => {
    if (index === undefined) return;
    const next = within(index);
    // The parent is echoing a position this track reported from its own scroll: do not scroll it back.
    const echo = reported.current === next;
    reported.current = null;
    if (echo) return;
    scrollToIndex(next, true);
  }, [index, count]);

  useEffect(() => {
    if (index === undefined && defaultIndex > 0) scrollToIndex(within(defaultIndex), false);
  }, []);

  useLayoutEffect(() => {
    syncBounds();
  }, [count, current]);

  useEffect(() => {
    syncBounds();
    const onResize = () => syncBounds();
    window.addEventListener('resize', onResize);
    const node = track.current;
    const observer = typeof ResizeObserver !== 'undefined' && node ? new ResizeObserver(() => syncBounds()) : null;
    if (node && observer) observer.observe(node);
    return () => {
      window.removeEventListener('resize', onResize);
      observer?.disconnect();
    };
  }, [count]);

  useEffect(() => {
    const node = track.current;
    if (!node) return undefined;
    const takeOver = () => {
      target.current = null;
    };
    const finish = () => {
      if (target.current === null) return;
      target.current = null;
      syncBounds();
      report(measure(readGeometry()));
    };
    node.addEventListener('scrollend', finish);
    node.addEventListener('pointerdown', takeOver);
    node.addEventListener('touchstart', takeOver, { passive: true });
    node.addEventListener('wheel', takeOver, { passive: true });
    node.addEventListener('keydown', takeOver);
    return () => {
      node.removeEventListener('scrollend', finish);
      node.removeEventListener('pointerdown', takeOver);
      node.removeEventListener('touchstart', takeOver);
      node.removeEventListener('wheel', takeOver);
      node.removeEventListener('keydown', takeOver);
    };
  }, [count, current, setPosition]);

  const disabled = bounds ?? { start: current <= 0, end: current >= count - 1, scrollable: count > 1 };

  useEffect(() => {
    const which = focusedArrow.current;
    if (!which) return;
    if (!((which === 'previous' && disabled.start) || (which === 'next' && disabled.end))) return;
    focusedArrow.current = null;
    const active = document.activeElement;
    const owner = which === 'previous' ? previousButton.current : nextButton.current;
    if (active && active !== document.body && active !== owner) return;
    (which === 'previous' ? nextButton.current : previousButton.current)?.focus();
  }, [disabled.start, disabled.end, current]);

  const step = (direction: number) => {
    const geometry = readGeometry();
    if (!geometry) return;
    let move: { index: number; position: number | null } | null = null;
    const noLayout = geometry.offsets.every((offset) => offset === geometry.offsets[0]);
    if (noLayout) {
      const next = within(current + direction);
      if (next !== current) move = { index: next, position: null };
    } else {
      const from = target.current !== null ? clampNumber(target.current, 0, geometry.max) : geometry.scrollLeft;
      const stops = [...new Set(geometry.positions)].sort((a, b) => a - b);
      const goal =
        direction > 0
          ? stops.find((stop) => stop > from + 1)
          : [...stops].reverse().find((stop) => stop < from - 1);
      if (goal !== undefined) {
        const atEnd = geometry.max > 0 && goal >= geometry.max - 1;
        const at = atEnd ? geometry.positions.length - 1 : geometry.positions.indexOf(goal);
        move = { index: at, position: goal };
      }
    }
    if (!move) return;

    const active = document.activeElement;
    focusedArrow.current = active === previousButton.current ? 'previous' : active === nextButton.current ? 'next' : null;

    if (index !== undefined) {
      // Controlled: report the request; the scroll happens only when the parent changes index.
      if (move.index !== current) setPosition(move.index);
      return;
    }
    if (move.position === null) {
      setPosition(move.index);
      return;
    }
    target.current = move.position;
    setPosition(move.index);
    const node = track.current;
    if (!node) return;
    const behavior: ScrollBehavior = reduced ? 'auto' : 'smooth';
    if (behavior === 'auto') target.current = null;
    if (typeof node.scrollTo === 'function') node.scrollTo({ left: move.position, behavior });
    else node.scrollLeft = move.position;
  };

  if (count === 0) return null;

  return (
    <section className={cx('ui-carousel', className)} aria-roledescription="carousel" aria-label={label}>
      <div
        ref={track}
        className="ui-carousel-track"
        style={{ '--_item': length(itemWidth) } as CSSProperties}
        role="group"
        aria-label={`${label} slides`}
        tabIndex={disabled.scrollable ? 0 : undefined}
        onScroll={onScroll}
      >
        {slides.map((child, at) => (
          <div
            key={isValidElement(child) && child.key != null ? String(child.key) : at}
            className="ui-carousel-slide"
            data-slide=""
            role="group"
            aria-roledescription="slide"
            aria-label={`${at + 1} of ${count}`}
          >
            {child}
          </div>
        ))}
      </div>
      {count > 1 ? (
        <div className="ui-carousel-bar">
          <IconButton ref={previousButton} icon="chevron-left" size="sm" label="Previous slide" disabled={disabled.start} onClick={() => step(-1)} />
          <span className="ui-carousel-status" role="status" aria-live="polite" aria-atomic="true">{`${current + 1} of ${count}`}</span>
          <IconButton ref={nextButton} icon="chevron" size="sm" label="Next slide" disabled={disabled.end} onClick={() => step(1)} />
        </div>
      ) : null}
    </section>
  );
}
