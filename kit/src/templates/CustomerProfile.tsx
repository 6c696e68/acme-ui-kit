import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Alert } from '../components/Alert';
import { Avatar } from '../components/Avatar';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card, StatTile } from '../components/Card';
import { Sparkline } from '../components/Charts';
import { TagInput } from '../components/Combobox';
import { DataTable } from '../components/DataTable';
import { EmptyState } from '../components/EmptyState';
import { Field } from '../components/Field';
import { Textarea } from '../components/Input';
import { Link, Stack } from '../components/Primitives';
import { PageHeader } from '../components/Shell';
import { Tabs } from '../components/Tabs';
import { CommentThread } from '../components/Thread';
import { formatCurrency, formatDate } from '../lib/format';
import { PageState, type PageStateProps } from './PageState';
import { kept, orderTotal, STATUS_TONES, type Order } from './shop';
import './CustomerProfile.css';
import './examples.css';

type Customer = { id: string; name: string; email: string; groups: string[] };

export type CustomerProfileProps = PageStateProps & {
  customer: Customer | null;
  orders: Order[];
  notes: { id: string; author: string; time: string; text: string }[];
  onNote: (customerId: string, text: string) => Promise<void>;
  onGroups: (customerId: string, groups: string[]) => Promise<void>;
};

type ViewProps = Pick<CustomerProfileProps, 'orders' | 'notes' | 'onNote' | 'onGroups'> & { customer: Customer };

/** One buyer: who they are, what they ordered and what the team noted about them. */
export function CustomerProfile({ customer, orders, notes, onNote, onGroups, loading, error, onRetry }: CustomerProfileProps) {
  if (error || loading) return <PageState title="Customer" loading={loading} error={error} onRetry={onRetry} />;
  if (!customer) {
    return (
      <Stack gap={20}>
        <Header />
        <Card>
          <EmptyState icon="person" title="Customer not found." />
        </Card>
      </Stack>
    );
  }
  // Drafts and messages belong to one buyer.
  return <CustomerProfileView key={customer.id} customer={customer} orders={orders} notes={notes} onNote={onNote} onGroups={onGroups} />;
}

function Header() {
  return <PageHeader title="Customer" note="Orders and notes of one buyer. Workspace roles stay in Users." />;
}

/** What became of the last change of the groups, for the groups that came in as `came`. */
type Change = { came: string; request?: object; shown?: string[]; refused?: string[]; done?: boolean; duplicate?: boolean };

/** The groups of the buyer: a change is shown at once and taken back when it is refused. */
function Groups({ customer, onGroups }: Pick<ViewProps, 'customer' | 'onGroups'>) {
  const came = JSON.stringify(customer.groups);
  const [change, setChange] = useState<Change>({ came });
  // Other groups clear everything, the waiting request too; the sent ones coming back are not other groups.
  if (change.came !== came) setChange(change.shown && JSON.stringify(change.shown) === came ? { ...change, came, shown: undefined } : { came });
  const groups = change.shown ?? customer.groups;
  const { refused, done, duplicate } = change;
  const [pending, setPending] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const refocus = useRef(false);

  // The field is disabled while it is saved, which drops the focus.
  useEffect(() => {
    if (pending || !refocus.current) return;
    refocus.current = false;
    if (document.activeElement === document.body) input.current?.focus();
  }, [pending]);

  const submit = async (next: string[]) => {
    if (pending) return;
    const before = change.shown;
    const request = {};
    // The answer counts only while its request is still there.
    const settle = (result: (current: Change) => Partial<Change>) => setChange((current) => (current.request === request ? { ...current, ...result(current) } : current));
    refocus.current = true;
    setChange({ came, request, shown: next });
    setPending(true);
    try {
      await onGroups(customer.id, [...next]);
      settle(() => ({ done: true }));
    } catch {
      settle((current) => ({ shown: current.came === came ? before : undefined, refused: next }));
    } finally {
      setPending(false);
    }
  };

  return (
    <Card>
      <Stack gap={12}>
        <Field label="Groups" error={duplicate ? 'Group already added.' : undefined} hint="Press Enter to add one.">
          <TagInput
            ref={input}
            value={groups}
            disabled={pending}
            placeholder="Add a group"
            onChange={(next) => void submit(next)}
            onReject={() => setChange((current) => ({ ...current, done: false, duplicate: true }))}
          />
        </Field>
        {refused ? (
          <Alert
            tone="danger"
            title="Groups not saved. Try again."
            action={
              <Button size="sm" onClick={() => void submit(refused)}>
                Try again
              </Button>
            }
          />
        ) : null}
        <p className="ui-customer-done" role="status">
          {done ? 'Groups updated.' : ''}
        </p>
      </Stack>
    </Card>
  );
}

