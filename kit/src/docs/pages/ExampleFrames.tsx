import type { ReactNode } from 'react';
import { AppearancePanel } from '../../components/AppearancePanel';
import { IconButton } from '../../components/Button';
import { Popover } from '../../components/Popover';
import { SiteFooter } from '../../components/site/SiteFooter';
import { SiteHeader } from '../../components/site/SiteHeader';
import { profile } from '../../demo/account';
import { AppFrame, type NavGroup } from '../../templates/AppFrame';
import type { PageStateProps } from '../../templates/PageState';
import '../../templates/templates.css';
import { APP_NAV } from '../demoNav';
import { exampleNav, type ExampleEntry } from '../exampleNav';
import { routeHref, useRouteQuery } from '../router';

const segment = (path: string): string => path.slice(path.lastIndexOf('/') + 1);
const inGroup = (group: ExampleEntry['group']) => exampleNav.filter((entry) => entry.group === group);

const admin = inGroup('Admin pages');
const ADMIN_NAV: NavGroup[] = [...APP_NAV, { label: 'Shop floor', items: admin.map(({ path, title, icon }) => ({ id: segment(path), label: title, icon, href: routeHref(path) })) }];

// The website screens list the tea shop first; the four messaging pages after it use the frame of the website.
const shop = inGroup('Website').slice(0, 7);

/** The frame of the example screens behind the counter. */
export function ExampleAdmin({ current, children }: { current: string; children: ReactNode }) {
  return (
    <AppFrame
      nav={ADMIN_NAV}
      current={current}
      title={admin.find((entry) => segment(entry.path) === current)?.title ?? ''}
      person={profile.name}
      actions={
        <Popover label="Appearance" placement="bottom-end" trigger={<IconButton icon="palette" label="Appearance" />}>
          <AppearancePanel />
        </Popover>
      }
    >
      {children}
    </AppFrame>
  );
}

/** The frame of the example tea shop. */
export function ExampleShop({ current, children }: { current: string; children: ReactNode }) {
  const links = shop.map((entry) => ({ label: entry.title, href: routeHref(entry.path), current: segment(entry.path) === current }));
  const footer = (entries: typeof links) => entries.map(({ label, href }) => ({ label, href }));
  return (
    <div className="ui-site">
      <SiteHeader brand="Acme" links={links} />
      <main>{children}</main>
      <SiteFooter
        brand="Acme"
        groups={[
          { title: 'Shop', links: footer(links.slice(0, 3)) },
          { title: 'Explore', links: footer(links.slice(3)) },
        ]}
        legal="Example shop"
      />
    </div>
  );
}

// Only the state leaves the address: what else it names, such as the id of an item, stays.
function retry(): void {
  const { hash } = window.location;
  const mark = hash.indexOf('?');
  if (mark < 0) return;
  const params = new URLSearchParams(hash.slice(mark + 1));
  params.delete('state');
  const rest = params.toString();
  window.location.hash = rest ? `${hash.slice(0, mark)}?${rest}` : hash.slice(0, mark);
}

/** The state an example screen is asked to show, by `?state=` in its address. */
export function useExampleState(message: string): PageStateProps & { empty: boolean; denied: boolean } {
  const state = useRouteQuery('state');
  return { loading: state === 'loading', error: state === 'error' ? message : null, onRetry: retry, empty: state === 'empty', denied: state === 'denied' };
}
