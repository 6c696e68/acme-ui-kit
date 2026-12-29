import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Accordion } from './Accordion';
import { Breadcrumb } from './Breadcrumb';
import { Pagination, pageRange } from './Pagination';
import { AppShell, SHELL_COMPACT_QUERY, Sidebar, SidebarGroup, SidebarItem, Topbar } from './Shell';
import { Steps } from './Steps';
import { Tabs } from './Tabs';

describe('pageRange', () => {
  it('draws the ends and the neighbours', () => {
    expect(pageRange(1, 20, 1)).toEqual([1, 2, 3, '…', 20]);
    expect(pageRange(10, 20, 1)).toEqual([1, '…', 9, 10, 11, '…', 20]);
    expect(pageRange(20, 20, 1)).toEqual([1, '…', 18, 19, 20]);
    expect(pageRange(1, 1, 1)).toEqual([1]);
    expect(pageRange(1, 0, 1)).toEqual([]);
  });

  it('never lets a gap stand for one page', () => {
    expect(pageRange(4, 20, 1)).toEqual([1, 2, 3, 4, 5, '…', 20]);
    expect(pageRange(17, 20, 1)).toEqual([1, '…', 16, 17, 18, 19, 20]);
    expect(pageRange(2, 4, 1)).toEqual([1, 2, 3, 4]);
  });
});

