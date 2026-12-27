import { useState, type HTMLAttributes, type KeyboardEvent } from 'react';
import { cx } from '../lib/cx';
import { useControllable } from '../lib/useControllable';
import { useFieldControl } from './Field';
import { Icon } from './Icon';
import './slider.css';

export type RatingProps = Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> & {
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  /** How many stars. */
  max?: number;
  /** Pressing the chosen star again, or ArrowLeft from one star, takes the rating away. */
  clearable?: boolean;
  /** Only shows a rating; parts of a star are drawn (4.5). */
  readOnly?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
};

const starLabel = (count: number): string => `${count} ${count === 1 ? 'star' : 'stars'}`;

/** How full star `index` (from 1) is for `value`, as a percentage. */
const fillOf = (index: number, value: number): number => Math.round(Math.min(1, Math.max(0, value - (index - 1))) * 100);

/** Stars to rate with, or to show a rating. As a control it is a radio group: arrow keys change the rating. */
export function Rating({ value, defaultValue, onChange, max = 5, clearable = false, readOnly = false, disabled, size = 'md', className, ...rest }: RatingProps) {
  const field = useFieldControl({ disabled });
  const [current, setCurrent] = useControllable(value, defaultValue ?? 0, onChange);
  const [hover, setHover] = useState<number | null>(null);
  const stars = Array.from({ length: max }, (_, index) => index + 1);

  if (readOnly) {
    return (
      <div {...rest} className={cx('ui-rating', className)} data-size={size} role="img" aria-label={rest['aria-label'] ?? `${current} out of ${max} stars`}>
        {stars.map((star) => (
          <span key={star} className="ui-rating-star" style={{ ['--_fill' as string]: `${fillOf(star, current)}%` }}>
            <Icon name="star" />
            <Icon name="star" filled className="ui-rating-on" />
          </span>
        ))}
      </div>
    );
  }

  const set = (next: number) => {
    const target = Math.min(max, Math.max(clearable ? 0 : 1, next));
    if (target !== current) setCurrent(target);
    return target;
  };
  const handleKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (field.disabled) return;
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    let target: number | undefined;
    if (step !== undefined) target = current + step;
    else if (event.key === 'Home') target = clearable ? 0 : 1;
    else if (event.key === 'End') target = max;
    if (target === undefined) return;
    event.preventDefault();
    const reached = set(target);
    event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')[Math.max(reached, 1) - 1]?.focus();
  };
  const shown = hover ?? current;

  return (
    <div
      {...rest}
      className={cx('ui-rating', className)}
      data-size={size}
      data-disabled={field.disabled ? '' : undefined}
      role="radiogroup"
      aria-labelledby={rest['aria-labelledby'] ?? (rest['aria-label'] ? undefined : field.labelId)}
      onKeyDown={handleKey}
      onPointerLeave={() => setHover(null)}
    >
      {stars.map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          className="ui-rating-star"
          style={{ ['--_fill' as string]: `${fillOf(star, shown)}%` }}
          aria-checked={star === current}
          aria-label={starLabel(star)}
          // One stop for the Tab key: the chosen star, or the first one when there is none.
          tabIndex={star === Math.max(current, 1) ? 0 : -1}
          disabled={field.disabled}
          onPointerEnter={(event) => {
            if (event.pointerType === 'mouse') setHover(star);
          }}
          onClick={() => set(clearable && star === current ? 0 : star)}
        >
          <Icon name="star" />
          <Icon name="star" filled className="ui-rating-on" />
        </button>
      ))}
    </div>
  );
}
