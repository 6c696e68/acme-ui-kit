import { addDays, startOfMonth } from '../lib/dates';
import type { CalendarSource, PlannedEvent } from '../templates/CalendarPage';
import type { FileEntry } from '../templates/Files';
import type { Conversation } from '../templates/Inbox';
import type { WorkColumn } from '../templates/KanbanPage';
import type { Notice } from '../templates/Notifications';
import type { StartTask } from '../templates/Onboarding';
import { TODAY } from './data';

/* Invented content for the pages of the workspace. */

const NOW = new Date();
const ago = (minutes: number): Date => new Date(NOW.getTime() - minutes * 60_000);
const MB = 1024 * 1024;

export const people = ['Maya Lindqvist', 'Jonas Weber', 'Priya Nair', 'Sofia Marin'];

export const conversations: Conversation[] = [
  {
    id: 'jonas',
    name: 'Jonas Weber',
    presence: 'online',
    time: '10:31',
    unread: 2,
    messages: [
      { id: 'j1', text: 'Did the new cups arrive?', time: 'Yesterday', status: 'read' },
      { id: 'j2', author: 'Jonas Weber', text: 'Yes, two boxes. One cup is broken.', time: '10:24' },
      { id: 'j3', text: 'Please take a picture, I will write to them.', time: '10:26', status: 'read' },
      { id: 'j4', author: 'Jonas Weber', text: 'Done, it is in Files.' },
      { id: 'j5', author: 'Jonas Weber', text: 'Shall I put the rest on the shelf?', time: '10:31' },
    ],
  },
  {
    id: 'priya',
    name: 'Priya Nair',
    presence: 'away',
    time: '09:58',
    unread: 0,
    messages: [
      { id: 'p1', author: 'Priya Nair', text: 'The mint is nearly gone. I would order twenty bags.', time: '09:40' },
      { id: 'p2', text: 'Make it thirty, the weather turns.', time: '09:58', status: 'read' },
    ],
  },
  { id: 'sofia', name: 'Sofia Marin', presence: 'offline', time: 'Mon', unread: 0, messages: [{ id: 's1', author: 'Sofia Marin', text: 'The pictures for the tasting box are ready.', time: 'Mon' }] },
  { id: 'omar', name: 'Omar Haddad', presence: 'busy', time: 'Mon', unread: 0, messages: [] },
];

export const ROOM = 512 * MB;

export const files: FileEntry[] = [
  { id: 'f1', name: 'Pictures', parent: null, kind: 'folder', size: 0, changed: addDays(TODAY, -1), by: 'Jonas Weber' },
  { id: 'f2', name: 'Tasting box', parent: 'f1', kind: 'folder', size: 0, changed: addDays(TODAY, -4), by: 'Sofia Marin' },
  { id: 'f3', name: 'Suppliers', parent: null, kind: 'folder', size: 0, changed: addDays(TODAY, -12), by: 'Maya Lindqvist' },
  { id: 'f4', name: 'broken-cup.jpg', parent: 'f1', kind: 'image', size: 3.4 * MB, changed: TODAY, by: 'Jonas Weber' },
  { id: 'f5', name: 'box-front.jpg', parent: 'f2', kind: 'image', size: 8.1 * MB, changed: addDays(TODAY, -4), by: 'Sofia Marin' },
  { id: 'f6', name: 'box-open.jpg', parent: 'f2', kind: 'image', size: 7.6 * MB, changed: addDays(TODAY, -4), by: 'Sofia Marin' },
  { id: 'f7', name: 'Mint, terms.pdf', parent: 'f3', kind: 'text', size: 0.4 * MB, changed: addDays(TODAY, -40), by: 'Maya Lindqvist' },
  { id: 'f8', name: 'Prices next year.csv', parent: null, kind: 'table', size: 18_400, changed: addDays(TODAY, -2), by: 'Maya Lindqvist' },
  { id: 'f9', name: 'Opening hours.txt', parent: null, kind: 'text', size: 900, changed: addDays(TODAY, -31), by: 'Priya Nair' },
];

