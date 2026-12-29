import { useEffect, useRef, useState } from 'react';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Checkbox, ChoiceCard, RadioGroup } from '../components/Choice';
import { ConfirmDialog } from '../components/Dialog';
import { EmptyState } from '../components/EmptyState';
import { Field } from '../components/Field';
import { DescriptionList } from '../components/List';
import { Stack, Text, Tile } from '../components/Primitives';
import { PageHeader } from '../components/Shell';
import { Steps } from '../components/Steps';
import { formatCurrency } from '../lib/format';
import { PageState, type PageStateProps } from './PageState';
import type { Order, OrderLine } from './shop';
import './ReturnIntake.css';

type ReturnIntakeCondition = 'sealed' | 'damaged';

export type ReturnIntakeProps = PageStateProps & {
  order: Order | null;
  onReceive: (next: { orderId: string; items: { id: string; condition: ReturnIntakeCondition }[] }) => Promise<void>;
};

const STAGES = ['Choose items', 'Inspect', 'Receipt'];
const CONDITIONS = {
  sealed: { title: 'Sealed', note: 'Unopened, as it was sent', icon: 'box', tone: 'positive' },
  damaged: { title: 'Damaged', note: 'Broken, opened or marked', icon: 'alert', tone: 'warning' },
} as const;

const worth = ({ product, count }: OrderLine): number => product.price * count;
const iconOf = ({ product }: OrderLine) => (product.category === 'Tea' ? 'leaf' : product.category === 'Tableware' ? 'cup' : 'box');

// Goods can be valued only in whole cents and whole counts that add up safely.
const countable = (lines: OrderLine[]): boolean =>
  lines.every(({ product, count }) => Number.isSafeInteger(product.price) && product.price >= 0 && Number.isSafeInteger(count) && count > 0) &&
  Number.isSafeInteger(lines.reduce((sum, line) => sum + worth(line), 0));

/** Takes back the goods of a delivered order: choose lines, say how they arrived, record them. */
export function ReturnIntake({ order, loading, error, onRetry, onReceive }: ReturnIntakeProps) {
  if (loading || error) return <PageState title="Returns" loading={loading} error={error} onRetry={onRetry} />;
  if (order?.status !== 'Delivered' || !order.lines.length || !countable(order.lines)) {
    return (
      <Stack gap={20}>
        <PageHeader title="Returns" />
        <Card>
          <EmptyState icon="reply" title="No items eligible for return." />
        </Card>
      </Stack>
    );
  }
  // Picks and a recorded return belong to these lines of this order: other ones start over.
  const identity = JSON.stringify([order.id, order.lines.map(({ product, count }) => [product.id, product.price, count])]);
  return <ReturnIntakeView key={identity} order={order} onReceive={onReceive} />;
}

