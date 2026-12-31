import { Children, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { useControllable } from '../lib/useControllable';
import { useMediaQuery } from '../lib/useMediaQuery';
import { IconButton } from './Button';
import './media.css';

export type MarqueeProps = {
  /** Accessible name of the moving row. */
  label: string;
  children: ReactNode;
  /** How fast the row moves. */
  speed?: 'slow' | 'normal';
  /** Whether the row is paused, when the parent owns it. */
  paused?: boolean;
  /** Whether the row starts paused. */
  defaultPaused?: boolean;
  /** Called with the new paused state when the button toggles it. */
  onPausedChange?: (paused: boolean) => void;
  className?: string;
};

/**
 * A row that moves sideways without a jump. A second copy, aria-hidden and inert, keeps the loop full.
 * It stops under the pointer, while focus is inside, and through the always visible pause button. With
 * reduced motion it is a still wrapped row without a button.
 */
export function Marquee({ label, children, speed = 'normal', paused: pausedProp, defaultPaused = false, onPausedChange, className }: MarqueeProps) {
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [paused, setPaused] = useControllable(pausedProp, defaultPaused, onPausedChange);
  const items = Children.toArray(children);

  if (items.length === 0) return null;

  if (reduced) {
    return (
      <div className={cx('ui-marquee', className)} role="group" aria-label={label} data-reduced="">
        <div className="ui-marquee-still">{items}</div>
      </div>
    );
  }

  return (
    <div className={cx('ui-marquee', className)} role="group" aria-label={label} data-speed={speed} data-paused={paused ? '' : undefined}>
      <div
        className="ui-marquee-viewport"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) event.currentTarget.scrollLeft = 0;
        }}
      >
        <div className="ui-marquee-track">
          <div className="ui-marquee-group">{items}</div>
          <div className="ui-marquee-group" aria-hidden="true" inert>
            {items}
          </div>
        </div>
      </div>
      <IconButton className="ui-marquee-button" icon={paused ? 'play' : 'pause'} size="sm" label={paused ? 'Play' : 'Pause'} onClick={() => setPaused(!paused)} />
    </div>
  );
}
