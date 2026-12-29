import type { IconName } from '../components/Icon';
import { addDays } from '../lib/dates';
import { formatCurrency } from '../lib/format';
import type { Product } from '../templates/shop';
import { atHour, examples, memberName, productOf } from './examples';
import { products, TODAY } from './data';

/* The data each shop and admin example starts from, by screen. */

const { packing, sale, trade, cost, stock, fee, freeAt } = examples;

const buyer = examples.buyers.find((candidate) => candidate.id === 'b1')!;

const shelves = [
  { id: 'morning', name: 'Morning', ids: ['p1', 'p4', 'p3'] },
  { id: 'evening', name: 'Evening', ids: ['p3', 'p8', 'p2'] },
  { id: 'tools', name: 'Tools', ids: ['p5', 'p6', 'p7'] },
];

/* The west bin is counted already. */
const bin = (id: string, expected: [string, number][], finished = false) => ({
  id,
  items: expected.map(([productId, units]) => ({ product: productOf(productId), expected: units, actual: finished ? units : null })),
  finished,
});

const bins = [
  bin('north', [['p1', 5], ['p4', 3], ['p2', 4], ['p3', 2]]),
  bin('south', [['p5', 4], ['p6', 7], ['p7', 9], ['p8', 2], ['p1', 3]]),
  bin('west', [['p1', 2], ['p2', 4], ['p3', 2], ['p4', 3]], true),
];

const aisle: Record<string, string> = { p1: 'A1', p3: 'A2', p2: 'B1', p4: 'B2', p6: 'C1', p7: 'C2', p8: 'D4' };

/* Newest first: yesterday at 16:00 and 10:00, then back one day at a time. */
const changes: [string, string, string][] = [
  ['Stock', '12', '10'],
  ['Price', formatCurrency(1390), formatCurrency(1490)],
  ['Stock', '6', '4'],
  ['Price', formatCurrency(2200), formatCurrency(2400)],
  ['Stock', '3', '2'],
  ['Price', formatCurrency(1190), formatCurrency(1250)],
  ['Stock', '9', '8'],
  ['Price', formatCurrency(750), formatCurrency(790)],
  ['Stock', '8', '6'],
  ['Price', formatCurrency(3600), formatCurrency(3900)],
  ['Name', 'Green tea', 'Green tea, 100 g'],
  ['Name', 'Black tea, 100 g', 'Smoked black tea, 100 g'],
];

const events = changes.map(([field, before, after], index) => {
  const { id, name } = productOf(['p1', 'p2', 'p3', 'p4', 'p8'][index % 5]!);
  return {
    id: `e${index + 1}`,
    at: atHour(-1 - Math.floor(index / 2), index % 2 === 0 ? 16 : 10),
    actor: memberName(['m1', 'm2', 'm3'][index % 3]!),
    product: { id, name },
    field,
    before,
    after,
  };
});

const POINTS = 60;
const SERVICES = [
  { id: 'api', name: 'API', base: 60 },
  { id: 'queue', name: 'Queue', base: 90 },
  { id: 'mail', name: 'Mail', base: 120 },
];

/** The readings of the three services for the sixty ticks up to this one. The queue faults for five ticks in fifteen. */
export const servicePoints = (tick: number) =>
  SERVICES.map(({ id, name, base }) => ({
    id,
    name,
    points: Array.from({ length: POINTS }, (_, index) => {
      const at = tick - POINTS + 1 + index;
      return { tick: at, ms: id === 'queue' && at % 15 < 5 ? 240 : base + (at % 10) };
    }),
  }));

const careOf = (category: string): string[] => [category === 'Tableware' ? 'Wash by hand.' : 'Keep dry.'];

/* No prototype, so that an address such as ?id=toString finds nothing. */
const spotlights: Record<string, { product: Product; facts: { term: string; value: string }[]; care: string[] }> = Object.assign(
  Object.create(null),
  Object.fromEntries(
    products.map((product) => [
      product.id,
      {
        product,
        facts: [
          { term: 'Category', value: product.category },
          { term: 'Product', value: product.name },
          { term: 'Code', value: product.id },
        ],
        care: careOf(product.category),
      },
    ]),
  ),
);
spotlights.p1 = {
  product: productOf('p1'),
  facts: [
    { term: 'Category', value: 'Tea' },
    { term: 'Pack', value: '100 g' },
    { term: 'Water', value: '80 °C' },
    { term: 'Steep', value: '2 minutes' },
  ],
  care: ['Keep dry.', 'Seal after use.'],
};