const go = (id: string): string => `#/templates/${id}`;

export const notifications: Notice[] = [
  { id: 'n1', icon: 'cart', title: 'A new order came in', text: 'It waits to be packed.', at: ago(4), read: false, href: go('orders?status=New') },
  { id: 'n2', icon: 'chat', title: 'Jonas wrote to you', text: 'Shall I put the rest on the shelf?', at: ago(26), read: false, href: go('inbox') },
  { id: 'n3', icon: 'user-plus', title: 'Tom was invited', text: 'The link works for a week.', at: ago(60 * 26), read: false, href: go('people') },
  { id: 'n4', icon: 'chart', title: 'Your week in figures', text: 'The report is ready.', at: ago(60 * 24 * 3), read: true, href: go('reports') },
  { id: 'n5', icon: 'card', title: 'Your plan was paid', text: 'The receipt is in the settings.', at: ago(60 * 24 * 9), read: true, href: go('settings') },
];

export const tasks: StartTask[] = [
  { id: 't1', title: 'Create the workspace', text: '', icon: 'home', done: true, action: 'Create' },
  { id: 't2', title: 'Fill in your profile', text: 'So others see who writes.', icon: 'person', done: false, action: 'Open', href: go('settings') },
  { id: 't3', title: 'Invite the first people', text: 'It is made for more than one.', icon: 'user-plus', done: false, action: 'Invite', href: go('people') },
  { id: 't4', title: 'Allow notifications', text: 'Quiet hours are already on.', icon: 'bell', done: false, action: 'Allow' },
];

export const calendars: CalendarSource[] = [
  { id: 'shop', name: 'Shop', color: 1 },
  { id: 'team', name: 'Team', color: 2 },
  { id: 'fairs', name: 'Fairs', color: 3 },
];

const first = startOfMonth(TODAY);
const on = (offset: number, title: string, source: string, time?: string): PlannedEvent => ({ id: `${source}-${offset}-${title}`, title, date: addDays(first, offset), time, source, color: calendars.find((entry) => entry.id === source)?.color });

export const events: PlannedEvent[] = [
  on(2, 'Tea delivery', 'shop', '08:30'),
  on(4, 'Team breakfast', 'team', '09:00'),
  on(9, 'Count the shelves', 'shop', '17:00'),
  on(11, 'Harbour fair', 'fairs'),
  on(12, 'Harbour fair', 'fairs'),
  on(12, 'Jonas is away', 'team'),
  on(16, 'Tasting evening', 'shop', '18:30'),
  on(18, 'Team breakfast', 'team', '09:00'),
  on(23, 'Tea delivery', 'shop', '08:30'),
  { ...on(0, 'Plan next week', 'team', '16:00'), id: 'today', date: TODAY },
];

export const board: WorkColumn[] = [
  {
    id: 'next',
    title: 'Next',
    cards: [
      { id: 'w1', title: 'Write the text for the tasting box', person: 'Sofia Marin', label: { text: 'Website', tone: 'accent' } },
      { id: 'w2', title: 'Ask three mint growers for prices', person: 'Priya Nair', label: { text: 'Buying', tone: 'warning' } },
      { id: 'w3', title: 'Repair the counter light', person: 'Jonas Weber' },
    ],
  },
  {
    id: 'doing',
    title: 'Doing',
    limit: 3,
    cards: [
      { id: 'w4', title: 'New pictures of the glass teapot', person: 'Sofia Marin', label: { text: 'Website', tone: 'accent' } },
      { id: 'w5', title: 'Return the broken cups', person: 'Jonas Weber', label: { text: 'Buying', tone: 'warning' }, note: 'The picture is in Files.' },
    ],
  },
  { id: 'done', title: 'Done', cards: [{ id: 'w6', title: 'Opening hours for the holidays', person: 'Maya Lindqvist' }] },
];
