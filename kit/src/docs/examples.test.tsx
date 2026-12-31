import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { SHELL_COMPACT_QUERY } from '../components/Shell';
import { examples } from '../demo/examples';
import { App } from './App';
import { APP_NAV } from './demoNav';
import { exampleNav } from './exampleNav';
import { findRoute, routeGroups, routes } from './routes';

/* Journeys across the example screens. What one screen does on its own is tested beside its template. */

// Group, path, template, title, icon and note of the 22 screens, in the order they are listed.
const SCREENS = [
  ['Admin pages', '/templates/collections', 'CollectionEditor', 'Collections', 'layers', 'Pick products and put a shelf in order.'],
  ['Admin pages', '/templates/count', 'StockCount', 'Stock count', 'box', 'Count a bin and check the differences.'],
  ['Admin pages', '/templates/pick', 'PickRun', 'Picking', 'checks', 'Gather several orders, aisle by aisle.'],
  ['Admin pages', '/templates/returns', 'ReturnIntake', 'Returns', 'reply', 'Check the condition of returned goods.'],
  ['Admin pages', '/templates/prices', 'PriceBook', 'Trade prices', 'tag', 'Try a price change and check margins.'],
  ['Admin pages', '/templates/voucher', 'VoucherStudio', 'Voucher', 'spark', 'Test a discount against a basket.'],
  ['Admin pages', '/templates/audit', 'ChangeHistory', 'Change history', 'clock', 'See a field before and after an edit.'],
  ['Admin pages', '/templates/products', 'ProductCatalog', 'Products', 'grid', 'Find a product and correct its card.'],
  ['Admin pages', '/templates/customer', 'CustomerProfile', 'Customer', 'person', 'Read orders and add a buyer note.'],
  ['Admin pages', '/templates/invoice', 'InvoiceSheet', 'Invoice', 'doc', 'Write lines, check the total and send.'],
  ['Admin pages', '/templates/live', 'LiveMonitor', 'Live', 'gauge', 'Pause the log and isolate a service.'],
  ['Website', '/templates/shop', 'ShopFront', 'Tea shop', 'cart', 'Browse teas and tools by price.'],
  ['Website', '/templates/item', 'ProductSpotlight', 'Product', 'cup', 'Inspect a pack and add units.'],
  ['Website', '/templates/basket', 'ShopBasket', 'Basket', 'receipt', 'Edit quantities and check shipping.'],
  ['Website', '/templates/tasting', 'TastingEvent', 'Tasting event', 'calendar', 'Read the agenda and reserve a seat.'],
  ['Website', '/templates/wholesale', 'TradeInquiry', 'Wholesale', 'truck', 'Estimate packs and ask for terms.'],
  ['Website', '/templates/help', 'ShopHelp', 'Help', 'help', 'Find an answer and rate it.'],
  ['Website', '/templates/gift', 'GiftFinder', 'Gift finder', 'heart', 'Choose a gift by kind and budget.'],
  ['Website', '/templates/launch', 'ProductLaunch', 'Product launch', 'wand', 'Tour a workspace and price a team.'],
  ['Website', '/templates/mobile-app', 'AppDownload', 'Phone app', 'phone', 'Try a voice note and phone colours.'],
  ['Website', '/templates/developers', 'DeveloperLanding', 'Developers', 'terminal', 'Compare snippets and search API topics.'],
  ['Website', '/templates/about', 'CompanyStory', 'About us', 'users', 'Meet the team and explore open roles.'],
] as const;

const ADMIN = SCREENS.filter(([group]) => group === 'Admin pages');
// The tea shop comes first among the website screens; the four messaging pages follow.
const SHOP = SCREENS.filter(([group]) => group === 'Website').slice(0, 7);

const basketAtStart = examples.readBasket();

afterEach(async () => {
  window.location.hash = '';
  vi.restoreAllMocks();
  await examples.saveBasket(basketAtStart);
});

// jsdom changes the hash at once and reports it a task later.
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