function ReturnIntakeView({ order, onReceive }: { order: Order; onReceive: ReturnIntakeProps['onReceive'] }) {
  const [stage, setStage] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [conditions, setConditions] = useState<ReadonlyMap<string, ReturnIntakeCondition>>(new Map());
  const [problem, setProblem] = useState('');
  const [asking, setAsking] = useState(false);
  const [recorded, setRecorded] = useState(false);
  const heading = useRef<HTMLElement>(null);
  const moved = useRef(false);

  // The order of the order, whatever order the boxes were ticked in.
  const chosen = order.lines.filter((line) => selected.includes(line.product.id));
  const goods = chosen.reduce((sum, line) => sum + worth(line), 0);
  const unclassified = chosen.find((line) => !conditions.has(line.product.id))?.product.id;

  // The new stage is announced by its title; a finished return too, once the dialog has let go.
  useEffect(() => {
    if (moved.current) heading.current?.focus();
    moved.current = false;
  }, [stage]);
  useEffect(() => {
    if (recorded && !asking) heading.current?.focus();
  }, [recorded, asking]);

  const go = (to: number) => {
    moved.current = true;
    setProblem('');
    setStage(to);
  };
  const next = () => {
    if (!chosen.length) setProblem('Choose an item.');
    else if (stage === 1 && unclassified) setProblem('Choose a condition for each item.');
    else go(stage + 1);
  };
  const toggle = (id: string, on: boolean) => {
    setProblem('');
    setSelected((all) => (on ? [...all, id] : all.filter((entry) => entry !== id)));
    if (!on) setConditions((all) => new Map([...all].filter(([entry]) => entry !== id)));
  };
  const record = async () => {
    try {
      await onReceive({ orderId: order.id, items: chosen.map(({ product }) => ({ id: product.id, condition: conditions.get(product.id)! })) });
    } catch {
      // The dialog stays open and says so; its button tries again.
      throw new Error('Return not recorded. Try again.');
    }
    setRecorded(true);
  };

  return (
    <Stack gap={20}>
      <PageHeader title="Returns" note={`Order #${order.id} from ${order.customer}, delivered. Nothing is refunded or restocked here.`} />
      <div className="ui-return">
        <Steps orientation="vertical" label="Progress of the return" current={recorded ? STAGES.length : stage} items={STAGES.map((label) => ({ label }))} />
        <Card
          footer={
            <div className="ui-return-actions">
              {recorded ? null : (
                <>
                  <Button variant="ghost" disabled={stage === 0} onClick={() => go(stage - 1)}>
                    Back
                  </Button>
                  {stage < 2 ? (
                    <Button variant="primary" onClick={next}>
                      Continue
                    </Button>
                  ) : (
                    <Button variant="primary" onClick={() => setAsking(true)}>
                      Record return
                    </Button>
                  )}
                </>
              )}
              <div role="status">
                {recorded ? (
                  <span className="ui-return-done">
                    <Tile icon="check" size="sm" tone="positive" />
                    Return recorded.
                  </span>
                ) : null}
              </div>
            </div>
          }
        >
          <Stack gap={16}>
            <Text as="h2" size="heading" className="ui-return-heading" ref={heading} tabIndex={-1}>
              {STAGES[stage]}
            </Text>
            {stage === 0 ? (
              <>
                <Field group label="What came back" error={problem}>
                  <div className="ui-return-lines">
                    {order.lines.map((line) => (
                      <div key={line.product.id} className="ui-return-line">
                        <Tile icon={iconOf(line)} tone="soft" />
                        <Checkbox
                          label={line.product.name}
                          description={`${line.count} × ${formatCurrency(line.product.price)}`}
                          checked={selected.includes(line.product.id)}
                          onChange={(on) => toggle(line.product.id, on)}
                        />
                        <span className="ui-return-worth">{formatCurrency(worth(line))}</span>
                      </div>
                    ))}
                  </div>
                </Field>
                <Text size="small" tone="muted" role="status">
                  {chosen.length} of {order.lines.length} items chosen
                </Text>
              </>
            ) : null}
            {stage === 1
              ? chosen.map(({ product }) => (
                  <Field key={product.id} group label={product.name} error={product.id === unclassified ? problem : ''}>
                    <RadioGroup
                      className="ui-return-choices"
                      value={conditions.get(product.id) ?? null}
                      onChange={(condition) => {
                        setProblem('');
                        setConditions((all) => new Map(all).set(product.id, condition as ReturnIntakeCondition));
                      }}
                    >
                      {Object.entries(CONDITIONS).map(([value, { title, note, icon }]) => (
                        <ChoiceCard key={value} value={value} title={title} description={note} icon={icon} />
                      ))}
                    </RadioGroup>
                  </Field>
                ))
              : null}
            {stage === 2 ? (
              <>
                <DescriptionList
                  items={[
                    ...chosen.map((line) => {
                      const { title, tone } = CONDITIONS[conditions.get(line.product.id)!];
                      return {
                        term: line.product.name,
                        value: (
                          <span className="ui-return-receipt">
                            <Badge tone={tone}>{title}</Badge>
                            {formatCurrency(worth(line))}
                          </span>
                        ),
                      };
                    }),
                    { term: 'Goods value', value: <span className="ui-return-total">{formatCurrency(goods)}</span> },
                  ]}
                />
                <Text size="small" tone="muted">
                  Goods only, without shipping.
                </Text>
              </>
            ) : null}
          </Stack>
        </Card>
      </div>
      <ConfirmDialog open={asking} title="Record return?" confirmLabel="Record return" onClose={() => setAsking(false)} onConfirm={record}>
        {chosen.length === 1 ? '1 item' : `${chosen.length} items`}, goods value {formatCurrency(goods)}.
      </ConfirmDialog>
    </Stack>
  );
}
