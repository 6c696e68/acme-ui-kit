import { useEffect, useRef, useState } from 'react';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button, IconButton } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { Field } from '../components/Field';
import type { IconName } from '../components/Icon';
import { NumberInput } from '../components/Input';
import { ProgressRing } from '../components/Meter';
import { Text, Tile, VisuallyHidden } from '../components/Primitives';
import { NativeSelect } from '../components/Select';
import { PageHeader } from '../components/Shell';
import { Table } from '../components/Table';
import { PageState, type PageStateProps } from './PageState';
import type { Product } from './shop';
import './examples.css';
import './StockCount.css';

type Bin = { id: string; items: { product: Product; expected: number; actual: number | null }[]; finished: boolean };

export type StockCountProps = PageStateProps & {
  bins: Bin[];
  onCount: (next: { bin: string; counts: Record<string, number> }) => Promise<void>;
};

const ICONS: Record<string, IconName> = { Tea: 'cup', Tableware: 'box', Tools: 'wand' };

const isCount = (value: number | null): value is number => value !== null && Number.isSafeInteger(value) && value >= 0;
// `Number` reads "" as 0; an empty field is uncounted, not bad text.
const isText = (raw: string): boolean => raw.trim() !== '' && !Number.isFinite(Number(raw.trim().replace(',', '.')));
/** The data of a bin: what was typed or saved over it holds only while this stays the same. */
const dataOf = (bin: Bin): string => JSON.stringify([bin.finished, bin.items.map((item) => [item.product.id, item.expected, item.actual])]);
/** What was typed over a bin, by product; `bad` lines hold text that is not a number. */
type Work = { of: string; values: Record<string, number | null>; bad: string[]; saved: boolean };
const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

function Difference({ expected, actual }: { expected: number; actual: number | null }) {
  if (!isCount(actual)) return <Badge variant="outline">Not counted</Badge>;
  const gap = actual - expected;
  if (gap === 0) return <Badge tone="positive" icon="check">0, matches</Badge>;
  return <Badge tone={gap < 0 ? 'danger' : 'warning'}>{gap < 0 ? `−${-gap} short` : `+${gap} over`}</Badge>;
}

