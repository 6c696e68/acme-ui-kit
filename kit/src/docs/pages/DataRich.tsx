import { useState } from 'react';
import { Avatar } from '../../components/Avatar';
import { Badge } from '../../components/Badge';
import { CalendarMonth, type CalendarEvent } from '../../components/CalendarMonth';
import { Card } from '../../components/Card';
import { Code, Terminal } from '../../components/Code';
import { Kanban, moveCard, type KanbanColumn } from '../../components/Kanban';
import { Grid, Stack } from '../../components/Primitives';
import { ChatThread, CommentThread, Composer, type ChatMessage, type Comment } from '../../components/Thread';
import { Timeline } from '../../components/Timeline';
import { Tree } from '../../components/Tree';
import { WaveBars } from '../../components/WaveBars';
import { DocPage, Example, Section } from '../Demo';

const card = (id: string, title: string, tag: string, person: string) => ({
  id,
  title,
  content: (
    <Stack direction="row" justify="between" align="center" gap={8}>
      <Badge>{tag}</Badge>
      <Avatar name={person} size="xs" />
    </Stack>
  ),
});

const BOARD: KanbanColumn[] = [
  { id: 'todo', title: 'To do', cards: [card('k1', 'Write the holiday newsletter', 'Content', 'Maya Osei'), card('k2', 'Check return labels', 'Support', 'Omar Haddad')] },
  { id: 'doing', title: 'In progress', limit: 2, cards: [card('k3', 'New size guide', 'Design', 'Sofia Marin')] },
  { id: 'done', title: 'Done', cards: [card('k4', 'Restock candles', 'Stock', 'Jonas Weber')] },
];

const on = (date: number, title: string, time?: string, color?: CalendarEvent['color']): CalendarEvent => ({ id: `${date}-${title}`, title, time, color, date: new Date(2026, 11, date) });
const EVENTS = [on(3, 'Stock count', '09:00'), on(9, 'Team lunch', '12:30', 3), on(9, 'Supplier call', '10:00'), on(9, 'Photo shoot', '14:00', 5), on(9, 'Review', '16:30', 2), on(17, 'Newsletter goes out', '08:00', 5), on(24, 'Shop closed', undefined, 2), on(25, 'Shop closed', undefined, 2)];

const LEVELS = Array.from({ length: 44 }, (_, index) => 0.25 + 0.7 * Math.abs(Math.sin(index * 0.7) * Math.cos(index * 0.23)));

export function DataRich() {
  const [board, setBoard] = useState(BOARD);
  const [day, setDay] = useState<Date | null>(null);
  const [played, setPlayed] = useState(0.35);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 'm1', author: 'Maya Osei', text: 'The new size guide is up for review.' },
    { id: 'm2', author: 'Maya Osei', text: 'Can you look at the table on phones?', time: '10:24' },
    { id: 'm3', text: 'Looks right to me. I would make the first column stay in place.', time: '10:31', status: 'read' },
  ]);
  const [comments, setComments] = useState<Comment[]>([
    { id: 'c1', author: 'Jonas Weber', time: '2 hours ago', text: 'Should the total include shipping here?', replies: [{ id: 'c2', author: 'Linh Dang', time: '1 hour ago', text: 'Yes, the invoice does too.' }] },
    { id: 'c3', author: 'Sofia Marin', time: '20 minutes ago', text: 'The customer asked for gift wrapping.' },
  ]);

  return (
    <DocPage title="Boards, code and conversations" lead="Larger parts for screens where people plan, build and talk.">
      <Section title="Board" note="Drag a card with a mouse. With the keyboard, focus a card and press Alt with an arrow key; on a touch screen use the menu of the card.">
        <Example layout="block" code={`<Kanban
  label="Work"
  columns={columns}
  onMove={(card, to, index) => setColumns(moveCard(columns, card, to, index))}
/>`}>
          <Kanban label="Work" columns={board} onMove={(id, to, index) => setBoard(moveCard(board, id, to, index))} />
        </Example>
      </Section>
      <Section title="Month" note="When a day holds more than fits, the rest is one press away. On a phone the days show dots.">
        <Example layout="block">
          <CalendarMonth month={new Date(2026, 11, 1)} events={EVENTS} today={new Date(2026, 11, 28)} selected={day} onSelectDay={setDay} />
        </Example>
      </Section>
      <Section title="Timeline and tree">
        <Grid min={300} gap={16}>
          <Card title="Order #4210">
            <Timeline
              label="History of order 4210"
              items={[
                { id: 't1', title: 'Order placed', time: 'Mon 09:12', icon: 'cart' },
                { id: 't2', title: 'Payment received', time: 'Mon 09:13', icon: 'card', tone: 'positive', children: 'Card ending in 4242' },
                { id: 't3', title: 'Packed and handed over', time: 'Tue 15:40', icon: 'truck', tone: 'accent' },
                { id: 't4', title: 'Delivered', time: 'Expected Thu', icon: 'home', pending: true },
              ]}
            />
          </Card>
          <Card title="Files">
            <Tree
              label="Project files"
              defaultExpanded={['src', 'components']}
              defaultSelected="button"
              nodes={[
                { id: 'src', label: 'src', icon: 'folder', children: [{ id: 'components', label: 'components', icon: 'folder', children: [{ id: 'button', label: 'Button.tsx', icon: 'doc' }, { id: 'card', label: 'Card.tsx', icon: 'doc' }] }, { id: 'lib', label: 'lib', icon: 'folder', children: [{ id: 'format', label: 'format.ts', icon: 'doc' }] }] },
                { id: 'package', label: 'package.json', icon: 'doc', end: '1.2 KB' },
              ]}
            />
          </Card>
        </Grid>
      </Section>
      <Section title="Code and terminal">
        <Example layout="column">
          <Code
            title="orders.ts"
            numbered
            marked={[3]}
            code={`export async function refund(order: Order, amount: number) {
  if (amount > order.total) throw new RangeError('More than was paid');
  const refund = await api.post(\`/orders/\${order.id}/refunds\`, { amount });
  return refund.id;
}`}
          />
          <Terminal lines={[{ kind: 'input', text: 'npm run check' }, { text: 'Tokens are consistent.' }, { text: 'Tests passed', kind: 'success' }, { text: 'warning: 1 file is larger than 500 kB', kind: 'error' }]} />
        </Example>
      </Section>
      <Section title="Conversations" note="Enter sends, Shift and Enter starts a new line.">
        <Grid min={300} gap={16}>
          <Card title="Chat">
            <Stack gap={16}>
              <ChatThread label="Chat with Maya Osei" messages={messages} />
              <Composer label="Message to Maya Osei" onSend={(text) => setMessages([...messages, { id: `m${messages.length + 1}`, text, time: 'Now', status: 'sent' }])} />
            </Stack>
          </Card>
          <Card title="Comments">
            <CommentThread
              label="Comments on the order"
              comments={comments}
              onReply={(id, text) =>
                setComments(comments.map((comment) => (comment.id === id ? { ...comment, replies: [...(comment.replies ?? []), { id: `${id}-${(comment.replies ?? []).length + 1}`, author: 'You', time: 'Now', text }] } : comment)))
              }
            />
          </Card>
        </Grid>
      </Section>
      <Section title="Recording" note="Press inside the shape, or use the arrow keys, to play from there.">
        <Example layout="block">
          <WaveBars label="Voice note from Maya" levels={LEVELS} progress={played} onSeek={setPlayed} />
        </Example>
      </Section>
    </DocPage>
  );
}
