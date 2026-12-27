import type { ReactNode } from 'react';
import { cx } from '../lib/cx';
import type { IconName } from './Icon';
import { Tile } from './Primitives';
import './feedback.css';

export type EmptyStateProps = {
  title: ReactNode;
  children?: ReactNode;
  icon?: IconName;
  /** What to do about it: one or two buttons. */
  action?: ReactNode;
  tone?: 'soft' | 'danger';
  /** `sm` for a table or a panel, `md` for a page. */
  size?: 'sm' | 'md';
  className?: string;
};

/** What an area says when there is nothing in it, or when it could not be loaded. */
export function EmptyState({ title, children, icon = 'inbox', action, tone = 'soft', size = 'md', className }: EmptyStateProps) {
  return (
    <div className={cx('ui-empty', className)} data-size={size} role={tone === 'danger' ? 'alert' : undefined}>
      <Tile icon={icon} tone={tone} size={size === 'sm' ? 'md' : 'lg'} />
      <p className="ui-empty-title">{title}</p>
      {children ? <div className="ui-empty-text">{children}</div> : null}
      {action ? <div className="ui-empty-action">{action}</div> : null}
    </div>
  );
}
