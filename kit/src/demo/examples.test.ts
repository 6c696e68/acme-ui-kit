import { afterEach, describe, expect, it } from 'vitest';
import { compareDays, addDays, toISODate } from '../lib/dates';
import { formatCurrency } from '../lib/format';
import { goodsOf, orderTotal, type OrderLine } from '../templates/shop';
import { orders, products, TODAY } from './data';
import { examples, freightOf } from './examples';
import { exampleShop, servicePoints } from './exampleShop';
import { exampleSite } from './exampleSite';

const { buyers, packing, sale, stock, readBasket, saveBasket } = examples;
const ids = products.map((product) => product.id);
const unique = (values: unknown[]) => new Set(values).size;
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

const initial = readBasket();
afterEach(() => saveBasket(initial));

describe('shared records', () => {
  it('joins each buyer to the orders under that name', () => {
    expect(buyers.map((buyer) => buyer.id)).toEqual(['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8']);
    for (const buyer of buyers) expect(orders.find((order) => order.customer === buyer.name)).toMatchObject({ email: buyer.email, address: buyer.address });
    expect(buyers.filter((buyer) => buyer.groups.includes('Trade')).map((buyer) => buyer.id)).toEqual(['b1']);
    expect(exampleShop.N2.customer.id).toBe('b1');
    expect(exampleShop.N2.orders.map((order) => order.id)).toEqual(['pack-1', 'sale-1']);
    expect(sum(exampleShop.N2.orders.map(orderTotal))).toBe(7920);
  });

  it('prices every product for trade, cost and stock', () => {
    for (const record of [examples.trade, examples.cost, stock]) expect(Object.keys(record)).toEqual(ids);
  });

  it('holds five packing orders and one delivered sale', () => {
    expect(packing.map((order) => [order.id, order.status, order.email])).toEqual(buyers.slice(0, 5).map((buyer, index) => [`pack-${index + 1}`, 'Packing', buyer.email]));
    expect(packing.map((order) => [toISODate(order.placed), order.placed.getHours()])).toEqual([9, 10, 11, 12, 13].map((hour) => [toISODate(TODAY), hour]));
    expect(packing.map(goodsOf)).toEqual([3290, 5150, 2980, 2400, 2500]);
    expect(packing.map((order) => order.shipping)).toEqual([490, 0, 490, 490, 490]);
    expect(sale).toMatchObject({ id: 'sale-1', status: 'Delivered', email: buyers[0]!.email });
    expect([goodsOf(sale), orderTotal(sale)]).toEqual([3650, 4140]);
    expect(compareDays(sale.placed, addDays(TODAY, -3))).toBe(0);
  });

  it('charges shipping only for some goods below the free limit', () => {
    expect([0, 4999, 5000].map(freightOf)).toEqual([0, 490, 0]);
  });
});

describe('basket', () => {
  it('starts as the first packing order', () => {
    expect(initial).toEqual(packing[0]!.lines);
  });

  it('copies on the way in and out, down to the product', async () => {
    const read = readBasket();
    read[0]!.count = 9;
    read[0]!.product.price = 1;
    read.pop();
    expect(readBasket()).toEqual(initial);

    const next: OrderLine[] = [{ product: { ...products[3]! }, count: 2 }];
    await saveBasket(next);
    next[0]!.count = 5;
    next[0]!.product.price = 1;
    expect(readBasket()).toEqual([{ product: products[3], count: 2 }]);
    expect(packing[0]!.lines.map((line) => line.count)).toEqual([2, 1]);
  });

  it('takes a deliberately empty basket and the whole stock', async () => {
    await saveBasket([]);
    expect(readBasket()).toEqual([]);
    await saveBasket([{ product: products[0]!, count: 10 }]);
    expect(readBasket()[0]!.count).toBe(10);
  });

  const good: OrderLine = { product: products[3]!, count: 1 };
  const bad = (change: Partial<OrderLine['product']>, count = 1): OrderLine => ({ product: { ...products[0]!, ...change }, count });
  it.each([
    ['more than the stock', [good, bad({}, 11)]],
    ['no units', [good, bad({}, 0)]],
    ['a part of a unit', [good, bad({}, 1.5)]],
    ['an unknown product', [good, bad({ id: 'p9' })]],
    ['an inherited name', [good, bad({ id: 'toString' })]],
    ['a product twice', [good, good]],
    ['a part of a cent', [good, bad({ price: 0.5 })]],
    ['a total past safe integers', [good, bad({ price: Number.MAX_SAFE_INTEGER }, 2)]],
  ])('refuses %s and keeps what it had', async (_, lines) => {
    await expect(saveBasket(lines)).rejects.toThrow();
    expect(readBasket()).toEqual(initial);
  });
});

