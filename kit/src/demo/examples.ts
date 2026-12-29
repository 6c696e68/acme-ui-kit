import { addDays } from '../lib/dates';
import { goodsOf, type Order, type OrderLine, type OrderStatus, type Product } from '../templates/shop';
import { members, orders, products, TODAY } from './data';

/* The records the example screens share. Amounts are whole cents. */

export type Buyer = { id: string; name: string; email: string; address: string[]; groups: string[] };

const found = <T,>(record: T | undefined, what: string): T => {
  if (record === undefined) throw new Error(`The example data has no ${what}.`);
  return record;
};

export const productOf = (id: string): Product => found(products.find((product) => product.id === id), `product ${id}`);
export const memberName = (id: string): string => found(members.find((member) => member.id === id), `member ${id}`).name;

/** A local hour of the day so many days from today. */
export function atHour(days: number, hour: number): Date {
  const date = addDays(TODAY, days);
  date.setHours(hour);
  return date;
}

const fee = 490;
const freeAt = 5000;

/** What shipping costs for goods of this value; an empty basket ships nothing. */
export const freightOf = (goods: number): number => (goods > 0 && goods < freeAt ? fee : 0);

/* The list of customers is private to the orders, so each buyer is read from one. */
const buyers: Buyer[] = ['Ines Moreau', 'Tomás Rivera', 'Aiko Tanaka', 'Jonas Weber', 'Priya Nair', 'Omar Haddad', 'Sofia Marin', 'Elsa Lindqvist'].map((name, index) => {
  const { email, address } = found(orders.find((order) => order.customer === name), `order of ${name}`);
  return { id: `b${index + 1}`, name, email, address: [...address], groups: index === 0 ? ['Trade'] : [] };
});

const line = (id: string, count = 1): OrderLine => ({ product: productOf(id), count });

function orderOf(id: string, buyer: number, status: OrderStatus, placed: Date, lines: OrderLine[]): Order {
  const { name, email, address } = found(buyers[buyer], `buyer ${buyer}`);
  const order: Order = { id, customer: name, email, address: [...address], placed, status, lines, shipping: 0 };
  return { ...order, shipping: freightOf(goodsOf(order)) };
}

const packing: Order[] = [
  [line('p1', 2), line('p3')],
  [line('p1'), line('p8')],
  [line('p2', 2)],
  [line('p4')],
  [line('p6'), line('p7')],
].map((lines, index) => orderOf(`pack-${index + 1}`, index, 'Packing', atHour(0, 9 + index), lines));

const sale = orderOf('sale-1', 0, 'Delivered', addDays(TODAY, -3), [line('p4'), line('p1')]);

const trade: Record<string, number> = { p1: 1100, p2: 1300, p3: 700, p4: 2100, p5: 5200, p6: 1600, p7: 550, p8: 3400 };
const cost: Record<string, number> = { p1: 600, p2: 700, p3: 400, p4: 1200, p5: 3000, p6: 900, p7: 300, p8: 1900 };
const stock: Record<string, number> = { p1: 10, p2: 8, p3: 4, p4: 6, p5: 4, p6: 7, p7: 9, p8: 2 };

const copyLines = (lines: OrderLine[]): OrderLine[] => lines.map(({ product, count }) => ({ product: { ...product }, count }));

let basket = copyLines(found(packing[0], 'packing order').lines);

const readBasket = (): OrderLine[] => copyLines(basket);

/** Replaces the whole basket, or leaves it as it was when any line is wrong. */
async function saveBasket(lines: OrderLine[]): Promise<void> {
  const seen = new Set<string>();
  let goods = 0;
  for (const { product, count } of lines) {
    const { id, price } = product;
    const known = Object.hasOwn(stock, id) && !seen.has(id);
    const counted = Number.isSafeInteger(count) && count > 0 && count <= (stock[id] ?? 0);
    goods += price * count;
    if (!known || !counted || !Number.isSafeInteger(price) || price < 0 || !Number.isSafeInteger(goods + fee)) throw new Error(`The basket cannot take ${id}.`);
    seen.add(id);
  }
  basket = copyLines(lines);
}

export const examples = { buyers, packing, sale, trade, cost, stock, fee, freeAt, readBasket, saveBasket };
