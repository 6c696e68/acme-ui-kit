import type { Feature } from '../components/site/Features';
import type { Testimonial } from '../components/site/Proof';
import type { Post } from '../components/site/Blog';
import type { IconName } from '../components/Icon';
import { day } from '../lib/dates';

/* Invented content for the website blocks and templates. */

export const features: Feature[] = [
  { icon: 'bolt', title: 'Fast on any line', text: 'Messages arrive before you look up, also on a train.' },
  { icon: 'lock', title: 'Private by design', text: 'Encrypted on your device. We cannot read along.' },
  { icon: 'cloud', title: 'Everywhere at once', text: 'Start on the phone, go on at the desk, lose nothing.' },
  { icon: 'users', title: 'Made for teams', text: 'Rooms, roles and guests, ready in a minute.' },
  { icon: 'search', title: 'Found in a second', text: 'Every message and file, from the first day on.' },
  { icon: 'plug', title: 'Works with your tools', text: 'Orders, builds and bookings arrive as messages.' },
];

export const customers: Array<{ name: string; icon: IconName }> = [
  { name: 'Northwind Tea', icon: 'cup' },
  { name: 'Fieldnote', icon: 'leaf' },
  { name: 'Brightly', icon: 'bulb' },
  { name: 'Harbour', icon: 'globe' },
  { name: 'Paperlane', icon: 'doc' },
];

export const figures = [
  { value: '48 ms', label: 'until a message arrives' },
  { value: '99.98%', label: 'of the year on air' },
  { value: '120', label: 'countries' },
  { value: '4.9 / 5', label: 'from 2,300 reviews' },
];

export const steps = [
  { title: 'Create a workspace', text: 'A name and an email are enough.' },
  { title: 'Invite the people', text: 'Send a link. They are in with one press.' },
  { title: 'Say hello', text: 'The first room is already there.' },
];

export const quotes: Testimonial[] = [
  { quote: 'We stopped forwarding mail the same week. The orders come in where we talk about them.', name: 'Ines Moreau', role: 'Owner, Northwind Tea' },
  { quote: 'The first tool my parents and my developers both understood without a word from me.', name: 'Tomás Rivera', role: 'Founder, Fieldnote' },
  { quote: 'Search alone was worth the move. I find in seconds what took us an afternoon.', name: 'Aiko Tanaka', role: 'Head of support, Brightly' },
];

export const questions = [
  { question: 'Can I try it without a card?', answer: 'Yes. The free plan has no end date, and we ask for a card only when you choose a paid one.' },
  { question: 'What happens when I leave?', answer: 'You take everything with you as plain files. We delete our copy thirty days later.' },
  { question: 'Do guests count as people?', answer: 'No. Up to twenty guests for each room are free on every paid plan.' },
  { question: 'Is there a price for schools?', answer: 'Schools and charities pay half. Write to us from your school address.' },
];

export const plans = [
  { name: 'Free', note: 'For a family or a first try.', monthly: 0, yearly: 0, features: ['Up to 5 people', '10 GB for files', '90 days of search'] },
  { name: 'Team', note: 'For a shop, a studio, a school.', monthly: 600, yearly: 480, unit: 'per person', featured: true, features: ['As many people as you like', '200 GB for files', 'All of your history', 'Guests and roles'] },
  { name: 'Business', note: 'For companies with rules to follow.', monthly: 1400, yearly: 1200, unit: 'per person', features: ['Everything in Team', 'Single sign-on', 'Records and exports', 'Answers within the hour'] },
];

/** What each plan has, row by row. A text, or yes and no. */
export const comparison: Array<{ id: string; what: string; values: Array<string | boolean> }> = [
  { id: 'people', what: 'People', values: ['5', 'No limit', 'No limit'] },
  { id: 'files', what: 'Files', values: ['10 GB', '200 GB', '2 TB'] },
  { id: 'guests', what: 'Guests', values: [false, true, true] },
  { id: 'roles', what: 'Roles', values: [false, true, true] },
  { id: 'sso', what: 'Single sign-on', values: [false, false, true] },
  { id: 'support', what: 'Support', values: ['Mail', 'Mail and chat', 'Within the hour'] },
];

export const posts: Post[] = [
  { slug: 'quiet-hours', title: 'Why quiet hours are on from the first day', excerpt: 'A messenger should know when to be silent. How we chose the times, and what we left to you.', topic: 'Product', date: day(2026, 11, 14), minutes: 6, author: 'Maya Lindqvist', tint: 2, icon: 'moon' },
  { slug: 'search', title: 'Search that forgives a typo', excerpt: 'Accents, half words and swapped letters: what it takes to find what people mean.', topic: 'Engineering', date: day(2026, 10, 27), minutes: 9, author: 'Jonas Weber', tint: 5, icon: 'search' },
  { slug: 'tea', title: 'A tea shop with nine people and one inbox', excerpt: 'How Northwind Tea moved its orders into a room, and got its evenings back.', topic: 'Customers', date: day(2026, 10, 9), minutes: 4, author: 'Priya Nair', tint: 'night', icon: 'cup' },
  { slug: 'keys', title: 'Passkeys, explained at the kitchen table', excerpt: 'No password to remember and none to steal. What really happens when you press the button.', topic: 'Security', date: day(2026, 9, 21), minutes: 5, author: 'Jonas Weber', tint: 2, icon: 'key' },
  { slug: 'rooms', title: 'Rooms are not channels', excerpt: 'The small difference that keeps a conversation small.', topic: 'Product', date: day(2026, 8, 30), minutes: 7, author: 'Maya Lindqvist', tint: 5, icon: 'chat' },
];
