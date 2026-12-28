import type { ReactNode } from 'react';
import { Button } from '../components/Button';
import { Tile } from '../components/Primitives';
import { SiteFooter } from '../components/site/SiteFooter';
import { SiteHeader } from '../components/site/SiteHeader';
import './templates.css';

/** Where the pages of the website are. */
export type SiteLinks = { home: string; pricing: string; blog: string; login: string; register: string; article: (slug: string) => string };
export type SitePage = 'home' | 'pricing' | 'blog';

const brand = (
  <>
    <Tile icon="mark" tone="accent" />
    <span>Acme</span>
  </>
);

export function SiteHead({ links, current, tone = 'page' }: { links: SiteLinks; current: SitePage; tone?: 'page' | 'backdrop' }) {
  const over = tone === 'backdrop';
  return (
    <SiteHeader
      tone={tone}
      brand={brand}
      links={[
        { label: 'Product', href: links.home, current: current === 'home' },
        { label: 'Pricing', href: links.pricing, current: current === 'pricing' },
        { label: 'Blog', href: links.blog, current: current === 'blog' },
      ]}
      actions={
        <>
          <Button variant={over ? 'glass' : 'ghost'} href={links.login}>
            Sign in
          </Button>
          <Button variant={over ? 'light' : 'secondary'} href={links.register}>
            Start free
          </Button>
        </>
      }
    />
  );
}

/** The page of a website: its head, the content and its foot. */
export function SiteFrame({ links, head, children }: { links: SiteLinks; /** Leave it out when a Hero carries the head. */ head?: ReactNode; children: ReactNode }) {
  return (
    <div className="ui-site">
      {head}
      <main>{children}</main>
      <SiteFooter
        brand={brand}
        note="Conversations that stay yours."
        groups={[
          {
            title: 'Acme',
            links: [
              { label: 'Product', href: links.home },
              { label: 'Pricing', href: links.pricing },
              { label: 'Blog', href: links.blog },
            ],
          },
          {
            title: 'Account',
            links: [
              { label: 'Sign in', href: links.login },
              { label: 'Create an account', href: links.register },
            ],
          },
        ]}
        legal={`© ${new Date().getFullYear()} Acme`}
      />
    </div>
  );
}