export function StockCount({ bins, onCount, loading, error, onRetry }: StockCountProps) {
  const [chosen, setChosen] = useState('');
  // By bin; a line without an entry shows what the bin came with.
  const [work, setWork] = useState<Record<string, Work>>({});
  const [pending, setPending] = useState(false);
  const [note, setNote] = useState<{ bin: string; of: string; kind: 'missing' | 'refused' | 'saved' } | null>(null);
  const [advance, setAdvance] = useState<{ id: string } | null>(null);
  const writing = useRef(false);
  const inputs = useRef(new Map<string, HTMLInputElement>());
  const submit = useRef<HTMLButtonElement>(null);
  const result = useRef<HTMLDivElement>(null);

  const bin = bins.find((entry) => entry.id === chosen) ?? bins[0];
  const items = bin?.items ?? [];
  const lockedBin = (entry: Bin): boolean => entry.finished || Boolean(work[entry.id]?.saved);
  const locked = bin ? lockedBin(bin) : false;
  const countOf = (id: string): number | null => {
    const draft = bin ? work[bin.id]?.values[id] : undefined;
    return draft !== undefined ? draft : (items.find((item) => item.product.id === id)?.actual ?? null);
  };
  const isBad = (id: string): boolean => Boolean(bin && work[bin.id]?.bad.includes(id));

  // New data for a bin drops what was typed and said over the old.
  if (!loading && !error) {
    const replaced = (id: string, of: string): boolean => bins.some((entry) => entry.id === id && dataOf(entry) !== of);
    if (Object.entries(work).some(([id, entry]) => replaced(id, entry.of))) {
      setWork(Object.fromEntries(Object.entries(work).filter(([id, entry]) => !replaced(id, entry.of))));
    }
    // A save that came back as a finished bin is still the save that was made.
    if (note && replaced(note.bin, note.of) && !(note.kind === 'saved' && bins.find((entry) => entry.id === note.bin)?.finished)) setNote(null);
  }
  const done = items.filter((item) => isCount(countOf(item.product.id))).length;
  const complete = items.length > 0 && done === items.length;
  const short = items.filter((item) => (countOf(item.product.id) ?? item.expected) < item.expected).length;
  const kind = note && note.bin === bin?.id ? note.kind : null;

  // Runs after the count that Enter committed is on screen.
  useEffect(() => {
    if (!advance) return;
    const index = items.findIndex((item) => item.product.id === advance.id);
    const value = countOf(advance.id);
    if (index < 0 || isBad(advance.id) || (value !== null && !isCount(value))) return;
    const next = items[index + 1];
    if (next) inputs.current.get(next.product.id)?.focus();
    else if (complete) submit.current?.focus();
  }, [advance]);

  // The button that was pressed goes away with the lock; the focus goes to what came of it.
  useEffect(() => {
    if (note?.kind === 'saved') result.current?.focus();
  }, [note]);

  if (loading || error) return <PageState title="Stock count" loading={loading} error={error} onRetry={onRetry} />;

  const edit = (change: (entry: Work) => Partial<Work>) => {
    if (!bin) return;
    const of = dataOf(bin);
    setWork((before) => {
      const entry = before[bin.id]?.of === of ? before[bin.id]! : { of, values: {}, bad: [], saved: false };
      return { ...before, [bin.id]: { ...entry, ...change(entry) } };
    });
  };

  const setCount = (id: string, value: number | null) => {
    edit((entry) => ({ values: { ...entry.values, [id]: value }, bad: entry.bad.filter((other) => other !== id) }));
    setNote(null);
  };

  // NumberInput drops text it cannot read; the line then counts as not counted until it is typed again.
  const refuse = (id: string) => {
    edit((entry) => ({ values: { ...entry.values, [id]: null }, bad: [...entry.bad.filter((other) => other !== id), id] }));
    setNote(null);
  };

  const send = async () => {
    if (!bin || locked || writing.current) return;
    const of = dataOf(bin);
    const wrong = items.find((item) => !isCount(countOf(item.product.id)));
    if (wrong) {
      setNote(countOf(wrong.product.id) === null && !isBad(wrong.product.id) ? { bin: bin.id, of, kind: 'missing' } : null);
      inputs.current.get(wrong.product.id)?.focus();
      return;
    }
    const counts = Object.fromEntries(items.map((item) => [item.product.id, countOf(item.product.id) as number]));
    writing.current = true;
    setPending(true);
    setNote(null);
    try {
      await onCount({ bin: bin.id, counts });
      edit(() => ({ saved: true }));
      setNote({ bin: bin.id, of, kind: 'saved' });
    } catch {
      setNote({ bin: bin.id, of, kind: 'refused' });
    } finally {
      writing.current = false;
      setPending(false);
    }
  };

  return (
    <div className="ui-example-stack ui-stock">
      <PageHeader title="Stock count" note="Count a bin and check the differences." />
      {bin ? (
        <>
          <Card>
            <div className="ui-stock-head">
              <Field label="Bin">
                <NativeSelect
                  options={bins.map((entry) => ({ value: entry.id, label: `${capital(entry.id)}${lockedBin(entry) ? ', counted' : ''}` }))}
                  value={bin.id}
                  disabled={pending}
                  onChange={(id) => {
                    setChosen(id);
                    setNote(null);
                  }}
                />
              </Field>
              {items.length > 0 ? (
                <div className="ui-example-row">
                  <ProgressRing label="Counted lines" value={done} max={items.length} size={72} tone={complete ? 'positive' : 'accent'}>
                    {done}/{items.length}
                  </ProgressRing>
                  <div>
                    <Text weight="medium">{complete ? 'All lines counted' : `${items.length - done} left to count`}</Text>
                    <Text size="small" tone="muted">
                      {short === 0 ? 'No line is short' : `${short} ${short === 1 ? 'line is' : 'lines are'} short`}
                    </Text>
                  </div>
                </div>
              ) : null}
            </div>
          </Card>
          {items.length === 0 ? (
            <Card>
              <EmptyState size="sm" icon="box" title="No lines in this bin." />
            </Card>
          ) : (
            <>
              <Card flush>
                <Table label="Bin count" className="ui-stock-table">
                  <thead>
                    <tr>
                      <th scope="col">Product</th>
                      <th scope="col" data-align="end">
                        Expected
                      </th>
                      <th scope="col">Actual</th>
                      <th scope="col">Difference</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map(({ product, expected }) => {
                      const value = countOf(product.id);
                      return (
                        <tr key={`${bin.id}.${product.id}`}>
                          <th scope="row">
                            <span className="ui-stock-product">
                              <Tile icon={ICONS[product.category] ?? 'box'} size="sm" tone="soft" />
                              <span>{product.name}</span>
                            </span>
                          </th>
                          <td data-align="end" data-cell="expected">
                            <span className="ui-stock-expected" aria-hidden="true">
                              Expected{' '}
                            </span>
                            {expected}
                          </td>
                          <td data-cell="actual">
                            <div className="ui-stock-actual">
                              <Field
                                label={
                                  <span className="ui-stock-label">
                                    Actual <VisuallyHidden>count of {product.name}</VisuallyHidden>
                                  </span>
                                }
                                error={isBad(product.id) || (value !== null && !isCount(value)) ? 'Enter a whole count of zero or more.' : undefined}
                              >
                                <NumberInput
                                  // Its own text in progress belongs to the data it was typed over.
                                  key={dataOf(bin)}
                                  ref={(node) => {
                                    if (node) inputs.current.set(product.id, node);
                                    else inputs.current.delete(product.id);
                                  }}
                                  value={value}
                                  step={1}
                                  readOnly={locked || pending}
                                  onChange={(next) => setCount(product.id, next)}
                                  onBlur={(event) => {
                                    if (!locked && !pending && isText(event.currentTarget.value)) refuse(product.id);
                                  }}
                                  onKeyDown={(event) => {
                                    if (event.key !== 'Enter' || locked || pending) return;
                                    if (!isText(event.currentTarget.value)) return setAdvance({ id: product.id });
                                    // Keeps the text in the field to be corrected.
                                    event.preventDefault();
                                    refuse(product.id);
                                  }}
                                />
                              </Field>
                              {locked ? null : (
                                <IconButton
                                  size="sm"
                                  variant="ghost"
                                  icon="refresh"
                                  label={`Reset ${product.name}`}
                                  disabled={pending || (value === null && !isBad(product.id))}
                                  onClick={() => {
                                    setCount(product.id, null);
                                    inputs.current.get(product.id)?.focus();
                                  }}
                                />
                              )}
                            </div>
                          </td>
                          <td data-cell="difference">
                            <Difference expected={expected} actual={value} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
              </Card>
              {kind === 'refused' ? (
                <Alert
                  tone="danger"
                  title="Count not saved. Try again."
                  action={
                    <Button size="sm" onClick={send}>
                      Try again
                    </Button>
                  }
                />
              ) : null}
              <div className="ui-example-row ui-stock-foot">
                <div ref={result} tabIndex={-1} role="status">
                  {kind === 'saved' ? <Text weight="medium">Count saved.</Text> : null}
                  {kind === 'missing' ? <Text tone="danger">Count every line.</Text> : null}
                </div>
                {locked ? (
                  <Badge tone="positive" icon="lock">
                    Counted
                  </Badge>
                ) : (
                  <Button ref={submit} variant="primary" loading={pending} onClick={send}>
                    Submit count
                  </Button>
                )}
              </div>
            </>
          )}
        </>
      ) : (
        <Card>
          <EmptyState icon="box" title="No bins assigned." />
        </Card>
      )}
    </div>
  );
}
