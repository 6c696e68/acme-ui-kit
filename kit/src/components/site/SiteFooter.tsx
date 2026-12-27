import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';
import { Text } from '../Primitives';
import type { SiteLink } from './SiteHeader';
import './site.css';

export type SiteFooterProps = {
  brand: ReactNode;
  note?: ReactNode;
  groups: Array<{ title: string; links: SiteLink[] }>;
  /** The line at the very end. */
  legal: ReactNode;
  className?: string;
};

export function SiteFooter({ brand, note, groups, legal, className }: SiteFooterProps) {
  return (
    <footer className={cx('ui-site-footer', className)}>
      <div className="ui-site-wrap">
        <div className="ui-site-footer-in">
          <div className="ui-site-footer-brand">
            <div className="ui-site-brand">{brand}</div>
            {note ? (
              <Text size="small" tone="muted">
                {note}
              </Text>
            ) : null}
          </div>
          {groups.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <p>{group.title}</p>
              <ul>
                {group.links.map((link) => (
                  <li key={link.label}>
                    <a href={link.href}>{link.label}</a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <Text size="small" tone="muted" className="ui-site-legal">
          {legal}
        </Text>
      </div>
    </footer>
  );
}
