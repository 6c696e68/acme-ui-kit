import type { BadgeTone } from '../components/Badge';
import { addDays, compareDays, inRange } from '../lib/dates';
import { shortDate } from '../components/DatePicker';

/* What the shop pages know about orders. Amounts are whole cents. */

export const STATUSES = ['New', 'Packing', 'Sent', 'Delivered', 'Refunded'] as const;
export type OrderStatus = (typeof STATUSES)[number];
export const STATUS_TONES: Record<OrderStatus, BadgeTone> = { New: 'accent', Packing: 'warning', Sent: 'neutral', Delivered: 'positive', Refunded: 'danger' };

export type Product = { id: string; name: string; category: string; price: number };
export type OrderLine = { product: Product; count: number };
export type Order = { id: string; customer: string; email: string; address: string[]; placed: Date; status: OrderStatus; lines: OrderLine[]; shipping: number };

const add = (values: number[]): number => values.reduce((sum, value) => sum + value, 0);

export const goodsOf = (order: Order): number => add(order.lines.map((line) => line.product.price * line.count));
export const orderTotal = (order: Order): number => goodsOf(order) + order.shipping;

/** Orders that brought money: all but those paid back. */
export const kept = (orders: Order[]): Order[] => orders.filter((order) => order.status !== 'Refunded');
export const revenueOf = (orders: Order[]): number => add(kept(orders).map(orderTotal));
export const goodsSum = (orders: Order[]): number => add(kept(orders).map(goodsOf));
export const shippingSum = (orders: Order[]): number => add(kept(orders).map((order) => order.shipping));
export const refundedSum = (orders: Order[]): number => add(orders.filter((order) => order.status === 'Refunded').map(orderTotal));

/** The orders from the first to the last day, both included. */
export const placedIn = (orders: Order[], first: Date, last: Date): Order[] => orders.filter((order) => inRange(order.placed, first, last));

/** How much more than before, as a ratio; nothing to say when there was nothing before. */
export const changeFrom = (before: number, now: number): number | undefined => (before === 0 ? undefined : (now - before) / before);

export type Span = { label: string; first: Date; last: Date };

/** The days of a period, or its weeks when it is longer than a month. */
export function spansOf(first: Date, last: Date): Span[] {
  const step = compareDays(last, addDays(first, 31)) > 0 ? 7 : 1;
  const spans: Span[] = [];
  for (let from = first; compareDays(from, last) <= 0; from = addDays(from, step)) {
    const end = addDays(from, step - 1);
    spans.push({ label: shortDate(from).replace(/ \d+$/, ''), first: from, last: compareDays(end, last) > 0 ? last : end });
  }
  return spans;
}

export type ProductSales = { product: Product; count: number; revenue: number };

/** What each product sold, without shipping, the best first. */
export function salesByProduct(orders: Order[]): ProductSales[] {
  const sales = new Map<string, ProductSales>();
  for (const { product, count } of kept(orders).flatMap((order) => order.lines)) {
    const entry = sales.get(product.id) ?? { product, count: 0, revenue: 0 };
    sales.set(product.id, { product, count: entry.count + count, revenue: entry.revenue + product.price * count });
  }
  return [...sales.values()].sort((a, b) => b.revenue - a.revenue);
}

/** What one category sold, without shipping. */
export const categorySum = (orders: Order[], category: string): number =>
  add(salesByProduct(orders).filter((entry) => entry.product.category === category).map((entry) => entry.revenue));
