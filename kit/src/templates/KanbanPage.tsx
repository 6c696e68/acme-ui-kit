import { useState } from 'react';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { ConfirmDialog, Dialog, Drawer } from '../components/Dialog';
import { Field, FormActions } from '../components/Field';
import { Form } from '../components/Form';
import { Input, Textarea } from '../components/Input';
import { Kanban, moveCard, type KanbanCard, type KanbanColumn } from '../components/Kanban';
import { Stack } from '../components/Primitives';
import { Select } from '../components/Select';
import { PageHeader } from '../components/Shell';
import { Tag, type TagTone } from '../components/Tag';
import { needed } from '../lib/rules';
import { useForm } from '../lib/useForm';
import { PageState, type PageStateProps } from './PageState';

export type WorkCard = KanbanCard & { person: string; label?: { text: string; tone: TagTone }; note?: string };
export type WorkColumn = KanbanColumn<WorkCard>;
type CardValues = { title: string; person: string; note: string };

type KanbanPageDataProps = {
  title: string;
  columns: WorkColumn[];
  people: string[];
  /** The board after each change, to keep it somewhere. */
  onChange: (columns: WorkColumn[]) => void;
};

export type KanbanPageProps = PageStateProps & KanbanPageDataProps;

function CardForm({ initial, people, action, onSubmit, onCancel }: { initial: CardValues; people: string[]; action: string; onSubmit: (values: CardValues) => void; onCancel: () => void }) {
  const form = useForm<CardValues>({ initial, validate: ({ title }) => ({ title: needed(title, 'what is to be done') }), onSubmit: (values) => onSubmit({ ...values, title: values.title.trim() }) });
  return (
    <Form form={form} aria-label={action}>
      <Field label="What is to be done" error={form.errors.title}>
        <Input {...form.bind('title')} />
      </Field>
      <Field label="Who">
        <Select options={people.map((name) => ({ value: name, label: name }))} value={form.values.person} onChange={(person) => form.set('person', person)} />
      </Field>
      <Field label="Notes" optional>
        <Textarea {...form.bind('note')} rows={4} />
      </Field>
      <FormActions>
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary">
          {action}
        </Button>
      </FormActions>
    </Form>
  );
}

/** The work of a team on one board. */
export function KanbanPage({ title, columns, people, onChange, loading, error, onRetry }: KanbanPageProps) {
  if (error || loading) return <PageState title={title} loading={loading} error={error} onRetry={onRetry} />;
  return <KanbanPageView title={title} columns={columns} people={people} onChange={onChange} />;
}

function KanbanPageView({ title, columns, people, onChange }: KanbanPageDataProps) {
  const [board, setBoard] = useState(columns);
  const [adding, setAdding] = useState<string | null>(null);
  const [open, setOpen] = useState<WorkCard | null>(null);
  const [leaving, setLeaving] = useState<WorkCard | null>(null);
  const change = (next: WorkColumn[]) => {
    setBoard(next);
    onChange(next);
  };
  const edit = (id: string, next: (card: WorkCard) => WorkCard[]) => change(board.map((column) => ({ ...column, cards: column.cards.flatMap((card) => (card.id === id ? next(card) : [card])) })));
  // What a card shows is made here, so the data stays plain.
  const drawn = board.map((column) => ({
    ...column,
    cards: column.cards.map((card) => ({
      ...card,
      content: (
        <span className="ui-work">
          {card.label ? (
            <Tag size="sm" tone={card.label.tone}>
              {card.label.text}
            </Tag>
          ) : null}
          <Avatar name={card.person} size="xs" />
        </span>
      ),
    })),
  }));
  const count = board.reduce((sum, column) => sum + column.cards.length, 0);
  return (
    <Stack gap={20}>
      <PageHeader
        title={title}
        note={count === 1 ? '1 card' : `${count} cards`}
        actions={
          <Button variant="primary" icon="plus" disabled={board.length === 0} onClick={() => setAdding(board[0]?.id ?? null)}>
            New card
          </Button>
        }
      />
      <Kanban label={title} columns={drawn} onMove={(id, to, index) => change(moveCard(board, id, to, index))} onOpen={(card) => setOpen(card)} onAdd={setAdding} />
      <Dialog open={adding !== null} onClose={() => setAdding(null)} size="sm" title="New card" description={`It goes to ${board.find((column) => column.id === adding)?.title ?? 'the board'}.`}>
        <CardForm
          action="Add the card"
          people={people}
          initial={{ title: '', person: people[0] ?? '', note: '' }}
          onCancel={() => setAdding(null)}
          onSubmit={(values) => {
            change(board.map((column) => (column.id === adding ? { ...column, cards: [...column.cards, { ...values, id: `card-${Date.now()}` }] } : column)));
            setAdding(null);
          }}
        />
      </Dialog>
      <Drawer
        open={open !== null}
        onClose={() => setOpen(null)}
        title="Card"
        footer={
          <Button variant="danger" icon="trash" onClick={() => setLeaving(open)}>
            Delete the card
          </Button>
        }
      >
        {open ? (
          <CardForm
            key={open.id}
            action="Save"
            people={people}
            initial={{ title: open.title, person: open.person, note: open.note ?? '' }}
            onCancel={() => setOpen(null)}
            onSubmit={(values) => {
              edit(open.id, ({ content: _, ...card }) => [{ ...card, ...values }]);
              setOpen(null);
            }}
          />
        ) : null}
      </Drawer>
      <ConfirmDialog
        danger
        open={leaving !== null}
        onClose={() => setLeaving(null)}
        title={`Delete ${leaving?.title ?? 'the card'}?`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (!leaving) return;
          edit(leaving.id, () => []);
          setOpen(null);
        }}
      >
        This cannot be undone.
      </ConfirmDialog>
    </Stack>
  );
}
