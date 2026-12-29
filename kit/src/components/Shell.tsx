import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { cx } from '../lib/cx';
import { useDismiss } from '../lib/useDismiss';
import { useFocusTrap } from '../lib/useFocusTrap';
import { usePill } from '../lib/usePill';
import { useMediaQuery } from '../lib/useMediaQuery';
import { useScrollLock } from '../lib/useScrollLock';
import { IconButton } from './Button';
import { Icon, type IconName } from './Icon';
import './shell.css';

type ShellContext = { open: boolean; setOpen: (open: boolean) => void; compact: boolean };

const Context = createContext<ShellContext>({ open: false, setOpen: () => {}, compact: false });

/** The state of the shell: whether the screen is narrow, and whether the sidebar is open over the page. */
export const useShell = (): ShellContext => useContext(Context);

/** Below this width the sidebar leaves the layout and slides in over the page. */
export const SHELL_COMPACT_QUERY = '(max-width: 56.1875em)';

export type AppShellProps = {
  sidebar: ReactNode;
  topbar?: ReactNode;
  children: ReactNode;
  /** The content touches the edges (a map, a board, a chat). */
  flush?: boolean;
  className?: string;
};

/** The frame of an app: a sidebar, a top bar that stays in view, and the page. */
export function AppShell({ sidebar, topbar, children, flush, className }: AppShellProps) {
  const compact = useMediaQuery(SHELL_COMPACT_QUERY);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!compact) setOpen(false);
  }, [compact]);

  useDismiss(open, () => setOpen(false), [], { outside: false });

  // A new page under an open sidebar must not stay locked: Back and a change of address close it.
  useEffect(() => {
    if (!open) return undefined;
    const close = () => setOpen(false);
    window.addEventListener('popstate', close);
    window.addEventListener('hashchange', close);
    return () => {
      window.removeEventListener('popstate', close);
      window.removeEventListener('hashchange', close);
    };
  }, [open]);

  const value = useMemo(() => ({ open, setOpen, compact }), [open, compact]);

  return (
    <Context.Provider value={value}>
      <div className={cx('ui-shell', className)} data-sidebar-open={open ? '' : undefined}>
        <div className="ui-shell-scrim" onClick={() => setOpen(false)} aria-hidden="true" />
        {sidebar}
        <div className="ui-shell-main">
          {topbar}
          <main className="ui-shell-content" data-flush={flush ? '' : undefined}>
            {children}
          </main>
        </div>
      </div>
    </Context.Provider>
  );
}

export type SidebarProps = { label: string; header?: ReactNode; footer?: ReactNode; children: ReactNode; className?: string };

/** The navigation of an app. A pill slides to the item marked `current`. */
export function Sidebar({ label, header, footer, children, className }: SidebarProps) {
  const { open, setOpen, compact } = useShell();
  const over = compact && open;
  const panel = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const { rect: selection, ready } = usePill(body, '[aria-current="page"]');
  // Over the page it behaves like a Drawer.
  useFocusTrap(panel, over);
  useScrollLock(over);

  // Any link in the panel leaves the page, and a router that pushes history raises no event for it.
  const leave = (event: MouseEvent) => {
    if ((event.target as Element).closest('a[href]')) setOpen(false);
  };

  return (
    <nav ref={panel} className={cx('ui-sidebar', className)} aria-label={label} tabIndex={over ? -1 : undefined} inert={compact && !open ? true : undefined} onClick={leave}>
      {header ? <div className="ui-sidebar-header">{header}</div> : null}
      <div className="ui-sidebar-body" ref={body}>
        {selection ? (
          <span
            className="ui-sidebar-selection"
            data-ready={ready ? '' : undefined}
            style={{ transform: `translateY(${selection.top}px)`, height: selection.height }}
            aria-hidden="true"
          />
        ) : null}
        {children}
      </div>
      {footer ? <div className="ui-sidebar-footer">{footer}</div> : null}
    </nav>
  );
}

export type SidebarGroupProps = { label?: string; children: ReactNode };

/** A titled set of sidebar items. */
export function SidebarGroup({ label, children }: SidebarGroupProps) {
  return (
    <div className="ui-sidebar-group" role="group" aria-label={label}>
      {label ? (
        <div className="ui-sidebar-group-label" aria-hidden="true">
          {label}
        </div>
      ) : null}
      <ul>{children}</ul>
    </div>
  );
}

export type SidebarItemProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'children'> & {
  icon?: IconName;
  /** This item is the page on screen. */
  current?: boolean;
  /** A count or a short note at the end of the row. */
  end?: ReactNode;
  children: ReactNode;
};

/** One destination in the sidebar. Choosing it closes the sidebar on narrow screens. */
export function SidebarItem({ icon, current, end, children, className, onClick, href, ...rest }: SidebarItemProps) {
  const { setOpen } = useShell();
  const choose = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    setOpen(false);
  };
  return (
    <li>
      <a className={cx('ui-sidebar-item', className)} href={href} aria-current={current ? 'page' : undefined} onClick={choose} {...rest}>
        {icon ? <Icon name={icon} /> : null}
        <span className="ui-sidebar-item-label">{children}</span>
        {end !== undefined && end !== null ? <span className="ui-sidebar-item-end">{end}</span> : null}
      </a>
    </li>
  );
}

export type TopbarProps = { title?: ReactNode; start?: ReactNode; end?: ReactNode; className?: string };

/** The bar above the page. On narrow screens it shows the button that opens the sidebar. */
export function Topbar({ title, start, end, className }: TopbarProps) {
  const { open, setOpen } = useShell();
  return (
    <header className={cx('ui-topbar', className)}>
      <div className="ui-topbar-start">
        <IconButton className="ui-topbar-menu" icon="menu" label="Open navigation" aria-expanded={open} onClick={() => setOpen(!open)} />
        {title ? <div className="ui-topbar-title">{title}</div> : null}
        {start}
      </div>
      {end ? <div className="ui-topbar-end">{end}</div> : null}
    </header>
  );
}

export type PageHeaderProps = { title: ReactNode; note?: ReactNode; before?: ReactNode; actions?: ReactNode; className?: string };

/** The title of a page, a line about it, and its main actions. `before` holds a breadcrumb. */
export function PageHeader({ title, note, before, actions, className }: PageHeaderProps) {
  return (
    <div className={cx('ui-page-header', className)}>
      <div className="ui-page-header-text">
        {before}
        <h1 className="ui-page-header-title">{title}</h1>
        {note ? <p className="ui-page-header-note">{note}</p> : null}
      </div>
      {actions ? <div className="ui-page-header-actions">{actions}</div> : null}
    </div>
  );
}
