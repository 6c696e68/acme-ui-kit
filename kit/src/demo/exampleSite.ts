import type { Swatch } from '../components/ColorSwatches';
import type { IconName } from '../components/Icon';
import type { Feature } from '../components/site/Features';
import type { ChatMessage } from '../components/Thread';
import { conversations, people } from './app';
import { memberName } from './examples';
import { features, figures, plans } from './site';

/* The data each messaging product example starts from, by screen. */

const tour = (icon: IconName, title: string, text: string): Feature => ({ ...features.find((feature) => feature.icon === icon)!, title, text });

const messages: ChatMessage[] = conversations.find((conversation) => conversation.id === 'jonas')!.messages;

const chapters: { id: string; title: string; note: string; icon: IconName }[] = [
  { id: 'chat', title: 'Keep a conversation', note: 'Read the thread.', icon: 'users' },
  { id: 'voice', title: 'Listen back', note: 'Play a sample note.', icon: 'cloud' },
];

const swatches: Swatch[] = (
  [
    ['blue', 'Blue'],
    ['violet', 'Violet'],
    ['teal', 'Teal'],
  ] as const
).map(([accent, label]) => ({ value: accent, label, accent }));

export const exampleSite = {
  N5: {
    plans: plans.map(({ name, monthly }) => ({ name, monthly })),
    features: [tour('users', 'Rooms', 'Organize a room.'), tour('search', 'Search', 'Find a message.'), tour('plug', 'Tools', 'Read updates in chat.')],
    people,
  },
  N6: { messages, levels: [0.2, 0.6, 0.4, 0.9, 0.5, 0.8, 0.3, 0.4, 0.2], transcript: 'Shall I put the rest on the shelf?', chapters, swatches },
  N7: {
    samples: [
      { id: 'js', label: 'JavaScript', read: 'room.messages[0]', write: 'room.messages.push("Hello")' },
      { id: 'py', label: 'Python', read: 'room["messages"][0]', write: 'room["messages"].append("Hello")' },
    ],
    steps: [
      { title: 'Pick a language', text: 'Choose JavaScript or Python.' },
      { title: 'Read a message', text: 'Read the first message.' },
      { title: 'Write a message', text: 'Add Hello to the room.' },
    ],
    topics: [
      { id: 'local', question: 'Does this send?', answer: 'No. These are local examples.' },
      { id: 'languages', question: 'Which languages?', answer: 'JavaScript and Python.' },
    ],
  },
  N8: {
    years: [
      { id: 'y1', year: 'Year 1', title: 'Rooms', note: 'Start with a room.' },
      { id: 'y2', year: 'Year 2', title: 'Files', note: 'Add shared files.' },
    ],
    team: (
      [
        ['m1', 'Design', 'Room layouts'],
        ['m2', 'Engineering', 'Messaging'],
        ['m3', 'Support', 'Help'],
        ['m5', 'Design', 'Icons'],
      ] as const
    ).map(([id, group, note]) => ({ id, name: memberName(id), group, note })),
    figures: figures.slice(0, 2),
    roles: [
      { id: 'r1', title: 'Product designer', group: 'Design', note: 'Shape the room list.' },
      { id: 'r2', title: 'App engineer', group: 'Engineering', note: 'Build message views.' },
      { id: 'r3', title: 'Support lead', group: 'Support', note: 'Guide the help team.' },
      { id: 'r4', title: 'Icon designer', group: 'Design', note: 'Draw the app icons.' },
    ],
  },
};