async function open(path: string) {
  window.location.hash = path;
  const view = render(<App />);
  await settle();
  return view;
}

// A click on a link moves the address a task later, and reports the move a task after that.
async function follow(link: HTMLElement) {
  fireEvent.click(link);
  await settle();
  await settle();
}

/** Enter on a focused link. jsdom leaves out the click a browser makes of it, so check that nothing took the key. */
async function enter(link: HTMLElement) {
  expect(link.tagName).toBe('A');
  link.focus();
  expect(fireEvent.keyDown(link, { key: 'Enter' })).toBe(true);
  await follow(link);
}

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const link = (name: string | RegExp) => screen.getByRole('link', { name });
const radio = (name: string | RegExp) => screen.getByRole('radio', { name });
const heading = () => {
  const all = screen.getAllByRole('heading', { level: 1 });
  expect(all).toHaveLength(1);
  return all[0]!.textContent;
};
/** Where the browser is, and that the site has a page there. */
function at(hash: string) {
  expect(window.location.hash).toBe(hash);
  const path = hash.slice(1).split('?')[0]!;
  expect(document.title).toBe(`${findRoute(path)?.title} · Acme UI Kit`);
}

/** Makes the window as narrow as the one where the sidebar is a drawer. */
function narrow() {
  const real = window.matchMedia.bind(window);
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => Object.defineProperty(real(query), 'matches', { value: query === SHELL_COMPACT_QUERY }));
}

describe('the list of example screens', () => {
  it('holds 70 routes, 47 of them full screen, the 22 examples as described', () => {
    expect(routes).toHaveLength(70);
    expect(routes.filter((route) => route.fullscreen)).toHaveLength(47);
    expect(exampleNav.map(({ group, path, page, title, icon, note }) => [group, path, page, title, icon, note])).toEqual(SCREENS);
    for (const [group, path, , title, icon, note] of SCREENS) {
      const placed = routeGroups.find((candidate) => candidate.title === group)?.routes.find((route) => route.path === path);
      expect(placed, path).toMatchObject({ title, icon, note, fullscreen: true });
    }
  });

  it('finds a screen by name in the search of the site', async () => {
    await open('/');
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    const search = screen.getByPlaceholderText('Search the kit');
    fireEvent.change(search, { target: { value: 'Gift finder' } });
    fireEvent.keyDown(search, { key: 'Enter' });
    await settle();
    at('#/templates/gift');
    expect(heading()).toBe('Find a gift');
  });
});

