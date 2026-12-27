import { addDays, startOfDay } from '../lib/dates';
import type { Order, OrderStatus, Product } from '../templates/shop';
import type { Member } from '../templates/Users';

/* An invented tea shop: the same orders every day, counted back from today. */

export const TODAY = startOfDay(new Date());

export const products: Product[] = [
  { id: 'p1', name: 'Green tea, 100 g', category: 'Tea', price: 1250 },
  { id: 'p2', name: 'Smoked black tea, 100 g', category: 'Tea', price: 1490 },
  { id: 'p3', name: 'Mint from the garden, 50 g', category: 'Tea', price: 790 },
  { id: 'p4', name: 'Stoneware cup', category: 'Tableware', price: 2400 },
  { id: 'p5', name: 'Glass teapot', category: 'Tableware', price: 5900 },
  { id: 'p6', name: 'Bamboo whisk', category: 'Tools', price: 1850 },
  { id: 'p7', name: 'Paper filters, 100', category: 'Tools', price: 650 },
  { id: 'p8', name: 'Tasting box', category: 'Gifts', price: 3900 },
];

const customers = [
  { name: 'Ines Moreau', address: ['14 Harbour Street', 'Bremen 28195'] },
  { name: 'Tomás Rivera', address: ['3 Mill Lane', 'Hamburg 20095'] },
  { name: 'Aiko Tanaka', address: ['88 Garden Row', 'Berlin 10115'] },
  { name: 'Jonas Weber', address: ['7 Station Road', 'Leipzig 04109'] },
  { name: 'Priya Nair', address: ['21 Orchard Way', 'Munich 80331'] },
  { name: 'Omar Haddad', address: ['5 Chapel Hill', 'Cologne 50667'] },
  { name: 'Sofia Marin', address: ['60 Long Acre', 'Dresden 01067'] },
  { name: 'Elsa Lindqvist', address: ['12 Birch Close', 'Kiel 24103'] },
  { name: 'Tom Baker', address: ['9 Market Square', 'Bonn 53111'] },
  { name: 'Linh Dang', address: ['31 River Walk', 'Mainz 55116'] },
];

const mailOf = (name: string): string => `${name.toLowerCase().normalize('NFD').replace(/[^a-z ]/g, '').replace(' ', '.')}@example.com`;

/** The same row of numbers every time, from 0 up to 1. */
function dice(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

const DAYS = 120;

function makeOrders(): Order[] {
  const roll = dice(20261);
  const pick = <T,>(list: T[]): T => list[Math.floor(roll() * list.length)] as T;
  const statusFor = (age: number): OrderStatus => {
    if (roll() < 0.04) return 'Refunded';
    if (age === 0) return 'New';
    if (age <= 2) return roll() < 0.6 ? 'Packing' : 'Sent';
    return age <= 5 ? 'Sent' : 'Delivered';
  };
  const orders: Order[] = [];
  for (let age = DAYS - 1; age >= 0; age -= 1) {
    const date = addDays(TODAY, -age);
    const weekend = date.getDay() === 0 || date.getDay() === 6;
    const count = Math.round((weekend ? 1.5 : 3) + roll() * 3 + (DAYS - age) / 60);
    for (let index = 0; index < count; index += 1) {
      const { name, address } = pick(customers);
      const chosen = products.filter(() => roll() < 0.28);
      const lines = (chosen.length ? chosen : [pick(products)]).map((product) => ({ product, count: 1 + Math.floor(roll() * 2.4) }));
      const goods = lines.reduce((sum, line) => sum + line.product.price * line.count, 0);
      const placed = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 8 + index * 2, Math.floor(roll() * 60));
      orders.push({ id: String(4000 + orders.length), customer: name, email: mailOf(name), address, placed, status: statusFor(age), lines, shipping: goods >= 5000 ? 0 : 490 });
    }
  }
  return orders.reverse();
}

export const orders = makeOrders();

export const members: Member[] = [
  { id: 'm1', name: 'Maya Lindqvist', email: 'maya@example.com', role: 'owner', state: 'active', seen: new Date() },
  { id: 'm2', name: 'Jonas Weber', email: 'jonas@example.com', role: 'admin', state: 'active', seen: addDays(TODAY, -1) },
  { id: 'm3', name: 'Priya Nair', email: 'priya@example.com', role: 'member', state: 'active', seen: addDays(TODAY, -2) },
  { id: 'm4', name: 'Omar Haddad', email: 'omar@example.com', role: 'member', state: 'paused', seen: addDays(TODAY, -41) },
  { id: 'm5', name: 'Sofia Marin', email: 'sofia@example.com', role: 'guest', state: 'active', seen: addDays(TODAY, -6) },
  { id: 'm6', name: 'Tom Baker', email: 'tom@example.com', role: 'member', state: 'invited', seen: null },
];