const teas = ['p1', 'p2', 'p3'].map(productOf);

const slot = (id: string, days: number, hour: number, left: number) => ({ id, at: atHour(days, hour), left });

const answersOf = (topic: string, rows: [string, string, string][]) => rows.map(([id, question, answer]) => ({ id, topic, question, answer }));

const answers = [
  ...answersOf('Delivery', [
    ['ship', 'When is delivery free?', `From ${formatCurrency(freeAt)} in goods.`],
    ['fee', 'What is the delivery fee?', `Below ${formatCurrency(freeAt)}, a nonempty basket adds ${formatCurrency(fee)}.`],
    ['cart', 'Where can I check the total?', 'Open Basket to see goods and shipping.'],
  ]),
  ...answersOf('Returns', [
    ['sealed', 'Can I return a sealed pack?', 'Yes. We check that it is sealed when it arrives.'],
    ['damage', 'What if a cup arrives broken?', 'Send it back. We record it as damaged.'],
    ['refund', 'Does intake issue a refund?', 'No. Intake records condition only.'],
  ]),
  ...answersOf('Tea', [
    ['green', 'How long should green tea steep?', 'Steep for 2 minutes at 80 °C.'],
    ['keep', 'How do I store tea?', 'Keep it dry and seal it after use.'],
    ['mint', 'How much mint is in a pack?', 'The garden mint pack holds 50 g.'],
  ]),
  ...answersOf('Account', [
    ['login', 'Where do I sign in?', 'Choose Sign in from the product site.'],
    ['forgot', 'What if I forgot my password?', 'Open the password recovery example.'],
    ['profile', 'Where do I change my name?', 'Open Profile in Settings.'],
  ]),
];

const kinds: { value: string; label: string; icon: IconName }[] = (
  [
    ['Tea', 'cup'],
    ['Tableware', 'box'],
    ['Tools', 'wand'],
    ['Gifts', 'heart'],
  ] as const
).map(([kind, icon]) => ({ value: kind, label: kind, icon }));

export const exampleShop = {
  A1: { products, shelves },
  A2: { bins },
  A3: { orders: packing, aisle },
  A4: { order: sale },
  A5: { products, trade, cost },
  A6: { rule: { code: 'LEAF', minimum: 3000, off: 500 }, subtotal: 3290, fee, freeAt },
  A9: { events },
  N1: { products: products.map((product) => ({ ...product, stock: stock[product.id]!, tags: [product.category] })) },
  N2: {
    customer: { id: buyer.id, name: buyer.name, email: buyer.email, groups: buyer.groups },
    orders: [...packing, sale].filter((order) => order.email === buyer.email),
    notes: [{ id: 'n1', author: memberName('m1'), time: 'Yesterday', text: 'Prefers morning delivery.' }],
  },
  N3: { invoice: { id: 'inv-1', buyer: buyer.name, due: addDays(TODAY, 14), sent: false, lines: [{ name: productOf('p1').name, count: 3, price: trade.p1! }] } },
  N4: { services: servicePoints(60) },
  W1: { products, season: { title: 'A tea flight', note: 'Compare green, smoked and mint teas.' } },
  W2: spotlights,
  W3: { stock, fee, freeAt },
  W4: {
    slots: [slot('am', 1, 10, 2), slot('pm', 1, 15, 0), slot('am2', 2, 10, 1), slot('pm2', 2, 15, 3)],
    teas,
    agenda: [
      { id: 'g1', time: 'Start', title: 'Welcome', note: 'Meet the teas.' },
      { id: 'g2', time: '5 min', title: 'Green', note: `Steep ${productOf('p1').name}.` },
      { id: 'g3', time: '15 min', title: 'Smoked', note: `Compare ${productOf('p2').name}.` },
      { id: 'g4', time: '25 min', title: 'Mint', note: `Finish with ${productOf('p3').name}.` },
    ],
    place: 'Acme tea room',
  },
  W5: {
    points: ['Choose a tea.', 'Estimate before asking.'],
    packs: teas.map((tea) => ({ name: tea.name, price: trade[tea.id]! })),
    steps: [
      { title: 'Review', text: 'Check your estimate.' },
      { title: 'Ask', text: 'Share a volume.' },
      { title: 'Discuss', text: 'Agree terms before ordering.' },
    ],
    volumes: ['10-24', '25-49', '50-99', '100+'],
  },
  W6: { answers },
  W7: { choices: products.map((product) => ({ product, kind: product.category })), kinds, limits: [1300, 2500, 4000] },
};
