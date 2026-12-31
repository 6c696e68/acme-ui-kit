import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, createEvent, fireEvent, render, screen, within } from '@testing-library/react';
import { plans, posts } from '../../demo/site';
import { BlogIndex } from '../../templates/Blog';
import { AnnouncementBar, CookieBar } from './Bars';
import { Newsletter } from './Closing';
import { bestSaving, PricingTable } from './Pricing';
import { SITE_WIDE_QUERY, SiteHeader, type SiteLink } from './SiteHeader';

const LINKS = { home: '#h', pricing: '#p', blog: '#b', login: '#l', register: '#r', article: (slug: string) => `#${slug}` };

describe('PricingTable', () => {
  const table = () => render(<PricingTable plans={plans.map((plan) => ({ ...plan, action: (billing) => <a href="#x">{`${plan.name} ${billing}`}</a> }))} />);

  it('switches between the monthly and the yearly price, and tells the action which', () => {
    table();
    expect(screen.getByText('$4.80')).toBeTruthy();
    expect(screen.getByText('$57.60 paid once a year')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Team yearly' })).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Monthly' }));
    expect(screen.getByText('$6')).toBeTruthy();
    expect(screen.queryByText(/paid once a year/)).toBeNull();
    expect(screen.getByRole('link', { name: 'Team monthly' })).toBeTruthy();
  });

  it('marks one plan, and names the saving without rounding it up', () => {
    table();
    expect(screen.getAllByText('Most chosen')).toHaveLength(1);
    expect(screen.getByText('Yearly saves up to 20%')).toBeTruthy();
    expect(bestSaving([{ monthly: 0, yearly: 0 }])).toBe(0);
    expect(bestSaving([{ monthly: 1000, yearly: 834 }])).toBe(16);
  });
});

describe('Newsletter', () => {
  it('refuses a wrong address with a linked error, then thanks', async () => {
    const onSubmit = vi.fn();
    render(<Newsletter onSubmit={onSubmit} />);
    const field = screen.getByLabelText('Your email');
    fireEvent.change(field, { target: { value: 'maya@' } });
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe' }));
    const error = screen.getByText('This does not look like an email address.');
    expect(field.getAttribute('aria-describedby')?.split(' ').some((id) => document.getElementById(id)?.contains(error))).toBe(true);
    fireEvent.change(field, { target: { value: 'maya@example.com' } });
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Subscribe' })));
    expect(onSubmit).toHaveBeenCalledWith({ email: 'maya@example.com' });
    expect(screen.getByText('You are on the list')).toBeTruthy();
  });
});

