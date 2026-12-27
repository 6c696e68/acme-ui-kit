import { Icon } from './Icon';
import { cx } from '../lib/cx';
import './nav.css';

export type Crumb = { label: string; href?: string };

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
              {last || !item.href ? (
                <span className="ui-crumb" aria-current={last ? 'page' : undefined} title={item.label}>
                  {item.label}
                </span>
              ) : (
                <a className="ui-crumb" href={item.href} title={item.label}>
                  {item.label}
                </a>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
