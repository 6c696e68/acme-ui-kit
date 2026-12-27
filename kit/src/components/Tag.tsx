import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../lib/cx';
import { Icon, type IconName } from './Icon';
import './tag.css';

export type TagTone = 'neutral' | 'accent' | 'positive' | 'warning' | 'danger';

export type TagProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  children: ReactNode;
  tone?: TagTone;
  size?: 'sm' | 'md';
  icon?: IconName;
  /** With it the tag has a remove button. */
  onRemove?: () => void;
  /** The accessible name of the remove button; "Remove" plus the text by default. */
  removeLabel?: string;
  disabled?: boolean;
};

/** A small label for a value someone picked or typed: a filter, a recipient, a keyword. */
export function Tag({ children, tone = 'neutral', size = 'md', icon, onRemove, removeLabel, disabled = false, className, ...rest }: TagProps) {
  return (
    <span {...rest} className={cx('ui-tag', className)} data-tone={tone} data-size={size} data-disabled={disabled ? '' : undefined}>
      {icon ? <Icon name={icon} /> : null}
      <span className="ui-tag-label">{children}</span>
      {onRemove ? (
        <button type="button" className="ui-tag-remove" aria-label={removeLabel ?? `Remove ${typeof children === 'string' ? children : 'tag'}`} disabled={disabled} onClick={onRemove}>
          <Icon name="close" />
        </button>
      ) : null}
    </span>
  );
}
