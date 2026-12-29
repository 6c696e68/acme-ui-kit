import { useEffect, useRef, useState } from 'react';
import { Alert } from '../components/Alert';
import { Button, IconButton } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { Field } from '../components/Field';
import { NumberInput } from '../components/Input';
import { List, ListRow } from '../components/List';
import { Stack, Text, VisuallyHidden } from '../components/Primitives';
import { Progress } from '../components/Progress';
import { Band } from '../components/site/Band';
import { formatCurrency } from '../lib/format';
import { PageState, type PageStateProps } from './PageState';
import type { OrderLine, Product } from './shop';
import './admin.css';
import './examples.css';
import './ShopBasket.css';

export type ShopBasketProps = PageStateProps & {
  lines: OrderLine[];
  /** How many units of each product there are, by its id. */
  stock: Record<string, number>;
  fee: number;
  /** The amount of goods from which shipping is free. */
  freeAt: number;
  shopHref: string;
  checkoutHref?: string;
  /** Replaces the saved basket; reject to say it did not happen. */
  onSave: (lines: OrderLine[]) => Promise<void>;
};

/** `row` tells apart lines of one product and stays with its line through remove and undo. */
type DraftLine = { row: string; product: Product; count: number | null };

type State = {
  /** Counts the times the data was replaced; what belongs to older data is dropped. */
  generation: number;
  /** The stock last received, and how often it has changed. */
  limits: string;
  revision: number;
  /** The lines last received, and the lines that count as saved. */
  seen: string;
  clean: string;
  /** The lines sent to be saved and not yet seen back, oldest first. */
  sent: string[];
  draft: DraftLine[];
  removed: { line: DraftLine; index: number }[];
  pending: boolean;
  failed: boolean;
  saved: boolean;
};

const signature = (lines: OrderLine[] | DraftLine[]): string => JSON.stringify(lines.map(({ product, count }) => [product.id, product.name, product.category, product.price, count]));

const start = (lines: OrderLine[], limits: string, generation: number): State => {
  const draft = lines.map(({ product, count }, index) => ({ row: JSON.stringify([product.id, lines.slice(0, index).filter((line) => line.product.id === product.id).length]), product, count }));
  const seen = signature(draft);
  return { generation, limits, revision: 0, seen, clean: seen, sent: [], draft, removed: [], pending: false, failed: false, saved: false };
};

const counted = (value: number | null, most: number): value is number => value !== null && Number.isSafeInteger(value) && value > 0 && value <= most;
const amount = (value: number): boolean => Number.isSafeInteger(value) && value >= 0;

type ViewProps = Omit<ShopBasketProps, keyof PageStateProps>;