describe('SiteHeader', () => {
  it('opens and closes its menu, also with Escape', () => {
    render(<SiteHeader brand="Acme" links={[{ label: 'Pricing', href: '#p' }]} />);
    const button = screen.getByRole('button', { name: 'Open the menu' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(document.getElementById(button.getAttribute('aria-controls') ?? '')).toBeTruthy();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(button);
  });
});

describe('SiteHeader menus', () => {
  const originalMatchMedia = window.matchMedia;
  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  /** Draws at a width and can move to the other one; `wide` controls the query SiteHeader reads. */
  const atWidth = (wide: boolean) => {
    let matches = wide;
    const listeners = new Set<() => void>();
    window.matchMedia = ((query: string) => ({
      get matches() {
        return query === SITE_WIDE_QUERY && matches;
      },
      media: query,
      addEventListener: (_: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    })) as unknown as typeof window.matchMedia;
    return {
      resize: (next: boolean) =>
        act(() => {
          matches = next;
          for (const listener of listeners) listener();
        }),
    };
  };

  const links = (currentInMenu = false): SiteLink[] => [
    {
      label: 'Product',
      href: '#product',
      menu: [
        {
          title: 'Product',
          links: [
            { label: 'Inbox', href: '#inbox', note: 'Every message in one place', icon: 'chat', current: currentInMenu },
            { label: 'Guides', href: '#guides' },
          ],
        },
        {
          title: 'More',
          links: [
            { label: 'Teams', href: '#teams' },
            { label: 'Status', href: '#status' },
          ],
        },
      ],
      foot: { label: 'All features', href: '#all' },
    },
    {
      label: 'Pricing',
      href: '#pricing',
      menu: [{ links: [{ label: 'Home', href: '#home' }, { label: 'Studio', href: '#studio' }] }],
    },
    { label: 'Blog', href: '#blog' },
  ];

  it('opens a panel on a wide screen by press, never by hover alone, and leaves Enter and Space to the native button', () => {
    atWidth(true);
    render(<SiteHeader brand="Acme" links={links()} />);
    const trigger = screen.getByRole('button', { name: 'Product' });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-controls')).toBeNull();
    fireEvent.mouseEnter(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.querySelector('.ui-site-panel')).toBeNull();

    fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const panel = document.getElementById(trigger.getAttribute('aria-controls') ?? '');
    expect(panel?.classList.contains('ui-site-panel')).toBe(true);
    expect(screen.queryByRole('menu')).toBeNull();
    expect(within(panel as HTMLElement).getAllByRole('link').map((link) => link.textContent)).toEqual(['InboxEvery message in one place', 'Guides', 'Teams', 'Status', 'All features']);

    // A keydown alone is not a second handler: the browser turns Enter and Space into a click on a button.
    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    fireEvent.keyDown(trigger, { key: ' ' });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('focuses the trigger on click, closes when focus leaves the panel, and still lets a pressed link go through', () => {
    atWidth(true);
    render(<SiteHeader brand="Acme" links={links()} />);
    const trigger = screen.getByRole('button', { name: 'Product' });
    const pricing = screen.getByRole('button', { name: 'Pricing' });
    fireEvent.click(trigger);
    expect(document.activeElement).toBe(trigger);

    const inbox = screen.getByRole('link', { name: /^Inbox/ });
    const guides = screen.getByRole('link', { name: 'Guides' });
    fireEvent.blur(inbox, { relatedTarget: guides });
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    fireEvent.blur(inbox, { relatedTarget: null });
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    fireEvent.blur(inbox, { relatedTarget: pricing });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.querySelector('.ui-site-panel')).toBeNull();

    fireEvent.click(trigger);
    const link = screen.getByRole('link', { name: 'Guides' });
    const click = createEvent.click(link);
    fireEvent(link, click);
    expect(click.defaultPrevented).toBe(false);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('closes with Escape and returns the focus, and opening one closes the other', () => {
    atWidth(true);
    render(<SiteHeader brand="Acme" links={links()} />);
    const product = screen.getByRole('button', { name: 'Product' });
    const pricing = screen.getByRole('button', { name: 'Pricing' });
    fireEvent.click(product);
    const inbox = screen.getByRole('link', { name: /^Inbox/ });
    inbox.focus();
    fireEvent.keyDown(inbox, { key: 'Escape' });
    expect(product.getAttribute('aria-expanded')).toBe('false');
    expect(document.querySelector('.ui-site-panel')).toBeNull();
    expect(document.activeElement).toBe(product);

    fireEvent.click(product);
    fireEvent.click(pricing);
    expect(product.getAttribute('aria-expanded')).toBe('false');
    expect(pricing.getAttribute('aria-expanded')).toBe('true');
    expect(document.querySelectorAll('.ui-site-panel')).toHaveLength(1);
  });

  it('walks the panel with Tab, closes when Tab leaves it, and closes on a choice', () => {
    atWidth(true);
    render(<SiteHeader brand="Acme" links={links()} />);
    const trigger = screen.getByRole('button', { name: 'Product' });
    fireEvent.click(trigger);
    trigger.focus();
    fireEvent.keyDown(trigger, { key: 'Tab' });
    const first = screen.getByRole('link', { name: /^Inbox/ });
    expect(document.activeElement).toBe(first);

    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);

    fireEvent.click(trigger);
    const last = screen.getByRole('link', { name: 'All features' });
    last.focus();
    const tab = createEvent.keyDown(last, { key: 'Tab' });
    fireEvent(last, tab);
    expect(tab.defaultPrevented).toBe(false);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.querySelector('.ui-site-panel')).toBeNull();
    expect(document.activeElement).toBe(trigger);

    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('link', { name: 'Guides' }));
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.querySelector('.ui-site-panel')).toBeNull();
  });

  it('gives the panel one column per group and a foot link', () => {
    atWidth(true);
    render(<SiteHeader brand="Acme" links={links()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Product' }));
    const groups = document.querySelector<HTMLElement>('.ui-site-panel-groups');
    expect(groups?.style.getPropertyValue('--_columns')).toBe('2');
    expect(groups?.dataset.columns).toBe('2');
    expect(document.querySelector('.ui-site-panel-foot')?.textContent).toBe('All features');
    fireEvent.click(screen.getByRole('button', { name: 'Pricing' }));
    expect(document.querySelector<HTMLElement>('.ui-site-panel-groups')?.style.getPropertyValue('--_columns')).toBe('1');
    expect(document.querySelector('.ui-site-panel-foot')).toBeNull();
  });

  it('keeps an item with an empty menu as a plain link', () => {
    atWidth(true);
    const empty: SiteLink[] = [
      { label: 'Sale', href: '#sale', menu: [] },
      { label: 'Blank', href: '#blank', menu: [{ title: 'Nothing', links: [] }] },
      { label: 'Blog', href: '#blog' },
    ];
    render(<SiteHeader brand="Acme" links={empty} />);
    const sale = screen.getByRole('link', { name: 'Sale' });
    expect(sale.getAttribute('href')).toBe('#sale');
    expect(screen.getByRole('link', { name: 'Blank' }).getAttribute('href')).toBe('#blank');
    expect(screen.getByRole('link', { name: 'Blog' }).getAttribute('href')).toBe('#blog');
    expect(screen.queryByRole('button', { name: 'Sale' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Blank' })).toBeNull();
  });

  it('marks the item when the current page is inside its menu', () => {
    atWidth(true);
    render(<SiteHeader brand="Acme" links={links(true)} />);
    const trigger = screen.getByRole('button', { name: 'Product' });
    expect(trigger.getAttribute('aria-current')).toBe('page');
    fireEvent.click(trigger);
    expect(screen.getByRole('link', { name: /^Inbox/ }).getAttribute('aria-current')).toBe('page');
  });

  it('opens a disclosure inside the mobile menu, closed at first, and closes on a choice', () => {
    atWidth(false);
    render(<SiteHeader brand="Acme" links={links()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Open the menu' }));
    const trigger = screen.getByRole('button', { name: 'Product' });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    const panel = document.getElementById(trigger.getAttribute('aria-controls') ?? '');
    expect(panel?.hidden).toBe(true);
    expect(document.querySelector('.ui-site-panel')).toBeNull();

    fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(panel?.hidden).toBe(false);
    expect(within(panel as HTMLElement).getByRole('link', { name: 'Guides' })).toBeTruthy();
    expect(within(panel as HTMLElement).getByRole('link', { name: 'All features' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Blog' }).getAttribute('href')).toBe('#blog');

    fireEvent.click(within(panel as HTMLElement).getByRole('link', { name: 'Guides' }));
    expect(screen.getByRole('button', { name: 'Open the menu' }).getAttribute('aria-expanded')).toBe('false');
  });

  it('opens the mobile disclosure that holds the current page, and marks the item', () => {
    atWidth(false);
    render(<SiteHeader brand="Acme" links={links(true)} />);
    const trigger = screen.getByRole('button', { name: 'Product' });
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(trigger.getAttribute('aria-current')).toBe('page');
    const panel = document.getElementById(trigger.getAttribute('aria-controls') ?? '');
    expect(panel?.hidden).toBe(false);
    expect(within(panel as HTMLElement).getByRole('link', { name: /^Inbox/ }).getAttribute('aria-current')).toBe('page');
  });

  it('closes an open wide panel when the header turns narrow', () => {
    const width = atWidth(true);
    render(<SiteHeader brand="Acme" links={links()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Product' }));
    expect(document.querySelector('.ui-site-panel')).toBeTruthy();
    width.resize(false);
    expect(document.querySelector('.ui-site-panel')).toBeNull();
    expect(screen.getByRole('button', { name: 'Product' }).getAttribute('aria-expanded')).toBe('false');
    width.resize(true);
    expect(document.querySelector('.ui-site-panel')).toBeNull();
    expect(screen.getByRole('button', { name: 'Product' }).getAttribute('aria-expanded')).toBe('false');
  });

  it('resets the mobile disclosures each time the menu opens, using the links of that time', () => {
    atWidth(false);
    const { rerender } = render(<SiteHeader brand="Acme" links={links()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Open the menu' }));
    const trigger = screen.getByRole('button', { name: 'Product' });
    fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Close the menu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open the menu' }));
    expect(screen.getByRole('button', { name: 'Product' }).getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(screen.getByRole('button', { name: 'Close the menu' }));
    rerender(<SiteHeader brand="Acme" links={links(true)} />);
    fireEvent.click(screen.getByRole('button', { name: 'Open the menu' }));
    expect(screen.getByRole('button', { name: 'Product' }).getAttribute('aria-expanded')).toBe('true');
  });
});

describe('bars', () => {
  it('CookieBar reports the answer and goes', () => {
    const onAccept = vi.fn();
    const onReject = vi.fn();
    const { unmount } = render(<CookieBar onAccept={onAccept} onReject={onReject} />);
    fireEvent.click(screen.getByRole('button', { name: 'Allow' }));
    expect(onAccept).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('region', { name: 'Cookies' })).toBeNull();
    unmount();
    render(<CookieBar onAccept={onAccept} onReject={onReject} />);
    fireEvent.click(screen.getByRole('button', { name: 'No, thanks' }));
    expect(onReject).toHaveBeenCalledTimes(1);
  });

  it('AnnouncementBar can be hidden only when somebody listens', () => {
    const { rerender } = render(<AnnouncementBar>News</AnnouncementBar>);
    expect(screen.queryByRole('button')).toBeNull();
    const onClose = vi.fn();
    rerender(<AnnouncementBar onClose={onClose}>News</AnnouncementBar>);
    fireEvent.click(screen.getByRole('button', { name: 'Hide the news' }));
    expect(onClose).toHaveBeenCalled();
    expect(screen.queryByText('News')).toBeNull();
  });
});

describe('BlogIndex', () => {
  it('shows the articles of one topic, newest first', () => {
    render(<BlogIndex posts={[...posts].reverse()} links={LINKS} onSubscribe={() => undefined} />);
    const titles = () => within(screen.getByRole('main')).getAllByRole('article').map((card) => within(card).getByRole('link').textContent);
    expect(titles()).toHaveLength(posts.length);
    expect(titles()[0]).toBe(posts[0]?.title);
    fireEvent.click(screen.getByRole('radio', { name: 'Product' }));
    expect(titles()).toEqual(posts.filter((post) => post.topic === 'Product').map((post) => post.title));
  });
});
