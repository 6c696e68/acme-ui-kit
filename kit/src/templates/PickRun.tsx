import { useEffect, useRef, useState } from 'react';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Checkbox } from '../components/Choice';
import { EmptyState } from '../components/EmptyState';
import { List, ListRow } from '../components/List';
import { Text } from '../components/Primitives';
import { Progress } from '../components/Progress';
import { PageHeader } from '../components/Shell';
import { Stepper } from '../components/Steps';
import { useMediaQuery } from '../lib/useMediaQuery';
import { PageState, type PageStateProps } from './PageState';
import type { Order, Product } from './shop';
import './admin.css';
import './examples.css';
import './PickRun.css';

export type PickRunProps = PageStateProps & {
  orders: Order[];
  aisle: Record<string, string>;
  onFinish: (orderIds: string[]) => Promise<void>;
};

type Split = { orderId: string; customer: string; count: number };
type Stop = { product: Product; units: number; exact: boolean; splits: Split[] };

const isCount = (value: number): boolean => Number.isSafeInteger(value) && value >= 0;

/** One stop for each product of the orders being packed, its orders in the order they came in. */
function stopsOf(orders: Order[]): Stop[] {
  const stops = new Map<string, Stop>();
  for (const order of orders) {
    for (const { product, count } of order.lines) {
      const stop = stops.get(product.id) ?? { product, units: 0, exact: true, splits: [] };
      // Each line is checked before it is added: 1.5 and 0.5 would pass as 2.
      stop.exact &&= isCount(count);
      stop.units += count;
      const split = stop.splits.find((entry) => entry.orderId === order.id);
      if (split) split.count += count;
      else stop.splits.push({ orderId: order.id, customer: order.customer, count });
      stops.set(product.id, stop);
    }
  }
  return [...stops.values()];
}

const unitsText = (count: number): string => `${count} ${count === 1 ? 'unit' : 'units'}`;

/** The orders, products and counts of a run, however they are listed: picks belong to these alone. */
const runOf = (orders: Order[]): string =>
  JSON.stringify(orders.map((order) => JSON.stringify([order.id, order.lines.map((line) => [line.product.id, line.count])])).sort());

type Run = { of: string; at: number; picked: string[]; note: 'missing' | 'refused' | 'complete' | null };

