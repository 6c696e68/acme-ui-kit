import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../lib/cx';
import { formatPercent } from '../lib/format';
import { Icon, type IconName } from './Icon';
import { Surface, Tile } from './Primitives';
import './display.css';

const titleOf = (value: ReactNode) => (typeof value === 'string' ? value : undefined);

export type CardProps = Omit<HTMLAttributes<HTMLElement>, 'title'> & {
  title?: ReactNode;
  description?: ReactNode;
  icon?: IconName;
  /** Controls at the end of the head: a button, a menu, a segmented control. */
  action?: ReactNode;
  footer?: ReactNode;
  /** The content touches the edges: a table, a list, a chart. */
  flush?: boolean;
  /** The level of the title in the outline of the page. */
  level?: 2 | 3 | 4;
};

/** A bordered area with a head, content and a foot; each part is optional. */
export function Card({ title, description, icon, action, footer, flush = false, level = 3, className, children, ...rest }: CardProps) {
  const Heading = `h${level}` as const;
  return (
    <Surface as="section" {...rest} className={cx('ui-card', className)}>
      {title || description || action ? (
        <header className="ui-card-head">
          {icon ? <Tile icon={icon} size="sm" tone="soft" /> : null}
          <div className="ui-card-heading">
            {title ? (
              <Heading className="ui-card-title" title={titleOf(title)}>
                {title}
              </Heading>
            ) : null}
            {description ? <p className="ui-card-description">{description}</p> : null}
          </div>
          {action ? <div className="ui-card-action">{action}</div> : null}
        </header>
      ) : null}
      {children !== undefined && children !== null ? (
        <div className="ui-card-body" data-flush={flush ? '' : undefined}>
          {children}
        </div>
      ) : null}
      {footer ? <footer className="ui-card-foot">{footer}</footer> : null}
    </Surface>
  );
}

export type DeltaProps = {
  /** The change as a ratio: 0.12 is 12% more. */
  value: number;
  /** Less is better: refunds, response time. */
  invert?: boolean;
  className?: string;
};

/** A change against an earlier period: an arrow, the size, and a colour for better or worse. */
export function Delta({ value, invert = false, className }: DeltaProps) {
  const flat = !Number.isFinite(value) || Math.abs(value) < 0.0005;
  const better = value > 0 !== invert;
  return (
    <span className={cx('ui-delta', className)} data-tone={flat ? 'neutral' : better ? 'positive' : 'danger'}>
      <Icon name={flat ? 'minus' : value > 0 ? 'trend-up' : 'trend-down'} />
      <span className="ui-hidden">{flat ? 'No change' : value > 0 ? 'Up' : 'Down'} </span>
      {formatPercent(flat ? 0 : Math.abs(value))}
    </span>
  );
}

export type StatTileProps = {
  label: string;
  value: ReactNode;
  /** The change as a ratio; 0 shows as no change, leaving it out shows nothing. */
  delta?: number;
  /** Less is better. */
  invert?: boolean;
  /** What the change is measured against: "vs last week". */
  note?: ReactNode;
  icon?: IconName;
  /** A small chart under the figure. */
  children?: ReactNode;
  className?: string;
};

/** One figure with its name and how it changed. */
export function StatTile({ label, value, delta, invert, note, icon, children, className }: StatTileProps) {
  return (
    <Surface className={cx('ui-stat', className)}>
      <div className="ui-stat-head">
        <span className="ui-stat-label" title={label}>
          {label}
        </span>
        {icon ? <Icon name={icon} /> : null}
      </div>
      <div className="ui-stat-value" title={titleOf(value)}>
        {value}
      </div>
      {delta !== undefined || note ? (
        <div className="ui-stat-foot">
          {delta !== undefined ? <Delta value={delta} invert={invert} /> : null}
          {note ? <span className="ui-stat-note">{note}</span> : null}
        </div>
      ) : null}
      {children ? <div className="ui-stat-chart">{children}</div> : null}
    </Surface>
  );
}