function Basket({ lines, stock, fee, freeAt, shopHref, checkoutHref, onSave }: ViewProps) {
  const mostOf = (id: string): number => {
    const most = Object.hasOwn(stock, id) ? (stock[id] ?? 0) : 0;
    return Number.isSafeInteger(most) ? most : 0;
  };
  const limits = JSON.stringify(lines.map(({ product }) => mostOf(product.id)));
  const [held, setState] = useState<State>(() => start(lines, limits, 0));
  const [unreadable, setUnreadable] = useState<ReadonlySet<string>>(new Set());
  const [focus, setFocus] = useState<string | null>(null);
  const saving = useRef<number | null>(null);
  const fields = useRef(new Map<string, HTMLInputElement>());
  const undoButton = useRef<HTMLButtonElement>(null);
  const saveButton = useRef<HTMLButtonElement>(null);

  let state = held;
  const received = signature(lines);
  if (received !== held.seen) {
    // Only what a save has sent is its answer, once; anything else replaces what is on screen.
    const answered = held.sent.indexOf(received);
    state = answered >= 0 ? { ...held, seen: received, clean: received, sent: held.sent.slice(answered + 1) } : start(lines, limits, held.generation + 1);
    setState(state);
  } else if (limits !== held.limits) {
    // New stock replaces text typed against the old, for good: it does not return with the old stock.
    state = { ...held, limits, revision: held.revision + 1 };
    setState(state);
  }
  const { draft, removed, pending, failed, saved, generation, revision } = state;

  useEffect(() => {
    if (focus === null) return;
    if (focus === 'undo') undoButton.current?.focus();
    else fields.current.get(focus)?.focus();
    setFocus(null);
  }, [focus]);

  const rows = draft.map((line) => {
    const { id } = line.product;
    const most = mostOf(id);
    const key = `${generation}:${revision}:${line.row}`;
    const twice = draft.some((other) => other !== line && other.product.id === id);
    return { ...line, most, key, twice, ok: !twice && !unreadable.has(key) && counted(line.count, most) && amount(line.product.price) };
  });

  // Every count is checked first: two wrong ones must not add up to a right one.
  let goods: number | null = rows.every((row) => row.ok) && amount(fee) && amount(freeAt) ? 0 : null;
  for (const row of rows) {
    if (goods === null) break;
    goods += row.product.price * (row.count ?? 0);
    if (!Number.isSafeInteger(goods)) goods = null;
  }
  const shipping = goods === null ? 0 : goods > 0 && goods < freeAt ? fee : 0;
  if (goods !== null && !Number.isSafeInteger(goods + shipping)) goods = null;

  const dirty = signature(draft) !== state.clean;

  const edit = (change: (now: State) => Partial<State>) => setState((now) => ({ ...now, ...change(now), failed: false, saved: false }));

  const remove = (index: number) => {
    const line = draft[index];
    if (!line) return;
    const next = rows[index + 1];
    // Uncommitted text leaves with its field.
    setUnreadable((now) => new Set([...now].filter((key) => key !== rows[index]?.key)));
    edit((now) => ({ draft: now.draft.filter((_, at) => at !== index), removed: [...now.removed, { line, index }] }));
    setFocus(next ? next.row : 'undo');
  };

  const undo = () => {
    const last = removed[removed.length - 1];
    if (!last) return;
    edit((now) => ({ draft: [...now.draft.slice(0, last.index), last.line, ...now.draft.slice(last.index)], removed: now.removed.slice(0, -1) }));
    setFocus(last.line.row);
  };

  const save = async () => {
    if (saving.current === generation || goods === null) return;
    saving.current = generation;
    const sent = draft.map(({ product, count }) => ({ product, count: count as number }));
    const snapshot = signature(sent);
    const mine = (change: (now: State) => Partial<State>) => setState((now) => (now.generation === generation ? { ...now, pending: false, ...change(now) } : now));
    setState((now) => ({ ...now, sent: [...now.sent, snapshot], pending: true, failed: false, saved: false }));
    try {
      await onSave(sent);
      mine(() => ({ clean: snapshot, saved: true }));
    } catch {
      // Only one save runs at a time, so a refused one is the last sent.
      mine((now) => ({ failed: true, sent: now.sent.slice(0, -1) }));
    } finally {
      if (saving.current === generation) saving.current = null;
    }
  };

  const retry = () => {
    saveButton.current?.focus();
    void save();
  };

  if (lines.length === 0 && draft.length === 0 && removed.length === 0 && !saved) {
    return (
      <Stack gap={20}>
        <Text as="h1" size="title">
          Basket
        </Text>
        <Card>
          <EmptyState icon="cart" title="Your basket is empty." action={<Button href={shopHref}>Shop more</Button>} />
        </Card>
      </Stack>
    );
  }

  const checkout = checkoutHref !== undefined && draft.length > 0;
  const blocked = dirty || goods === null || pending;

  return (
    <div className="ui-example-stack">
      <div className="ui-example-row ui-basket-head">
        <Text as="h1" size="title">
          Basket
        </Text>
        <Button variant="ghost" iconEnd="arrow-right" href={shopHref}>
          Shop more
        </Button>
      </div>
      <div className="ui-basket">
        <Card className="ui-basket-progress">
          {goods === null ? (
            <Text as="p" size="small">
              Correct the quantities to see the totals.
            </Text>
          ) : (
            <Stack gap={10}>
              <Progress label="Free shipping" value={freeAt > 0 ? goods : 1} max={freeAt > 0 ? freeAt : 1} tone={goods >= freeAt ? 'positive' : 'accent'} />
              <Text as="p" size="small" role="status">
                {goods >= freeAt ? 'Shipping is free' : `${formatCurrency(freeAt - goods)} to free shipping`}
              </Text>
            </Stack>
          )}
        </Card>

        <Card className="ui-basket-lines">
          {rows.length ? (
            <List divided>
              {rows.map((row, index) => (
                <ListRow
                  key={row.row}
                  className="ui-basket-row"
                  title={row.product.name}
                  description={`${formatCurrency(row.product.price)} each`}
                  trailing={
                    <>
                      <Field
                        label={
                          <>
                            Quantity <VisuallyHidden>of {row.product.name}</VisuallyHidden>
                          </>
                        }
                        error={row.ok ? undefined : row.twice ? 'Listed more than once. Remove one.' : `Enter 1 to ${row.most} whole ${row.most === 1 ? 'unit' : 'units'}.`}
                      >
                        <NumberInput
                          key={row.key}
                          ref={(node) => {
                            if (node) fields.current.set(row.row, node);
                            else fields.current.delete(row.row);
                          }}
                          value={row.count}
                          step={1}
                          readOnly={pending}
                          onChange={(count) => {
                            setUnreadable((now) => new Set([...now].filter((key) => key !== row.key)));
                            edit((now) => ({ draft: now.draft.map((line, at) => (at === index ? { ...line, count } : line)) }));
                          }}
                          onInput={(event) => {
                            const text = event.currentTarget.value.trim().replace(',', '.');
                            const bad = !Number.isFinite(Number(text));
                            setUnreadable((now) => new Set(bad ? [...now, row.key] : [...now].filter((key) => key !== row.key)));
                          }}
                        />
                      </Field>
                      <IconButton className="ui-basket-remove" size="sm" icon="close" label={`Remove ${row.product.name}`} disabled={pending} onClick={() => remove(index)} />
                    </>
                  }
                />
              ))}
            </List>
          ) : (
            <Text as="p">Your basket is empty.</Text>
          )}
          <div className="ui-example-row ui-basket-undo" data-shown={removed.length ? '' : undefined}>
            {removed.length ? (
              <Button ref={undoButton} size="sm" icon="refresh" disabled={pending} onClick={undo}>
                Undo
              </Button>
            ) : null}
            <Text as="p" size="small" tone="muted" role="status">
              {removed.length ? `Removed ${removed[removed.length - 1]?.line.product.name}.` : ''}
            </Text>
          </div>
        </Card>

        <div className="ui-basket-side">
          <Card flush>
            <dl className="ui-sums">
              <div>
                <dt>Goods</dt>
                <dd>{goods === null ? '—' : formatCurrency(goods)}</dd>
              </div>
              <div>
                <dt>Shipping</dt>
                <dd>{goods === null ? '—' : goods > 0 && shipping === 0 ? 'Free' : formatCurrency(shipping)}</dd>
              </div>
              <div>
                <dt>Total</dt>
                <dd>{goods === null ? '—' : formatCurrency(goods + shipping)}</dd>
              </div>
            </dl>
          </Card>
          <Stack gap={8}>
            <Button ref={saveButton} block variant={dirty || !checkout ? 'primary' : 'secondary'} loading={pending} disabled={goods === null} onClick={() => void save()}>
              Save basket
            </Button>
            {checkout ? (
              <Button block variant={blocked ? 'secondary' : 'primary'} disabled={blocked} href={checkoutHref}>
                Checkout
              </Button>
            ) : null}
            <Text as="p" size="small" tone="muted" role="status">
              {saved && !dirty ? 'Basket saved.' : checkout && dirty && goods !== null ? 'Save the basket to check out.' : ''}
            </Text>
            {failed ? (
              <Alert
                tone="danger"
                title="Basket not saved. Try again."
                action={
                  <Button size="sm" onClick={retry}>
                    Try again
                  </Button>
                }
              />
            ) : null}
          </Stack>
        </div>
      </div>
    </div>
  );
}

export function ShopBasket({ loading, error, onRetry, ...rest }: ShopBasketProps) {
  return <Band>{loading || error ? <PageState title="Basket" loading={loading} error={error} onRetry={onRetry} /> : <Basket {...rest} />}</Band>;
}
