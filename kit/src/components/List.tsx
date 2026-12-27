import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../lib/cx';
import './display.css';

const titleOf = (value: ReactNode) => (typeof value === 'string' ? value : undefined);

export type ListProps = HTMLAttributes<HTMLUListElement> & {
  /** Lines between the rows. */
  divided?: boolean;
  /** Space at the sides of each row, for a list that fills a card. */
  inset?: boolean;
};

/** Rows of things: people, files, settings. */
export function List({ divided = true, inset = false, className, ...rest }: ListProps) {
  return <ul {...rest} className={cx('ui-list', className)} data-divided={divided ? '' : undefined} data-inset={inset ? '' : undefined} />;
}

export type ListRowProps = Omit<HTMLAttributes<HTMLLIElement>, 'title' | 'onClick'> & {
  title: ReactNode;
  description?: ReactNode;
  /** An avatar, a tile, a checkbox. */
  leading?: ReactNode;
  /** A figure, a badge, a control. It stays usable when the row itself is a link or a button. */
  trailing?: ReactNode;
  href?: string;
  onClick?: () => void;
  selected?: boolean;
};

/** One row. With `href` or `onClick` the whole row can be pressed, and its title is the control's name. */
export function ListRow({ title, description, leading, trailing, href, onClick, selected = false, className, ...rest }: ListRowProps) {
  const text = titleOf(title);
  return (
    <li {...rest} className={cx('ui-list-row', className)} data-interactive={href || onClick ? '' : undefined} data-selected={selected ? '' : undefined}>
      {leading ? <span className="ui-list-leading">{leading}</span> : null}
      <span className="ui-list-text">
        {href ? (
          <a className="ui-list-title" href={href} onClick={onClick} title={text} aria-current={selected || undefined}>
            {title}
          </a>
        ) : onClick ? (
          <button type="button" className="ui-list-title" onClick={onClick} title={text} aria-pressed={selected || undefined}>
            {title}
          </button>
        ) : (
          <span className="ui-list-title" title={text}>
            {title}
          </span>
        )}
        {description ? (
          <span className="ui-list-description" title={titleOf(description)}>
            {description}
          </span>
        ) : null}
      </span>
      {trailing ? <span className="ui-list-trailing">{trailing}</span> : null}
    </li>
  );
}

export type DescriptionListProps = {
  items: Array<{ term: string; value: ReactNode }>;
  /** `rows` puts the value beside its term, `stacked` under it. */
  layout?: 'rows' | 'stacked';
  className?: string;
};

/** Facts about one thing: a term and its value. A value that is missing shows as a dash. */
export function DescriptionList({ items, layout = 'rows', className }: DescriptionListProps) {
  return (
    <dl className={cx('ui-facts', className)} data-layout={layout}>
      {items.map((item) => (
        <div className="ui-facts-item" key={item.term}>
          <dt className="ui-facts-term">{item.term}</dt>
          <dd className="ui-facts-value">{item.value === null || item.value === undefined || item.value === '' ? '–' : item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
