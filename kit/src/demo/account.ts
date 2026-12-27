import { addDays } from '../lib/dates';
import type { ProfileValues } from '../templates/ExampleForms';
import type { Invoice, Plan, SavedCard } from '../templates/SettingsBilling';
import type { ApiKey } from '../templates/SettingsKeys';
import type { NoticeValues } from '../templates/SettingsNotices';
import type { Session } from '../templates/SettingsSecurity';

/* An invented account for the settings template. */

const NOW = new Date();
const ago = (minutes: number): Date => new Date(NOW.getTime() - minutes * 60_000);

export const profile: ProfileValues = { name: 'Maya Lindqvist', handle: 'maya', email: 'maya@example.com', country: 'DE', bio: 'Runs the shop and answers most of the mail.', news: true };

export const SETUP_KEY = 'DEMO KEY2 NOT4 REAL';

export const sessions: Session[] = [
  { id: 's1', device: 'Studio laptop', place: 'Hamburg', seen: NOW, kind: 'computer', current: true },
  { id: 's2', device: 'Phone', place: 'Hamburg', seen: ago(42), kind: 'phone' },
  { id: 's3', device: 'Shop counter', place: 'Bremen', seen: ago(60 * 30), kind: 'computer' },
];

export const notices: NoticeValues = { on: ['mentions.email', 'mentions.push', 'orders.push', 'reports.email'], quiet: true, from: '22:00', to: '07:00' };

export const keys: ApiKey[] = [
  { id: 'k1', name: 'Shop website', hint: '7f2c', access: 'write', created: addDays(NOW, -210), used: ago(3) },
  { id: 'k2', name: 'Weekly export', hint: 'a91e', access: 'read', created: addDays(NOW, -64), used: ago(60 * 24 * 2) },
  { id: 'k3', name: 'Old till', hint: '03bd', access: 'read', created: addDays(NOW, -400), used: null },
];

export const plan: Plan = { name: 'Team', price: 4800, renews: addDays(NOW, 12), seats: 10, seatsUsed: 9, storage: 200, storageUsed: 74 };

export const card: SavedCard = { last4: '4242', expiry: '0829' };

export const invoices: Invoice[] = Array.from({ length: 8 }, (_, index) => ({ id: `INV-${2041 - index}`, date: addDays(NOW, 12 - 30 * (index + 1)), amount: index < 5 ? 4800 : 3600, status: index === 0 ? 'Due' : 'Paid' }));
