import type { ReactNode } from 'react';
import { Avatar } from '../components/Avatar';
import type { IconName } from '../components/Icon';
import { Tile } from '../components/Primitives';
import { AppShell, Sidebar, SidebarGroup, SidebarItem, Topbar } from '../components/Shell';
import './templates.css';
import './admin.css';
import './app.css';

export type NavEntry = { id: string; label: string; icon: IconName; href: string; count?: number };
export type NavGroup = { label?: string; items: NavEntry[] };

export type AppFrameProps = {
  nav: NavGroup[];
  /** The id of the entry on screen. */
  current: string;
  title: string;
  /** Who is signed in. */
  person: string;
  /** Controls of the top bar, before the picture. */
  actions?: ReactNode;
  flush?: boolean;
  children: ReactNode;
};

/** The frame the app templates share: the navigation, the top bar and the page. */
export function AppFrame({ nav, current, title, person, actions, flush, children }: AppFrameProps) {
  return (
    <AppShell
      flush={flush}
      sidebar={
        <Sidebar
          label="Main"
          header={
            <div className="ui-auth-brand">
              <Tile icon="mark" tone="accent" />
              <b>Acme</b>
            </div>
          }
        >
          {nav.map((group, index) => (
            <SidebarGroup key={group.label ?? index} label={group.label}>
              {group.items.map((item) => (
                <SidebarItem key={item.id} icon={item.icon} href={item.href} current={item.id === current} end={item.count || undefined}>
                  {item.label}
                </SidebarItem>
              ))}
            </SidebarGroup>
          ))}
        </Sidebar>
      }
      topbar={
        <Topbar
          title={title}
          end={
            <>
              {actions}
              <Avatar name={person} size="sm" />
            </>
          }
        />
      }
    >
      {children}
    </AppShell>
  );
}
