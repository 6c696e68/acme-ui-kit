import { useCallback, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { useControllable } from '../lib/useControllable';
import { Button } from './Button';
import './reading.css';

export type ReadMoreProps = {
  /** How many lines show while closed. */
  lines: number;
  /** The text that may be cut. */
  children: ReactNode;
  /** The label of the button that opens the text. */
  moreLabel?: string;
  /** The label of the button that closes it again. */
  lessLabel?: string;
  /** Open on first render. */
  defaultOpen?: boolean;
  /** Whether it is open, when the parent owns it. */
  open?: boolean;
  /** Called with the new open state when the button is pressed. */
  onChange?: (open: boolean) => void;
  className?: string;
};

/** Long text that shows a few lines and opens in place when it is cut. */
export function ReadMore({
  lines,
  children,
  moreLabel = 'Read more',
  lessLabel = 'Read less',
  defaultOpen,
  open,
  onChange,
  className,
}: ReadMoreProps) {
  const [shown, setShown] = useControllable(open, defaultOpen ?? false, onChange);
  const [cut, setCut] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const contentId = useId();
  const clampLines = Number.isFinite(lines) && lines > 0 ? Math.floor(lines) : 1;

  const measure = useCallback(() => {
    const host = root.current;
    const text = content.current;
    if (!host || !text) return;
    // Clamp for one synchronous read, also while open, so the check is the same in both states.
    host.setAttribute('data-measuring', '');
    const clipped = text.scrollHeight > text.clientHeight + 1;
    host.removeAttribute('data-measuring');
    setCut(clipped);
  }, []);

  useLayoutEffect(() => {
    measure();
    const host = root.current;
    if (!host) return undefined;
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(host);
    if (content.current) observer?.observe(content.current);
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure, clampLines, children]);

  return (
    <div ref={root} className={cx('ui-read-more', className)} data-open={shown ? '' : undefined} style={{ '--_line-clamp': String(clampLines) } as CSSProperties}>
      <div ref={content} id={contentId} className="ui-read-more-content">
        {children}
      </div>
      {cut ? (
        <Button className="ui-read-more-toggle" variant="ghost" size="sm" aria-expanded={shown} aria-controls={contentId} onClick={() => setShown(!shown)}>
          {shown ? lessLabel : moreLabel}
        </Button>
      ) : null}
    </div>
  );
}
