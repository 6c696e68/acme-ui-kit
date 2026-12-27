import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../lib/cx';
import { Icon, type IconName } from './Icon';
import './display.css';

export type BadgeTone = 'neutral' | 'accent' | 'positive' | 'warning' | 'danger';

export type BadgeProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  children: ReactNode;
  tone?: BadgeTone;
  /** `soft` for a state in a row, `solid` for a count that asks for attention, `outline` for a quiet fact. */
  variant?: 'soft' | 'solid' | 'outline';
  /** A dot before the text: a state that is live. */
  dot?: boolean;
  icon?: IconName;
};

/** The state of a thing in one or two words. It is not a control; for a value that can be removed use Tag. */
export function Badge({ children, tone = 'neutral', variant = 'soft', dot = false, icon, className, title, ...rest }: BadgeProps) {
  return (
    <span {...rest} className={cx('ui-badge', className)} data-tone={tone} data-variant={variant} title={title ?? (typeof children === 'string' ? children : undefined)}>
      {dot ? <span className="ui-badge-dot" aria-hidden="true" /> : null}
      {icon ? <Icon name={icon} /> : null}
      <span className="ui-badge-label">{children}</span>
    </span>
  );
}

export type CounterProps = { value: number; /** Larger counts show as "99+". */ max?: number; tone?: BadgeTone; /** What is counted: "unread messages". */ label?: string; className?: string };

/** A small round count. It shows nothing at zero. */
export function Counter({ value, max = 99, tone = 'accent', label, className }: CounterProps) {
  if (!(value > 0)) return null;
  return (
    <span className={cx('ui-counter', className)} data-tone={tone}>
      {value > max ? `${max}+` : value}
      {label ? <span className="ui-hidden"> {label}</span> : null}
    </span>
  );
}