function Notes({ customer, notes, onNote }: Pick<ViewProps, 'customer' | 'notes' | 'onNote'>) {
  const [text, setText] = useState('');
  const [problem, setProblem] = useState('');
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    const note = text.trim();
    setDone(false);
    if (!note) {
      setProblem('Write a note.');
      area.current?.focus();
      return;
    }
    setProblem('');
    setPending(true);
    try {
      await onNote(customer.id, note);
      setText('');
      setDone(true);
    } catch {
      setProblem('Note not saved. Try again.');
    } finally {
      setPending(false);
      area.current?.focus();
    }
  };

  return (
    <Card>
      <Stack gap={20}>
        {notes.length ? <CommentThread label="Notes" comments={notes} /> : <EmptyState size="sm" icon="compose" title="No notes yet." />}
        <form className="ui-customer-form" onSubmit={submit} noValidate>
          <Field label="New note" error={problem || undefined}>
            <Textarea
              ref={area}
              value={text}
              readOnly={pending}
              onChange={(value) => {
                setText(value);
                setProblem('');
                setDone(false);
              }}
            />
          </Field>
          <div className="ui-example-row ui-customer-send">
            <p className="ui-customer-done" role="status">
              {done ? 'Note added.' : ''}
            </p>
            <Button type="submit" variant="primary" loading={pending}>
              Add note
            </Button>
          </div>
        </form>
      </Stack>
    </Card>
  );
}

const isCount = (value: number): boolean => Number.isSafeInteger(value) && value >= 0;

/** Adds up cents; nothing when a part or a sum on the way cannot be counted exactly. */
const sumOf = (amounts: (number | null)[]): number | null =>
  amounts.reduce<number | null>((sum, amount) => (sum !== null && amount !== null && isCount(amount) && Number.isSafeInteger(sum + amount) ? sum + amount : null), 0);

const amountOf = (order: Order): number | null =>
  sumOf([...order.lines.map(({ product, count }) => (isCount(product.price) && isCount(count) ? product.price * count : null)), order.shipping]) === null ? null : orderTotal(order);

const money = (amount: number | null): string => (amount === null ? '—' : formatCurrency(amount));

function CustomerProfileView({ customer, orders, notes, onNote, onGroups }: ViewProps) {
  const [tab, setTab] = useState<'orders' | 'notes'>('orders');
  // Only this buyer's orders, whatever else the props still hold.
  const oldest = orders.filter((order) => order.email === customer.email).sort((a, b) => a.placed.getTime() - b.placed.getTime());
  const paid = kept(oldest);
  // Every order is drawn, those paid back too; a line with a gap would mislead.
  const line = oldest.map(amountOf).filter((amount) => amount !== null);

  return (
    <Stack gap={20}>
      <Header />
      <div className="ui-customer">
        <div className="ui-customer-grid">
          <Stack gap={16}>
            <Card>
              <div className="ui-customer-who">
                <Avatar name={customer.name} size="xl" decorative />
                <h2>{customer.name}</h2>
                <Link href={`mailto:${customer.email}`}>{customer.email}</Link>
                <Badge tone="accent">{notes.length === 1 ? '1 note' : `${notes.length} notes`}</Badge>
              </div>
            </Card>
            <Groups customer={customer} onGroups={onGroups} />
            <StatTile label="Order value" value={money(sumOf(paid.map(amountOf)))} note={paid.length === 1 ? '1 order' : `${paid.length} orders`}>
              {line.length && line.length === oldest.length ? <Sparkline label={`Order value, oldest first: ${line.map(money).join(', ')}`} values={line} width={240} height={48} /> : null}
            </StatTile>
          </Stack>
          <div className="ui-customer-activity">
            <Tabs
              label="Customer activity"
              value={tab}
              onChange={setTab}
              keepMounted
              items={[
                {
                  value: 'orders',
                  label: 'Orders',
                  content: (
                    <Card flush>
                      <DataTable
                        label="Orders"
                        rows={[...oldest].reverse()}
                        rowKey={(order) => order.id}
                        empty={<EmptyState size="sm" icon="receipt" title="No orders yet." />}
                        columns={[
                          {
                            key: 'id',
                            header: 'Order',
                            render: (order) => (
                              <span className="ui-customer-order">
                                <b>#{order.id}</b>
                                <span>{formatDate(order.placed)}</span>
                              </span>
                            ),
                          },
                          { key: 'status', header: 'Status', render: (order) => <Badge tone={STATUS_TONES[order.status]}>{order.status}</Badge> },
                          { key: 'total', header: 'Total', align: 'end', render: (order) => money(amountOf(order)) },
                        ]}
                      />
                    </Card>
                  ),
                },
                { value: 'notes', label: 'Notes', content: <Notes customer={customer} notes={notes} onNote={onNote} /> },
              ]}
            />
          </div>
        </div>
      </div>
    </Stack>
  );
}
