import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { rovingKey } from '../lib/roving';
import { useControllable } from '../lib/useControllable';
import { Button, IconButton, type ButtonSize } from './Button';
import type { IconName } from './Icon';
import './actions.css';

export type ToggleProps = {
  /** Whether the toggle is pressed, when the parent owns it. */
  pressed?: boolean;
  defaultPressed?: boolean;
  onChange?: (pressed: boolean) => void;
  icon?: IconName;
  /** The visible label. Leave it out with `icon` for an icon-only toggle and give `label` instead. */
  children?: ReactNode;
  /** The accessible name and hover title of an icon-only toggle. */
  label?: string;
  size?: ButtonSize;
  disabled?: boolean;
  /** Tab stop of the toggle inside a roving group; usually left to the group. */
  tabIndex?: number;
  className?: string;
};

/**
 * A button that stays pressed or lifts again. It wears `aria-pressed`, takes its pressed fill from the soft
 * Button, and works controlled or on its own.
 */
export function Toggle({ pressed, defaultPressed = false, onChange, icon, children, label, size = 'md', disabled = false, tabIndex, className }: ToggleProps) {
  const [on, setOn] = useControllable(pressed, defaultPressed, onChange);
  const variant = on ? 'soft' : 'secondary';
  if (children === undefined && icon) {
    return <IconButton className={cx('ui-toggle', className)} icon={icon} label={label ?? ''} variant={variant} size={size} disabled={disabled} tabIndex={tabIndex} aria-pressed={on} onClick={() => setOn(!on)} />;
  }
  return (
    <Button className={cx('ui-toggle', className)} variant={variant} size={size} icon={icon} disabled={disabled} tabIndex={tabIndex} aria-pressed={on} onClick={() => setOn(!on)}>
      {children}
    </Button>
  );
}

export type ToggleGroupItem<T extends string = string> = {
  value: T;
  label: string;
  icon?: IconName;
  /** Shows only the icon; `label` stays its accessible name. */
  iconOnly?: boolean;
  disabled?: boolean;
};

export type ToggleGroupProps<T extends string = string> = {
  /** The accessible name of the group. */
  label: string;
  items: Array<ToggleGroupItem<T>>;
  value?: T[];
  defaultValue?: T[];
  onChange?: (value: T[]) => void;
  size?: ButtonSize;
  className?: string;
};

/**
 * A set of toggles where any number can be pressed. It is a group, with one Tab stop and Left, Right, Home and
 * End moving between the enabled toggles; disabled ones are skipped.
 */
export function ToggleGroup<T extends string = string>({ label, items, value, defaultValue, onChange, size = 'md', className }: ToggleGroupProps<T>) {
  const [current, setCurrent] = useControllable<T[]>(value, defaultValue ?? [], onChange);
  const [focusAt, setFocusAt] = useState<number | null>(null);
  const selected = items.findIndex((item) => !item.disabled && current.includes(item.value));
  const first = items.findIndex((item) => !item.disabled);
  const stop = focusAt !== null && items[focusAt] !== undefined && !items[focusAt].disabled ? focusAt : selected >= 0 ? selected : first;

  const handleKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented) return;
    const list = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('.ui-toggle'));
    const index = list.indexOf((event.target as HTMLElement).closest<HTMLButtonElement>('.ui-toggle') as HTMLButtonElement);
    if (index < 0) return;
    const next = rovingKey(event.key, { count: items.length, index, orientation: 'horizontal', loop: true, isDisabled: (at) => Boolean(items[at]?.disabled) });
    if (next === null) return;
    event.preventDefault();
    setFocusAt(next);
    list[next]?.focus({ preventScroll: true });
  };

  return (
    <div
      role="group"
      aria-label={label}
      className={cx('ui-toggle-group', className)}
      onKeyDown={handleKey}
      onFocus={(event) => {
        const list = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('.ui-toggle'));
        const index = list.indexOf((event.target as HTMLElement).closest<HTMLButtonElement>('.ui-toggle') as HTMLButtonElement);
        if (index >= 0) setFocusAt(index);
      }}
    >
      {items.map((item, index) => {
        const on = current.includes(item.value);
        return (
          <Toggle
            key={item.value}
            icon={item.icon}
            label={item.label}
            size={size}
            disabled={item.disabled}
            // One Tab stop for the group: the toggle the arrows last reached, the last pressed one, or the first enabled one.
            tabIndex={index === stop ? 0 : -1}
            pressed={on}
            onChange={(next) => setCurrent(next ? [...current, item.value] : current.filter((entry) => entry !== item.value))}
          >
            {item.iconOnly ? undefined : item.label}
          </Toggle>
        );
      })}
    </div>
  );
}