export function PickRun({ orders, aisle, onFinish, loading, error, onRetry }: PickRunProps) {
  const [stored, setRun] = useState<Run>({ of: '', at: 0, picked: [], note: null });
  const [pending, setPending] = useState(false);
  const writing = useRef(false);
  const heading = useRef<HTMLElement>(null);
  const result = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const narrow = useMediaQuery('(max-width: 40em)');

  const packing = orders.filter((order) => order.status === 'Packing' && order.lines.length > 0);
  const of = runOf(packing);
  // While loading or failed the orders are not there to compare.
  const run: Run = loading || error || stored.of === of ? stored : { of, at: 0, picked: [], note: null };
  if (run !== stored) setRun(run);
  const { at, picked, note } = run;
  // Bound to the run on screen, so a write that ends late does not mark the next one.
  const update = (change: Partial<Run>) => setRun((now) => (now.of === of ? { ...now, ...change } : now));
  const unsorted = stopsOf(packing);
  const aisleOf = (id: string): string => (Object.hasOwn(aisle, id) ? (aisle[id] ?? '') : '');
  const lost = unsorted.filter((stop) => !aisleOf(stop.product.id));
  // Past the safe integers a sum rounds, so such a run is not offered.
  const inexact = unsorted.filter((stop) => !stop.exact || !isCount(stop.units));
  const stops = [...unsorted].sort((a, b) => aisleOf(a.product.id).localeCompare(aisleOf(b.product.id), 'en', { numeric: true }) || a.product.id.localeCompare(b.product.id, 'en', { numeric: true }));
  const index = Math.min(at, Math.max(0, stops.length - 1));
  const stop = stops[index];
  const done = stops.filter((entry) => picked.includes(entry.product.id)).length;
  const complete = note === 'complete';

  useEffect(() => {
    if (moved.current) heading.current?.focus();
    moved.current = false;
  }, [at]);

  // The button that was pressed goes dead with the lock; the focus goes to what came of it.
  useEffect(() => {
    if (complete) result.current?.focus();
  }, [complete]);

  if (loading || error) return <PageState title="Picking" loading={loading} error={error} onRetry={onRetry} />;

  const go = (to: number) => {
    moved.current = true;
    update({ at: to });
  };

  const finish = async () => {
    if (writing.current || complete) return;
    if (done < stops.length) {
      update({ note: 'missing' });
      return;
    }
    writing.current = true;
    setPending(true);
    update({ note: null });
    try {
      await onFinish([...new Set(packing.map((order) => order.id))]);
      update({ note: 'complete' });
    } catch {
      update({ note: 'refused' });
    } finally {
      writing.current = false;
      setPending(false);
    }
  };

  const header = <PageHeader title="Picking" note="Gather several orders, aisle by aisle." />;

  if (!stop || lost.length > 0 || inexact.length > 0) {
    return (
      <div className="ui-example-stack">
        {header}
        {stop ? (
          <>
            {lost.map(({ product }) => (
              <Alert key={product.id} tone="danger" title={`Missing aisle for ${product.name}.`} />
            ))}
            {inexact.map(({ product }) => (
              <Alert key={product.id} tone="danger" title={`Check the count for ${product.name}.`} />
            ))}
          </>
        ) : (
          <Card>
            <EmptyState icon="checks" title="No orders to pick." />
          </Card>
        )}
      </div>
    );
  }

  const isPicked = picked.includes(stop.product.id);
  const check = (
    <div key="picked" className="ui-pick-check">
      <Checkbox
        label="Picked"
        checked={isPicked}
        disabled={pending || complete}
        onChange={(on) => {
          update({ picked: on ? [...picked, stop.product.id] : picked.filter((id) => id !== stop.product.id), note: null });
        }}
      />
    </div>
  );
  const previous = (
    <Button key="previous" icon="chevron-left" disabled={index === 0} onClick={() => go(index - 1)}>
      Previous
    </Button>
  );
  const next = (
    <Button key="next" iconEnd="chevron" disabled={index === stops.length - 1} onClick={() => go(index + 1)}>
      Next
    </Button>
  );

  return (
    <div className="ui-example-stack ui-pick">
      {header}
      <Card>
        <div className="ui-example-stack">
          <Stepper step={index + 1} count={stops.length} label={`Aisle ${aisleOf(stop.product.id)}`} />
          <div className="ui-pick-progress">
            <Progress label="Stops picked" value={done} max={stops.length} tone={done === stops.length ? 'positive' : 'accent'} />
            <Text as="span" size="small" tone="muted">
              {done} of {stops.length}
            </Text>
          </div>
        </div>
      </Card>
      <Card
        flush
        className="ui-pick-stop"
        footer={
          <div className="ui-pick-actions">
            {narrow ? [check, previous, next] : [previous, check, next]}
            <Button key="finish" className="ui-pick-finish" variant="primary" icon="checks" loading={pending} disabled={complete} onClick={finish}>
              Finish run
            </Button>
          </div>
        }
      >
        <div className="ui-main-aside">
          <div className="ui-pick-product">
            <div className="ui-example-art ui-pick-art" aria-hidden="true">
              <span className={stop.product.category === 'Tableware' ? 'ui-example-tea' : 'ui-example-pack'} />
            </div>
            <div className="ui-pick-facts">
              <Badge tone="accent" icon="pin">
                Aisle {aisleOf(stop.product.id)}
              </Badge>
              <Text ref={heading} as="h2" size="title" tabIndex={-1}>
                {stop.product.name}
              </Text>
              <Text size="lead" weight="semibold">
                {unitsText(stop.units)}
              </Text>
              {isPicked ? (
                <Badge tone="positive" icon="check">
                  In the cart
                </Badge>
              ) : (
                <Badge variant="outline">Still on the shelf</Badge>
              )}
            </div>
          </div>
          <div className="ui-pick-splits">
            <Text as="h2" weight="semibold">
              Order splits
            </Text>
            <List inset divided>
              {stop.splits.map((split) => (
                <ListRow key={split.orderId} title={split.customer} description={split.orderId} trailing={<Badge>×{split.count}</Badge>} />
              ))}
            </List>
          </div>
        </div>
      </Card>
      {note === 'refused' ? (
        <Alert
          tone="danger"
          title="Run not finished. Try again."
          action={
            <Button size="sm" onClick={finish}>
              Try again
            </Button>
          }
        />
      ) : null}
      <div ref={result} tabIndex={-1} role="status">
        {complete ? <Alert tone="positive" title="Run complete." /> : null}
        {note === 'missing' ? <Text tone="danger">Pick every stop.</Text> : null}
      </div>
    </div>
  );
}
