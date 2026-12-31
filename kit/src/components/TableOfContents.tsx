import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { cx } from '../lib/cx';
import './reading.css';

export type TocItem = { id: string; text: string; level: number };

/** Whether one heading counted as reached when last measured. */
export type TocObservation = { id: string; intersecting: boolean };

/** Which heading is being read, from the headings that exist and their last measurement. */
export function pickCurrentId(ids: readonly string[], observations: readonly TocObservation[]): string | null {
  const seen = new Map(observations.map((entry) => [entry.id, entry]));
  let current: string | null = null;
  for (const id of ids) {
    if (seen.get(id)?.intersecting) current = id;
  }
  return current;
}

export type TableOfContentsProps = {
  /** The headings of the page, in the order they appear. */
  items: TocItem[];
  /** The accessible name of the navigation. */
  label?: string;
  /** Called with the id of a pressed link, for an app that keeps its routes in the hash. */
  onNavigate?: (id: string) => void;
  className?: string;
};

/** Links to the headings of the page, marking the one being read. */
export function TableOfContents({ items, label = 'Contents', onNavigate, className }: TableOfContentsProps) {
  const idsKey = items.map((item) => item.id).join('\u0000');
  const [current, setCurrent] = useState<string | null>(null);
  const held = useRef<string | null>(null);

  useEffect(() => {
    const ids = idsKey ? idsKey.split('\u0000') : [];
    held.current = null;
    if (!ids.length) {
      setCurrent(null);
      return undefined;
    }
    let frame = 0;
    const measure = () => {
      frame = 0;
      if (held.current) return;
      const height = window.innerHeight;
      const maxScroll = document.documentElement.scrollHeight - height;
      // The line starts at 40% and reaches the bottom at the end: it moves over the last 60% of the window height, or over the whole scroll when that is shorter.
      const remaining = Math.max(0, maxScroll - window.scrollY);
      const range = Math.min(height * 0.6, maxScroll);
      const line = maxScroll <= 0 || remaining >= range ? height * 0.4 : height - height * 0.6 * (remaining / range);
      const observations = ids.map((id) => ({
        id,
        intersecting: (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= line,
      }));
      const next = pickCurrentId(ids, observations);
      setCurrent((prev) => (prev === next ? prev : next));
    };
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(measure);
    };
    measure();
    document.addEventListener('scroll', schedule, { passive: true, capture: true });
    window.addEventListener('resize', schedule);
    // Content that loads late moves the headings without a scroll or a resize.
    const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
    sizes?.observe(document.body);
    // A plain press holds the pressed link marked until the reader moves on their own.
    const release = () => {
      held.current = null;
    };
    const movement = { passive: true, capture: true } as const;
    window.addEventListener('wheel', release, movement);
    window.addEventListener('touchmove', release, movement);
    window.addEventListener('pointerdown', release, movement);
    window.addEventListener('keydown', release, movement);
    return () => {
      held.current = null;
      sizes?.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('wheel', release, true);
      window.removeEventListener('touchmove', release, true);
      window.removeEventListener('pointerdown', release, true);
      window.removeEventListener('keydown', release, true);
    };
  }, [idsKey]);

  if (!items.length) return null;

  const choose = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (onNavigate) {
      event.preventDefault();
      onNavigate(id);
    }
    held.current = id;
    setCurrent(id);
  };

  return (
    <nav className={cx('ui-toc', className)} aria-label={label}>
      <ol className="ui-toc-list">
        {items.map((item) => (
          <li key={item.id} className="ui-toc-item" data-level={item.level}>
            <a className="ui-toc-link" href={`#${item.id}`} aria-current={current === item.id ? 'location' : undefined} onClick={(event) => choose(event, item.id)}>
              {item.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