describe('Pagination', () => {
  it('stops at the ends and does not report the page it is on', () => {
    const onChange = vi.fn();
    render(<Pagination page={1} pageCount={3} onChange={onChange} />);
    expect((screen.getByRole('button', { name: 'Previous page' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Page 1' }));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onChange).toHaveBeenCalledWith(2);
  });
});

describe('Tabs', () => {
  it('moves and selects with the arrows, skips a disabled tab and names its panel', () => {
    render(
      <Tabs
        label="Order"
        items={[
          { value: 'items', label: 'Items', content: 'Three items' },
          { value: 'notes', label: 'Notes', disabled: true, content: 'None' },
          { value: 'history', label: 'History', content: 'Paid today' },
        ]}
      />,
    );
    const first = screen.getByRole('tab', { name: 'Items' });
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    const last = screen.getByRole('tab', { name: 'History' });
    expect(document.activeElement).toBe(last);
    expect(last.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel', { name: 'History' }).textContent).toBe('Paid today');
    fireEvent.keyDown(last, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(first);
  });

  it('puts the tab list in a bar and keeps the role, name and keys in a box', () => {
    render(
      <Tabs
        variant="box"
        label="View"
        items={[
          { value: 'list', label: 'List', content: 'Rows' },
          { value: 'grid', label: 'Grid', content: 'Cards' },
        ]}
      />,
    );
    const tablist = screen.getByRole('tablist', { name: 'View' });
    expect(tablist.parentElement?.classList.contains('ui-tabs-bar')).toBe(true);
    const list = screen.getByRole('tab', { name: 'List' });
    list.focus();
    fireEvent.keyDown(list, { key: 'ArrowRight' });
    const grid = screen.getByRole('tab', { name: 'Grid' });
    expect(document.activeElement).toBe(grid);
    expect(grid.getAttribute('aria-selected')).toBe('true');
  });

  it('fades a panel only after the first tab change', () => {
    render(
      <Tabs
        label="Order"
        items={[
          { value: 'items', label: 'Items', content: 'Three items' },
          { value: 'history', label: 'History', content: 'Paid today' },
        ]}
      />,
    );
    expect(screen.getByRole('tabpanel').hasAttribute('data-ready')).toBe(false);
    fireEvent.click(screen.getByRole('tab', { name: 'History' }));
    expect(screen.getByRole('tabpanel').getAttribute('data-ready')).toBe('');
    fireEvent.click(screen.getByRole('tab', { name: 'Items' }));
    expect(screen.getByRole('tabpanel').getAttribute('data-ready')).toBe('');
  });

  it('reveals the focused tab even when a controlled value does not change', () => {
    render(
      <Tabs
        label="Locked"
        value="one"
        items={[
          { value: 'one', label: 'One', content: 'First' },
          { value: 'two', label: 'Two', content: 'Second' },
        ]}
      />,
    );
    const list = screen.getByRole('tablist', { name: 'Locked' });
    const one = screen.getByRole('tab', { name: 'One' });
    const two = screen.getByRole('tab', { name: 'Two' });
    const scrollTo = vi.fn();
    Object.defineProperties(list, {
      clientWidth: { value: 100, configurable: true },
      scrollWidth: { value: 300, configurable: true },
      scrollLeft: { value: 0, configurable: true, writable: true },
      scrollTo: { value: scrollTo, configurable: true },
    });
    Object.defineProperties(two, {
      offsetLeft: { value: 150, configurable: true },
      offsetWidth: { value: 50, configurable: true },
    });
    one.focus();
    fireEvent.keyDown(one, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(two);
    expect(one.getAttribute('aria-selected')).toBe('true');
    expect(scrollTo).toHaveBeenCalledWith({ left: 124, behavior: 'smooth' });
  });
});

describe('Accordion', () => {
  const items = [
    { value: 'a', title: 'First', content: 'One' },
    { value: 'b', title: 'Second', content: 'Two' },
  ];
  const state = () => screen.getAllByRole('button').map((node) => node.getAttribute('aria-expanded'));

  it('closes the open item when only one may be open', () => {
    render(<Accordion single items={items} defaultValue={['a']} />);
    fireEvent.click(screen.getByRole('button', { name: 'Second' }));
    expect(state()).toEqual(['false', 'true']);
    fireEvent.click(screen.getByRole('button', { name: 'Second' }));
    expect(state()).toEqual(['false', 'false']);
  });

  it('keeps several open otherwise', () => {
    render(<Accordion items={items} defaultValue={['a']} />);
    fireEvent.click(screen.getByRole('button', { name: 'Second' }));
    expect(state()).toEqual(['true', 'true']);
  });
});

describe('Breadcrumb and Steps', () => {
  it('makes a crumb without an address a button when it has onClick', () => {
    const onSelect = vi.fn();
    render(<Breadcrumb items={[{ label: 'Files', onClick: onSelect }, { label: 'Pictures', onClick: onSelect }]} />);
    const button = screen.getByRole('button', { name: 'Files' });
    expect(button.getAttribute('type')).toBe('button');
    expect(button.classList.contains('ui-crumb')).toBe(true);
    fireEvent.click(button);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Pictures').getAttribute('aria-current')).toBe('page');
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('mark where someone is', () => {
    const onSelect = vi.fn();
    render(
      <>
        <Breadcrumb items={[{ label: 'Orders', href: '#/orders' }, { label: '10482', href: '#/orders/10482' }]} />
        <Steps items={[{ label: 'Account' }, { label: 'Team' }, { label: 'Billing' }]} current={1} onSelect={onSelect} />
      </>,
    );
    expect(screen.getByText('10482').getAttribute('aria-current')).toBe('page');
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getAllByRole('listitem').find((node) => node.getAttribute('aria-current') === 'step')?.textContent).toContain('Team');
    fireEvent.click(screen.getByRole('button', { name: 'Account' }));
    expect(onSelect).toHaveBeenCalledWith(0);
  });
});

describe('Sidebar', () => {
  const original = window.matchMedia;
  afterEach(() => {
    window.matchMedia = original;
  });

  /** Draws the shell on a phone or a wide screen; `resize` moves it to the other one. */
  const draw = (phone: boolean, header?: ReactNode, footer?: ReactNode, extra?: ReactNode) => {
    let compact = phone;
    const listeners = new Set<() => void>();
    window.matchMedia = ((query: string) => ({
      get matches() {
        return query === SHELL_COMPACT_QUERY && compact;
      },
      media: query,
      addEventListener: (_: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    })) as unknown as typeof window.matchMedia;
    render(
      <AppShell
        topbar={<Topbar title="Home" />}
        sidebar={
          <Sidebar label="Main" header={header} footer={footer}>
            <SidebarGroup>
              <SidebarItem href="#home" current>
                Home
              </SidebarItem>
              <SidebarItem href="#orders">Orders</SidebarItem>
            </SidebarGroup>
            {extra}
          </Sidebar>
        }
      >
        Page
      </AppShell>,
    );
    return {
      nav: document.querySelector('nav') as HTMLElement,
      menu: document.querySelector('.ui-topbar-menu') as HTMLButtonElement,
      resize: (next: boolean) =>
        act(() => {
          compact = next;
          for (const listener of listeners) listener();
        }),
    };
  };
  const held = () => document.documentElement.style.overflow === 'hidden';
  const link = (name: string) => screen.getByRole('link', { name });
  const open = (menu: HTMLElement) => {
    menu.focus();
    fireEvent.click(menu);
  };

  it('takes the focus and holds the page while it is open on a phone', () => {
    const { nav, menu } = draw(true);
    expect(nav.hasAttribute('inert')).toBe(true);
    expect(held()).toBe(false);
    open(menu);
    expect(nav.hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(link('Home'));
    expect(held()).toBe(true);
    link('Orders').focus();
    fireEvent.keyDown(link('Orders'), { key: 'Tab' });
    expect(document.activeElement).toBe(link('Home'));
  });

  it('closes on Escape, the scrim and a choice, and gives focus and scrolling back', () => {
    const { nav, menu } = draw(true);
    const ways = [
      () => fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' }),
      () => fireEvent.click(document.querySelector('.ui-shell-scrim') as Element),
      () => fireEvent.click(link('Orders')),
    ];
    for (const close of ways) {
      open(menu);
      expect(held()).toBe(true);
      close();
      expect(nav.hasAttribute('inert')).toBe(true);
      expect(document.activeElement).toBe(menu);
      expect(held()).toBe(false);
    }
  });

  it('closes when the page changes under it: Back, a new hash, a link in the header', () => {
    // The click stays in the test: jsdom has no pages to go to.
    const { nav, menu } = draw(
      true,
      <a href="#brand" onClick={(event) => event.preventDefault()}>
        <b>Acme</b>
      </a>,
    );
    const ways = [
      () => act(() => void window.dispatchEvent(new PopStateEvent('popstate'))),
      () => act(() => void window.dispatchEvent(new HashChangeEvent('hashchange'))),
      () => fireEvent.click(screen.getByText('Acme')),
    ];
    for (const leave of ways) {
      open(menu);
      expect(held()).toBe(true);
      leave();
      expect(nav.hasAttribute('inert')).toBe(true);
      expect(held()).toBe(false);
    }
  });

  it('closes for any link in it, also with a router that pushes history', () => {
    // As a client router does: it stops the browser and pushes, which raises no event.
    const route = (name: string) => (
      <a
        href={`/${name}`}
        onClick={(event) => {
          event.preventDefault();
          window.history.pushState(null, '', `#${name}`);
        }}
      >
        {name}
      </a>
    );
    const { nav, menu } = draw(true, undefined, route('account'), route('changelog'));
    for (const name of ['account', 'changelog']) {
      open(menu);
      fireEvent.click(link(name));
      expect(nav.hasAttribute('inert')).toBe(true);
      expect(held()).toBe(false);
    }
  });

  it('traps nothing on a wide screen, also when an open one grows wide', () => {
    const { nav, menu, resize } = draw(false);
    const free = () => {
      expect(nav.hasAttribute('inert')).toBe(false);
      expect(held()).toBe(false);
      link('Orders').focus();
      // True: nobody stopped the key.
      expect(fireEvent.keyDown(link('Orders'), { key: 'Tab' })).toBe(true);
      expect(document.activeElement).toBe(link('Orders'));
    };
    free();
    resize(true);
    open(menu);
    expect(held()).toBe(true);
    resize(false);
    free();
  });
});
