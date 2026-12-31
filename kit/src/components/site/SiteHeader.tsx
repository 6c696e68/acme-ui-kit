import { useEffect, useId, useRef, useState, type CSSProperties, type FocusEvent as ReactFocusEvent, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { cx } from '../../lib/cx';
import { useMediaQuery } from '../../lib/useMediaQuery';
import { IconButton } from '../Button';
import { Icon, type IconName } from '../Icon';
import { FloatingPanel } from '../Popover';
import './site.css';
import './site-menu.css';

/** Below this width SiteHeader swaps its inline links for the mobile menu. */
export const SITE_WIDE_QUERY = '(min-width: 56.25em)';

/** One link inside a menu panel or its disclosure. */
export type SiteMenuLink = {
  label: string;
  href: string;
  /** A short line under the label. */
  note?: string;
  icon?: IconName;
  current?: boolean;
};

/** A column of links in a menu panel, with an optional title above them. */
export type SiteMenuGroup = {
  title?: string;
  links: SiteMenuLink[];
};

export type SiteLink = {
  label: string;
  href: string;
  current?: boolean;
  /** Groups of links shown in a panel on a wide screen and below the item in the mobile menu. An empty menu leaves a plain link. */
  menu?: SiteMenuGroup[];
  /** A link at the foot of the panel. */
  foot?: SiteMenuLink;
};

export type SiteHeaderProps = {
  brand: ReactNode;
  links: SiteLink[];
  /** Buttons at the end. On a narrow screen they move into the menu. */
  actions?: ReactNode;
  /** `page` stays in view while the page scrolls; `backdrop` lies over a Hero, in white. */
  tone?: 'page' | 'backdrop';
  className?: string;
};

const menuGroups = (link: SiteLink): SiteMenuGroup[] => (link.menu ?? []).filter((group) => group.links.length > 0);
const hasMenu = (link: SiteLink): link is SiteLink & { menu: SiteMenuGroup[] } => menuGroups(link).length > 0;
const menuHoldsCurrent = (link: SiteLink) => Boolean(link.menu?.some((group) => group.links.some((item) => item.current))) || Boolean(link.foot?.current);
const shownCurrent = (link: SiteLink) => Boolean(link.current) || menuHoldsCurrent(link);
const initialGroups = (links: SiteLink[]) => Object.fromEntries(links.map((link, index) => [index, hasMenu(link) && shownCurrent(link)]));

const panelLink = (item: SiteMenuLink, onChoose: () => void, className: string, iconClass: string) => (
  <a className={className} href={item.href} aria-current={item.current ? 'page' : undefined} onClick={onChoose}>
    {item.icon ? <Icon name={item.icon} className={iconClass} /> : null}
    <span className="ui-site-panel-text">
      <span className="ui-site-panel-label">{item.label}</span>
      {item.note ? <span className="ui-site-panel-note">{item.note}</span> : null}
    </span>
  </a>
);

type DesktopMenuItemProps = {
  link: SiteLink & { menu: SiteMenuGroup[] };
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** A top-level item of a wide header: a button that opens its panel of links, or closes it. */
function DesktopMenuItem({ link, open, onOpenChange }: DesktopMenuItemProps) {
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const panelId = `${useId()}-panel`;
  const change = useRef(onOpenChange);
  change.current = onOpenChange;
  const current = shownCurrent(link);
  const groups = menuGroups(link);

  const onBlur = (event: ReactFocusEvent<HTMLElement>) => {
    if (!open) return;
    const next = event.relatedTarget as Node | null;
    if (!next) return;
    if (panel.current?.contains(next) || button.current?.contains(next)) return;
    change.current(false);
  };

  const onDismiss = () => {
    change.current(false);
    button.current?.focus({ preventScroll: true });
  };

  const onTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'Tab' || !open) return;
    if (event.shiftKey) {
      change.current(false);
      return;
    }
    const first = panel.current?.querySelector<HTMLElement>('a[href]');
    if (!first) {
      change.current(false);
      return;
    }
    event.preventDefault();
    first.focus({ preventScroll: true });
  };

  const onPanelKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab') return;
    const links = Array.from(panel.current?.querySelectorAll<HTMLElement>('a[href]') ?? []);
    const active = document.activeElement as HTMLElement | null;
    if (event.shiftKey && (!active || active === links[0])) {
      event.preventDefault();
      change.current(false);
      button.current?.focus({ preventScroll: true });
    } else if (!event.shiftKey && links.length > 0 && active === links[links.length - 1]) {
      change.current(false);
      button.current?.focus({ preventScroll: true });
    }
  };

  return (
    <>
      <button
        ref={button}
        type="button"
        className="ui-site-link ui-site-link-button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-current={current ? 'page' : undefined}
        onClick={() => {
          button.current?.focus({ preventScroll: true });
          change.current(!open);
        }}
        onKeyDown={onTriggerKeyDown}
        onBlur={onBlur}
      >
        {link.label}
        <Icon name="chevron-down" className="ui-site-link-arrow" />
      </button>
      <FloatingPanel
        open={open}
        anchor={button}
        onDismiss={onDismiss}
        placement="bottom-start"
        offset={8}
        panelRef={panel}
        id={panelId}
        className="ui-site-panel"
        onKeyDown={onPanelKeyDown}
        onBlur={onBlur}
      >
        <nav aria-label={link.label}>
          <div className="ui-site-panel-groups" data-columns={groups.length} style={{ '--_columns': groups.length } as CSSProperties}>
            {groups.map((group, index) => (
              <div className="ui-site-panel-group" key={`${group.title ?? 'group'}-${index}`}>
                {group.title ? <p className="ui-site-panel-title">{group.title}</p> : null}
                <ul className="ui-site-panel-list">
                  {group.links.map((item, at) => (
                    <li key={`${item.href}-${item.label}-${at}`}>{panelLink(item, () => change.current(false), 'ui-site-panel-link', 'ui-site-panel-icon')}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {link.foot ? <div className="ui-site-panel-foot-wrap">{panelLink(link.foot, () => change.current(false), 'ui-site-panel-foot', 'ui-site-panel-icon')}</div> : null}
        </nav>
      </FloatingPanel>
    </>
  );
}

type MobileMenuItemProps = {
  link: SiteLink & { menu: SiteMenuGroup[] };
  open: boolean;
  onToggle: () => void;
  onNavigate: () => void;
};

/** A top-level item of the mobile menu: a disclosure with its groups below when it has a menu. */
function MobileMenuItem({ link, open, onToggle, onNavigate }: MobileMenuItemProps) {
  const panelId = `${useId()}-panel`;
  const current = shownCurrent(link);
  const groups = menuGroups(link);
  return (
    <>
      <button
        type="button"
        className="ui-site-link ui-site-link-button ui-site-disclosure-button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-current={current ? 'page' : undefined}
        onClick={onToggle}
      >
        {link.label}
        <Icon name="chevron-down" className="ui-site-link-arrow" />
      </button>
      <div className="ui-site-disclosure-panel" id={panelId} hidden={!open}>
        {groups.map((group, index) => (
          <div className="ui-site-disclosure-group" key={`${group.title ?? 'group'}-${index}`}>
            {group.title ? <p className="ui-site-disclosure-title">{group.title}</p> : null}
            <ul className="ui-site-disclosure-list">
              {group.links.map((item, at) => (
                <li key={`${item.href}-${item.label}-${at}`}>
                  {panelLink(item, onNavigate, 'ui-site-link ui-site-disclosure-link', 'ui-site-disclosure-icon')}
                </li>
              ))}
            </ul>
          </div>
        ))}
        {link.foot ? panelLink(link.foot, onNavigate, 'ui-site-link ui-site-disclosure-link ui-site-disclosure-foot', 'ui-site-disclosure-icon') : null}
      </div>
    </>
  );
}

/** The head of a website. On a narrow screen the links are behind a menu button. */
export function SiteHeader({ brand, links, actions, tone = 'page', className }: SiteHeaderProps) {
  const [open, setOpen] = useState(false);
  const wide = useMediaQuery(SITE_WIDE_QUERY);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [openGroups, setOpenGroups] = useState<Record<number, boolean>>(() => initialGroups(links));
  const latestLinks = useRef(links);
  latestLinks.current = links;
  const root = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    setOpenMenu(null);
  }, [wide]);

  useEffect(() => {
    if (open) setOpenGroups(initialGroups(latestLinks.current));
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: globalThis.KeyboardEvent) => {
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

  const navigate = () => setOpen(false);

  return (
    <header ref={root} className={cx('ui-site-header', className)} data-tone={tone} data-open={open ? '' : undefined}>
      <div className="ui-site-wrap ui-site-header-in">
        <div className="ui-site-brand">{brand}</div>
        <div className="ui-site-menu" id={id}>
          <nav aria-label="Website">
            <ul>
              {links.map((link, index) => {
                const key = `${link.label}-${index}`;
                return (
                  <li key={key}>
                    {hasMenu(link) ? (
                      wide ? (
                        <DesktopMenuItem link={link} open={openMenu === key} onOpenChange={(next) => setOpenMenu(next ? key : null)} />
                      ) : (
                        <MobileMenuItem
                          link={link}
                          open={Boolean(openGroups[index])}
                          onToggle={() => setOpenGroups((groups) => ({ ...groups, [index]: !groups[index] }))}
                          onNavigate={navigate}
                        />
                      )
                    ) : (
                      <a className="ui-site-link" href={link.href} aria-current={link.current ? 'page' : undefined} onClick={() => setOpen(false)}>
                        {link.label}
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>
          {actions ? <div className="ui-site-actions">{actions}</div> : null}
        </div>
        <IconButton ref={button} className="ui-site-toggle" icon={open ? 'close' : 'menu'} label={open ? 'Close the menu' : 'Open the menu'} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} />
      </div>
    </header>
  );
}
