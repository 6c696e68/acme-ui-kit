import { useLayoutEffect, useRef, useState, type HTMLAttributes, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { rovingKey } from '../lib/roving';
import { useControllable } from '../lib/useControllable';
import { usePill } from '../lib/usePill';
import { Icon, type IconName } from './Icon';
import './choice.css';

export type SegmentedOption<T extends string = string> = {
  value: T;
  /** Leave it out for an icon-only option, and give `title` instead. */
  label?: ReactNode;
  icon?: IconName;
  /** The accessible name and hover text of an icon-only option. */
  title?: string;
  disabled?: boolean;
};

export type SegmentedProps<T extends string = string> = Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> & {
  options: Array<SegmentedOption<T>>;
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
  size?: 'sm' | 'md' | 'lg';
  /** Takes the whole width, with options of equal width. */
  block?: boolean;
};

/**
 * A few options in one bar, one of them chosen; a thumb slides to the chosen one. It is a radio group:
 * arrow keys move and choose, wrapping at the ends and skipping disabled options. A bar wider than its place
 * scrolls sideways and keeps the chosen option in view.
 */
export function Segmented<T extends string = string>({ options, value, defaultValue, onChange, size = 'md', block = false, className, onKeyDown, ...rest }: SegmentedProps<T>) {
  const first = options.find((option) => !option.disabled)?.value;
  const [current, setCurrent] = useControllable<T | undefined>(value, defaultValue ?? first, onChange as ((next: T | undefined) => void) | undefined);
  const root = useRef<HTMLDivElement>(null);
  const { rect, ready } = usePill(root, '[aria-checked="true"]');
  const [fits, setFits] = useState(false);
  const chosen = options.findIndex((option) => option.value === current);

  // A row that does not fit scrolls sideways: the chosen option is brought into it, and the page stays where it is.
  useLayoutEffect(() => {
    const row = root.current;
    if (!row) return undefined;
    const place = () => {
      setFits(row.scrollWidth <= row.clientWidth + 1);
      const on = row.querySelector('[aria-checked="true"]');
      if (!on) return;
      const box = row.getBoundingClientRect();
      const item = on.getBoundingClientRect();
      if (item.left < box.left) row.scrollLeft -= box.left - item.left;
      else if (item.right > box.right) row.scrollLeft += item.right - box.right;
    };
    place();
    const sizes = new ResizeObserver(place);
    sizes.observe(row);
    return () => sizes.disconnect();
  }, [rect, current]);

  const handleKey = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]'));
    const index = buttons.indexOf(event.target as HTMLButtonElement);
    if (index < 0) return;
    const next = rovingKey(event.key, { count: options.length, index, orientation: 'both', isDisabled: (at) => Boolean(options[at]?.disabled) });
    const option = next === null ? undefined : options[next];
    if (next === null || !option) return;
    event.preventDefault();
    buttons[next]?.focus();
    setCurrent(option.value);
  };

  return (
    <div {...rest} ref={root} className={cx('ui-segmented', className)} role="radiogroup" data-size={size} data-block={block ? '' : undefined} data-fits={fits ? '' : undefined} onKeyDown={handleKey}>
      {rect ? <span className="ui-segmented-pill" data-ready={ready ? '' : undefined} style={{ transform: `translateX(${rect.left}px)`, width: rect.width }} aria-hidden="true" /> : null}
      {options.map((option, index) => {
        const on = index === chosen;
        // One stop for the Tab key: the chosen option, or the first enabled one when nothing is chosen.
        const tabStop = on || (chosen < 0 && option.value === first);
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            className="ui-segmented-item"
            aria-checked={on}
            aria-label={option.label === undefined ? option.title : undefined}
            title={option.title}
            tabIndex={tabStop ? 0 : -1}
            disabled={option.disabled}
            onClick={() => setCurrent(option.value)}
          >
            {option.icon ? <Icon name={option.icon} /> : null}
            {option.label !== undefined ? <span className="ui-segmented-label">{option.label}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
