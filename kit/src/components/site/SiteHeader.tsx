import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { cx } from '../../lib/cx';
import { IconButton } from '../Button';
import './site.css';

export type SiteLink = { label: string; href: string; current?: boolean };

export type SiteHeaderProps = {
  brand: ReactNode;
  links: SiteLink[];
  /** Buttons at the end. On a narrow screen they move into the menu. */
  actions?: ReactNode;
  /** `page` stays in view while the page scrolls; `backdrop` lies over a Hero, in white. */
  tone?: 'page' | 'backdrop';
  className?: string;
};

/** The head of a website. On a narrow screen the links are behind a menu button. */
export function SiteHeader({ brand, links, actions, tone = 'page', className }: SiteHeaderProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    const onPress = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPress);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPress);
    };
  }, [open]);
  return (
    <header ref={root} className={cx('ui-site-header', className)} data-tone={tone} data-open={open ? '' : undefined}>
      <div className="ui-site-wrap ui-site-header-in">
        <div className="ui-site-brand">{brand}</div>
        <div className="ui-site-menu" id={id}>
          <nav aria-label="Website">
            <ul>
              {links.map((link) => (
                <li key={link.label}>
                  <a className="ui-site-link" href={link.href} aria-current={link.current ? 'page' : undefined} onClick={() => setOpen(false)}>
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          {actions ? <div className="ui-site-actions">{actions}</div> : null}
        </div>
        <IconButton ref={button} className="ui-site-toggle" icon={open ? 'close' : 'menu'} label={open ? 'Close the menu' : 'Open the menu'} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} />
      </div>
    </header>
  );
}
