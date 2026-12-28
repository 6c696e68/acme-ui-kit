import { Icon } from './Icon';
import { cx } from '../lib/cx';
import './nav.css';

export type Crumb = {
  label: string;
  href?: string;
  /** Runs when the entry is chosen; an entry without href is a button. */
  onClick?: () => void;
};

/** Where this page is. The last entry is the page itself and is not a link. */
export function Breadcrumb({ items, className }: { items: Crumb[]; className?: string }) {
  return (
    <nav className={cx('ui-crumbs', className)} aria-label="Breadcrumb">
      <ol>
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={`${index}-${item.label}`}>
              {index > 0 ? <Icon name="chevron" /> : null}
              {last ? (
                <span className="ui-crumb" aria-current="page" title={item.label}>
                  {item.label}
                </span>
              ) : item.href ? (
                <a className="ui-crumb" href={item.href} title={item.label}>
                  {item.label}
                </a>
              ) : item.onClick ? (
                <button type="button" className="ui-crumb" title={item.label} onClick={item.onClick}>
                  {item.label}
                </button>
              ) : (
                <span className="ui-crumb" title={item.label}>
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
