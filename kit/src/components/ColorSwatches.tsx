import type { HTMLAttributes, KeyboardEvent } from 'react';
import type { AccentName } from '../lib/settings';
import { cx } from '../lib/cx';
import { rovingKey } from '../lib/roving';
import { useControllable } from '../lib/useControllable';
import { useFieldControl } from './Field';
import { Icon } from './Icon';
import './slider.css';

export type Swatch = {
  value: string;
  /** The accessible name and hover text: "Midnight blue". */
  label: string;
  disabled?: boolean;
} & (
  | {
      /** Any CSS colour. It is data (a product colour, a label colour), not part of the kit's own palette. */
      color: string;
      accent?: never;
    }
  | {
      /** A preset of the kit: the swatch takes its colour from the tokens of that accent. */
      accent: AccentName;
      color?: never;
    }
);

export type ColorSwatchesProps = Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> & {
  options: Swatch[];
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (value: string) => void;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
};

/** A row of colours of which one is chosen. It is a radio group: arrow keys move and choose. */
export function ColorSwatches({ options, value, defaultValue, onChange, size = 'md', disabled, className, onKeyDown, ...rest }: ColorSwatchesProps) {
  const field = useFieldControl({ disabled });
  const [current, setCurrent] = useControllable<string | null>(value, defaultValue ?? null, onChange as ((next: string | null) => void) | undefined);
  const chosen = options.findIndex((option) => option.value === current);
  const firstEnabled = options.findIndex((option) => !option.disabled);
  const handleKey = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || field.disabled) return;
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
    <div
      {...rest}
      className={cx('ui-swatches', className)}
      role="radiogroup"
      data-size={size}
      aria-labelledby={rest['aria-labelledby'] ?? (rest['aria-label'] ? undefined : field.labelId)}
      onKeyDown={handleKey}
    >
      {options.map((option, index) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          className="ui-swatch"
          data-accent={option.accent}
          style={{ ['--_color' as string]: option.accent ? 'var(--ui-accent-solid)' : option.color }}
          aria-checked={index === chosen}
          aria-label={option.label}
          title={option.label}
          tabIndex={index === (chosen >= 0 ? chosen : firstEnabled) ? 0 : -1}
          disabled={field.disabled || option.disabled}
          onClick={() => setCurrent(option.value)}
        >
          <Icon name="check" />
        </button>
      ))}
    </div>
  );
}