describe('behind the counter', () => {
  it('walks all eleven screens from the sidebar, below the pages of the demo app', async () => {
    await open('/templates/collections');
    const main = () => screen.getByRole('navigation', { name: 'Main' });
    const entries = () => within(main()).getAllByRole('link');

    const app = APP_NAV.flatMap((group) => group.items);
    expect(entries().map((entry) => entry.getAttribute('href'))).toEqual([...app.map((item) => item.href), ...ADMIN.map(([, path]) => `#${path}`)]);
    app.forEach((item, index) => expect(entries()[index]!.textContent).toContain(item.label));
    expect(within(main()).getByText('Shop floor')).toBeTruthy();

    for (const [, path, , title] of [...ADMIN.slice(1), ADMIN[0]!]) {
      await enter(within(main()).getByRole('link', { name: title }));
      at(`#${path}`);
      const current = main().querySelectorAll('[aria-current="page"]');
      expect(current, path).toHaveLength(1);
      expect(current[0]!.textContent).toBe(title);
      expect(heading()).not.toBe('');
    }
  }, 20_000);

  it('changes the accent from the top bar of a screen', async () => {
    await open('/templates/count');
    click('Appearance');
    fireEvent.click(radio('Green'));
    expect(document.documentElement.dataset.accent).toBe('green');
  });

  it('closes the drawer of a narrow window with Escape and gives the focus back', async () => {
    narrow();
    await open('/templates/returns');
    const menu = screen.getByRole('button', { name: 'Open navigation' });
    menu.focus();
    fireEvent.click(menu);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(menu.getAttribute('aria-expanded')).toBe('true');
    expect(nav.contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(menu.getAttribute('aria-expanded')).toBe('false');
    expect(nav.hasAttribute('inert')).toBe(true);
    expect(document.activeElement).toBe(menu);
  });

  it('refuses a denied visitor before any record shows', async () => {
    await open('/');
    for (const [, path] of ADMIN) {
      window.location.hash = `${path}?state=denied`;
      await settle();
      expect(heading(), path).toBe('This page is not open to you');
      expect(screen.queryByRole('navigation', { name: 'Main' }), path).toBeNull();
      expect(screen.queryByRole('button', { name: 'Appearance' }), path).toBeNull();
      expect(link('Go to the start').getAttribute('href')).toBe('#/');
    }
    await follow(link('Go to the start'));
    expect(heading()).toBe('Acme UI Kit');
  });
});

describe('a page that did not load', () => {
  it('has one heading, and trying again drops only the state from the address', async () => {
    await open('/');
    for (const [, path] of SCREENS) {
      window.location.hash = `${path}?id=p2&state=error`;
      await settle();
      expect(screen.getByText('This page did not load'), path).toBeTruthy();
      expect(heading(), path).toBeTruthy();

      click('Try again');
      await settle();
      expect(window.location.hash).toBe(`#${path}?id=p2`);
      expect(screen.queryByText('This page did not load'), path).toBeNull();
      expect(heading(), path).toBeTruthy();
    }
    // The id that stayed still names the product.
    window.location.hash = '/templates/item?state=error&id=p2';
    await settle();
    click('Try again');
    await settle();
    expect(heading()).toBe('Smoked black tea, 100 g');
  }, 20_000);
});

describe('the tea shop', () => {
  it('walks its seven screens from the header and marks the one on screen', async () => {
    await open('/templates/shop');
    const header = () => screen.getByRole('navigation', { name: 'Website' });
    for (const [, path, , title] of [...SHOP.slice(1), SHOP[0]!]) {
      await enter(within(header()).getByRole('link', { name: title }));
      at(`#${path}`);
      const current = header().querySelectorAll('[aria-current="page"]');
      expect(current, path).toHaveLength(1);
      expect(current[0]!.textContent).toBe(title);
      expect(heading()).not.toBe('');
    }
  }, 20_000);

  it('closes the menu of a narrow header with Escape and gives the focus back', async () => {
    await open('/templates/help');
    const menu = screen.getByRole('button', { name: 'Open the menu' });
    fireEvent.click(menu);
    const entry = within(screen.getByRole('navigation', { name: 'Website' })).getByRole('link', { name: 'Basket' });
    entry.focus();
    fireEvent.keyDown(entry, { key: 'Escape' });
    expect(menu.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(menu);
  });

  it('takes a gift from the finder to its page and into the basket', async () => {
    await open('/templates/gift');
    fireEvent.click(radio('Tea'));
    click('Next');
    fireEvent.click(radio('Up to $13.00'));
    click('Find gift');
    await enter(link('View product'));
    at('#/templates/item?id=p1');
    expect(heading()).toBe('Green tea, 100 g');

    await act(async () => click('Add to basket'));
    expect(screen.getByText('3 in basket.')).toBeTruthy();
    await follow(link('View basket'));
    at('#/templates/basket');
    expect((screen.getByLabelText(/Quantity\s+of Green tea/) as HTMLInputElement).value).toBe('3');
  });

  it('says so for an id that names no product, and leads back to the shop', async () => {
    await open('/templates/item?id=nope');
    for (const id of ['nope', 'constructor']) {
      window.location.hash = `/templates/item?id=${id}`;
      await settle();
      expect(heading()).toBe('Product');
      expect(screen.getByText('Product not found.')).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Add to basket' })).toBeNull();
    }
    // Another product on the same page is read anew.
    window.location.hash = '/templates/item?id=p4';
    await settle();
    expect(heading()).not.toBe('Product');
    window.location.hash = '/templates/item?id=nope';
    await settle();
    await follow(link('Back to shop'));
    at('#/templates/shop');
  });

  it('leads from a product to the shop, from the season to the tasting, and reserves a seat', async () => {
    await open('/templates/shop');
    await enter(link('View Green tea, 100 g'));
    at('#/templates/item?id=p1');
    await follow(link('Back to shop'));
    await enter(link('See times'));
    at('#/templates/tasting');

    const form = screen.getByRole('form', { name: 'Reserve a seat' });
    fireEvent.click(within(form).getAllByRole('radio').find((option) => !(option as HTMLInputElement).disabled)!);
    await act(async () => click('Reserve a seat'));
    expect(screen.getByText('Seat reserved.')).toBeTruthy();
  });

  it('goes from the basket to the checkout sample, and from an empty one back to the shop', async () => {
    await open('/templates/basket');
    await enter(link('Checkout'));
    at('#/forms/examples');
    expect(heading()).toBe('Complete forms');

    window.location.hash = '/templates/basket?state=empty';
    await settle();
    await follow(link('Shop more'));
    at('#/templates/shop');
  });
});

describe('the messaging pages', () => {
  const inPage = (name: string) => within(screen.getByRole('main')).getByRole('link', { name });

  it('leads from the launch page to the prices and to a new account', async () => {
    await open('/templates/launch');
    await enter(inPage('Compare plans'));
    at('#/templates/pricing');
    window.location.hash = '/templates/launch';
    await settle();
    await enter(inPage('Start free'));
    at('#/templates/register');
  });

  it('leads from the phone page to a new account', async () => {
    await open('/templates/mobile-app');
    await enter(inPage('Get started'));
    at('#/templates/register');
  });

  it('carries the head of the website on all four', async () => {
    await open('/');
    for (const [, path] of SCREENS.slice(-4)) {
      window.location.hash = path;
      await settle();
      const names = within(screen.getByRole('navigation', { name: 'Website' })).getAllByRole('link');
      expect(names.map((entry) => entry.textContent), path).toEqual(['Product', 'Pricing', 'Blog']);
    }
    await follow(within(screen.getByRole('navigation', { name: 'Website' })).getByRole('link', { name: 'Blog' }));
    at('#/templates/blog');
  });

  it('keeps its search to the developer page, and gives the keys back on leaving', async () => {
    await open('/templates/developers');
    const chord = () => fireEvent.keyDown(document.body, { key: 'k', ctrlKey: true });

    chord();
    expect(screen.getByPlaceholderText('Search topics')).toBeTruthy();
    expect(screen.queryByPlaceholderText('Search the kit')).toBeNull();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    chord();

    window.location.hash = '/templates/about';
    await settle();
    chord();
    expect(screen.getByPlaceholderText('Search the kit')).toBeTruthy();
    expect(screen.queryByPlaceholderText('Search topics')).toBeNull();
  });
});

describe('links on the example screens', () => {
  it('all lead to a page of the site', async () => {
    await open('/');
    const seen = new Set<string>();
    for (const [, path] of SCREENS) {
      window.location.hash = path;
      await settle();
      const links = [...document.querySelectorAll('.doc-fullscreen > :not(.doc-back-bar) a[href]')].map((entry) => entry.getAttribute('href')!);
      expect(links.length, path).toBeGreaterThan(0);
      for (const href of links) {
        if (href.startsWith('mailto:')) continue;
        expect(href.startsWith('#/'), `${path} ${href}`).toBe(true);
        expect(findRoute(href.slice(1).split('?')[0]!), `${path} ${href}`).toBeTruthy();
        seen.add(href);
      }
    }
    // A link to a product names one the shop has.
    const items = [...seen].filter((href) => href.startsWith('#/templates/item?'));
    expect(items).toHaveLength(8);
    for (const href of items) {
      window.location.hash = href.slice(1);
      await settle();
      expect(screen.queryByText('Product not found.'), href).toBeNull();
    }
  }, 20_000);
});
