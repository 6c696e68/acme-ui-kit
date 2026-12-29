import type { IconName } from '../components/Icon';
import type { SiteLinks } from '../templates/SiteFrame';
import { routeHref } from './router';

export type ExampleEntry = {
  group: 'Admin pages' | 'Website';
  path: string;
  /** The name of the template; its adapter is `${page}Demo`. */
  page: string;
  title: string;
  icon: IconName;
  note: string;
  fullscreen: true;
};

const entry = (group: ExampleEntry['group'], path: string, page: string, title: string, icon: IconName, note: string): ExampleEntry => ({ group, path, page, title, icon, note, fullscreen: true });

/** The example screens, in the order they are listed. */
export const exampleNav: ExampleEntry[] = [
  entry('Admin pages', '/templates/collections', 'CollectionEditor', 'Collections', 'layers', 'Pick products and put a shelf in order.'),
  entry('Admin pages', '/templates/count', 'StockCount', 'Stock count', 'box', 'Count a bin and check the differences.'),
  entry('Admin pages', '/templates/pick', 'PickRun', 'Picking', 'checks', 'Gather several orders, aisle by aisle.'),
  entry('Admin pages', '/templates/returns', 'ReturnIntake', 'Returns', 'reply', 'Check the condition of returned goods.'),
  entry('Admin pages', '/templates/prices', 'PriceBook', 'Trade prices', 'tag', 'Try a price change and check margins.'),
  entry('Admin pages', '/templates/voucher', 'VoucherStudio', 'Voucher', 'spark', 'Test a discount against a basket.'),
  entry('Admin pages', '/templates/audit', 'ChangeHistory', 'Change history', 'clock', 'See a field before and after an edit.'),
  entry('Admin pages', '/templates/products', 'ProductCatalog', 'Products', 'grid', 'Find a product and correct its card.'),
  entry('Admin pages', '/templates/customer', 'CustomerProfile', 'Customer', 'person', 'Read orders and add a buyer note.'),
  entry('Admin pages', '/templates/invoice', 'InvoiceSheet', 'Invoice', 'doc', 'Write lines, check the total and send.'),
  entry('Admin pages', '/templates/live', 'LiveMonitor', 'Live', 'gauge', 'Pause the log and isolate a service.'),
  entry('Website', '/templates/shop', 'ShopFront', 'Tea shop', 'cart', 'Browse teas and tools by price.'),
  entry('Website', '/templates/item', 'ProductSpotlight', 'Product', 'cup', 'Inspect a pack and add units.'),
  entry('Website', '/templates/basket', 'ShopBasket', 'Basket', 'receipt', 'Edit quantities and check shipping.'),
  entry('Website', '/templates/tasting', 'TastingEvent', 'Tasting event', 'calendar', 'Read the agenda and reserve a seat.'),
  entry('Website', '/templates/wholesale', 'TradeInquiry', 'Wholesale', 'truck', 'Estimate packs and ask for terms.'),
  entry('Website', '/templates/help', 'ShopHelp', 'Help', 'help', 'Find an answer and rate it.'),
  entry('Website', '/templates/gift', 'GiftFinder', 'Gift finder', 'heart', 'Choose a gift by kind and budget.'),
  entry('Website', '/templates/launch', 'ProductLaunch', 'Product launch', 'wand', 'Tour a workspace and price a team.'),
  entry('Website', '/templates/mobile-app', 'AppDownload', 'Phone app', 'phone', 'Try a voice note and phone colours.'),
  entry('Website', '/templates/developers', 'DeveloperLanding', 'Developers', 'terminal', 'Compare snippets and search API topics.'),
  entry('Website', '/templates/about', 'CompanyStory', 'About us', 'users', 'Meet the team and explore open roles.'),
];

export const exampleLinks: SiteLinks = {
  home: routeHref('/templates/landing'),
  pricing: routeHref('/templates/pricing'),
  blog: routeHref('/templates/blog'),
  login: routeHref('/templates/login'),
  register: routeHref('/templates/register'),
  article: (slug) => routeHref(`/templates/article?slug=${encodeURIComponent(slug)}`),
};

export const itemHref = (id: string): string => routeHref(`/templates/item?id=${encodeURIComponent(id)}`);
