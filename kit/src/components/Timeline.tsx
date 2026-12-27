import type { ReactNode } from 'react';
import { cx } from '../lib/cx';
import { Icon, type IconName } from './Icon';
import './rich.css';

export type TimelineItem = {
  id: string;
  title: ReactNode;
  /** When it happened, already written out. */
  time?: string;
  icon?: IconName;
  tone?: 'neutral' | 'accent' | 'positive' | 'warning' | 'danger';
  /** Has not happened yet. */
  pending?: boolean;
  children?: ReactNode;
};

/** What happened to one thing, in order. */
export function Timeline({ items, label, className }: { items: TimelineItem[]; label: string; className?: string }) {
  return (
    <ol className={cx('ui-timeline', className)} aria-label={label}>
      {items.map((item) => (
        <li key={item.id} className="ui-timeline-item" data-tone={item.tone ?? 'neutral'} data-pending={item.pending ? '' : undefined}>
          <span className="ui-timeline-mark" data-icon={item.icon ? '' : undefined} aria-hidden="true">
            {item.icon ? <Icon name={item.icon} /> : null}
          </span>
          <div className="ui-timeline-body">
            <div className="ui-timeline-head">
              <span className="ui-timeline-title">{item.title}</span>
              {item.time ? <span className="ui-timeline-time">{item.time}</span> : null}
            </div>
            {item.children ? <div className="ui-timeline-more">{item.children}</div> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