describe('shop scenarios', () => {
  it('puts three products on each of three shelves', () => {
    expect(exampleShop.A1.shelves).toHaveLength(3);
    for (const shelf of exampleShop.A1.shelves) {
      expect(unique(shelf.ids)).toBe(3);
      expect(ids).toEqual(expect.arrayContaining(shelf.ids));
    }
  });

  it('expects in the bins what the products have in stock, with only west counted', () => {
    const { bins } = exampleShop.A2;
    expect(bins.map((bin) => [bin.id, bin.items.length, bin.finished])).toEqual([['north', 4, false], ['south', 5, false], ['west', 4, true]]);
    const items = bins.flatMap((bin) => bin.items);
    for (const { id, stock: held } of exampleShop.N1.products) expect(sum(items.filter((item) => item.product.id === id).map((item) => item.expected))).toBe(held);
    for (const bin of bins) for (const item of bin.items) expect(item.actual).toBe(bin.finished ? item.expected : null);
  });

  it('walks the seven packed products in aisle order', () => {
    const { orders: picked, aisle } = exampleShop.A3;
    const stops = [...new Set(picked.flatMap((order) => order.lines.map((line) => line.product.id)))];
    expect(stops.sort((a, b) => aisle[a]!.localeCompare(aisle[b]!))).toEqual(['p1', 'p3', 'p2', 'p4', 'p6', 'p7', 'p8']);
  });

  it('keeps the voucher and the invoice sums', () => {
    const { rule, subtotal } = exampleShop.A6;
    expect(subtotal).toBeGreaterThanOrEqual(rule.minimum);
    expect(subtotal - rule.off).toBe(2790);
    expect(sum(exampleShop.N3.invoice.lines.map((line) => line.count * line.price))).toBe(3300);
    expect(compareDays(exampleShop.N3.invoice.due, addDays(TODAY, 14))).toBe(0);
  });

  it('records twelve changes that end at the product records', () => {
    const { events } = exampleShop.A9;
    expect(events.map((event) => event.id)).toEqual(Array.from({ length: 12 }, (_, index) => `e${index + 1}`));
    expect(events.map((event) => [toISODate(event.at), event.at.getHours()])).toEqual(
      Array.from({ length: 12 }, (_, index) => [toISODate(addDays(TODAY, -1 - Math.floor(index / 2))), index % 2 ? 10 : 16]),
    );
    expect(unique(events.map((event) => event.actor))).toBe(3);
    expect(unique(events.map((event) => event.product.id))).toBe(5);
    expect(new Set(events.map((event) => event.field))).toEqual(new Set(['Stock', 'Price', 'Name']));

    const newest = new Map<string, (typeof events)[number]>();
    for (const event of [...events].sort((a, b) => a.at.getTime() - b.at.getTime())) newest.set(`${event.product.id} ${event.field}`, event);
    for (const { product, field, after } of newest.values()) {
      const record = exampleShop.N1.products.find((candidate) => candidate.id === product.id)!;
      expect(product.name).toBe(record.name);
      expect(after).toBe({ Stock: String(record.stock), Price: formatCurrency(record.price), Name: record.name }[field]);
    }
  });

  it('rolls sixty readings and faults the queue for five ticks in fifteen', () => {
    expect(exampleShop.N4.services).toEqual(servicePoints(60));
    for (const tick of [60, 61]) {
      for (const service of servicePoints(tick)) {
        expect(service.points.map((point) => point.tick)).toEqual(Array.from({ length: 60 }, (_, index) => tick - 59 + index));
      }
    }
    const faults = (tick: number) => servicePoints(tick).filter((service) => service.points.at(-1)!.ms >= 200).map((service) => service.id);
    for (const tick of [60, 64, 75]) expect(faults(tick)).toEqual(['queue']);
    for (const tick of [59, 65, 74]) expect(faults(tick)).toEqual([]);
  });

  it('finds a page for each product and none for any other address', () => {
    for (const product of products) expect(exampleShop.W2[product.id]!.product).toBe(product);
    for (const id of ['p9', 'toString', '__proto__']) expect(exampleShop.W2[id]).toBeUndefined();
  });

  it('offers four tasting slots over two days, one of them full', () => {
    const { slots } = exampleShop.W4;
    expect(slots.map((slot) => [compareDays(slot.at, TODAY) > 0, slot.at.getHours()])).toEqual([[true, 10], [true, 15], [true, 10], [true, 15]]);
    expect(unique(slots.map((slot) => toISODate(slot.at)))).toBe(2);
    expect(slots.filter((slot) => slot.left === 0).map((slot) => slot.id)).toEqual(['pm']);
  });

  it('answers three questions on each of four topics', () => {
    const { answers } = exampleShop.W6;
    expect(unique(answers.map((answer) => answer.id))).toBe(12);
    for (const topic of ['Delivery', 'Returns', 'Tea', 'Account']) expect(answers.filter((answer) => answer.topic === topic)).toHaveLength(3);
  });

  it('gives every gift a kind that can be chosen', () => {
    const values = exampleShop.W7.kinds.map((kind) => kind.value);
    expect(exampleShop.W7.choices.map((choice) => choice.product.id)).toEqual(ids);
    for (const choice of exampleShop.W7.choices) expect(values).toContain(choice.kind);
  });
});

describe('messaging scenarios', () => {
  it('prices the four people of the example team on the Team plan', () => {
    const { plans, people, features } = exampleSite.N5;
    expect(plans.find((plan) => plan.name === 'Team')!.monthly * people.length).toBe(2400);
    expect(features.map((feature) => feature.icon)).toEqual(['users', 'search', 'plug']);
  });

  it('reads the last message of the chat aloud', () => {
    expect(exampleSite.N6.messages.at(-1)!.text).toBe(exampleSite.N6.transcript);
  });

  it('has a team member for every group with an open role', () => {
    const { team, roles } = exampleSite.N8;
    expect(roles).toHaveLength(4);
    for (const role of roles) expect(team.map((person) => person.group)).toContain(role.group);
  });
});
