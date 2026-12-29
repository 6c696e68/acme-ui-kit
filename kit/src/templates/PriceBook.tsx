import { useEffect, useRef, useState } from 'react';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button, IconButton } from '../components/Button';
import { Card } from '../components/Card';
import { BarList } from '../components/Charts';
import { Switch } from '../components/Choice';
import { EmptyState } from '../components/EmptyState';
import { Field, FormActions, FormRow, FormSection } from '../components/Field';
import { MoneyInput } from '../components/MaskedInput';
import { Stack, Text, VisuallyHidden } from '../components/Primitives';
import { PageHeader } from '../components/Shell';
import { Slider } from '../components/Slider';
import { formatCurrency } from '../lib/format';
import { PageState, type PageStateProps } from './PageState';
import type { Product } from './shop';
import './admin.css';
import './examples.css';
import './PriceBook.css';

export type PriceBookProps = PageStateProps & {
  products: Product[];
  /** The saved trade price of each product id, in cents. */
  trade: Record<string, number>;
  /** What each product id costs, in cents. */
  cost: Record<string, number>;
  /** Takes only the valid prices that differ from the saved ones; rejects to keep the draft. */
  onSave: (changed: Record<string, number>) => Promise<void>;
};

type Prices = Record<string, number | null>;

const PRICE_PROBLEM = 'Enter a price above zero and at most retail.';

/** The saved price moved by a whole percent, rounded half up to a cent. Hundreds and rest apart, so no step leaves the safe range. */
const moved = (base: number, percent: number): number => {
  const rest = base % 100;
  return ((base - rest) / 100) * (100 + percent) + Math.floor((rest * (100 + percent) + 50) / 100);
};

const writePercent = (percent: number): string => (percent < 0 ? `−${-percent}%` : `${percent}%`);

/** Trade prices beside retail: try a change, watch the margins, then save it. */
export function PriceBook(props: PriceBookProps) {
  const { loading, error, onRetry } = props;
  if (loading || error) return <PageState title="Trade prices" loading={loading} error={error} onRetry={onRetry} />;
  return (
    <Stack gap={20}>
      <PageHeader title="Trade prices" note="Try a price change and check the margins before saving." />
      {props.products.length ? (
        // Another set of products is another price list: nothing of the draft carries over.
        <PriceEditor key={props.products.map(({ id }) => id).join()} {...props} />
      ) : (
        <Card>
          <EmptyState icon="tag" title="No products to price." />
        </Card>
      )}
    </Stack>
  );
}

function PriceEditor({ products, trade, cost, onSave }: PriceBookProps) {
  const given: Prices = Object.fromEntries(products.map(({ id }) => [id, trade[id] ?? null]));
  const [seen, setSeen] = useState(given);
  // The revision of a product counts the new saved prices it got, so that a late save cannot go over them.
  const [book, setBook] = useState(() => ({ saved: given, revisions: new Map<string, number>() }));
  const { saved, revisions } = book;
  const [drafts, setDrafts] = useState(given);
  const [percent, setPercent] = useState(0);
  const [onlyChanged, setOnlyChanged] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<'saved' | 'failed' | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const state = useRef<HTMLSpanElement>(null);

  // A saved price that changed under the page replaces the draft of that product; other drafts stay.
  const news = products.filter(({ id }) => !Object.is(given[id], seen[id]));
  if (news.length) {
    const fresh = Object.fromEntries(news.map(({ id }) => [id, given[id] ?? null]));
    setSeen(given);
    setBook({ saved: { ...saved, ...fresh }, revisions: new Map([...revisions, ...news.map(({ id }) => [id, (revisions.get(id) ?? 0) + 1] as const)]) });
    setDrafts({ ...drafts, ...fresh });
    setPercent(0);
  }

  // Save and Try again are off or gone after a save, so the focus goes to what says it worked.
  useEffect(() => {
    if (result === 'saved') state.current?.focus();
  }, [result]);

  const draftOf = (id: string): number | null => drafts[id] ?? null;
  const isValid = ({ id, price }: Product): boolean => {
    const draft = draftOf(id);
    return draft !== null && Number.isSafeInteger(draft) && Number.isSafeInteger(price) && draft > 0 && draft <= price;
  };
  const isChanged = ({ id }: Product): boolean => draftOf(id) !== (saved[id] ?? null);
  const changedCount = products.filter(isChanged).length;
  const ready = products.filter((product) => isChanged(product) && isValid(product));
  // The row being typed in stays: its price may pass through the saved one on the way.
  const shown = onlyChanged ? products.filter((product) => product.id === editing || isChanged(product) || !isValid(product)) : products;
  const margins = products.flatMap(({ id, name }) => {
    const draft = draftOf(id);
    const own = cost[id];
    const value = draft === null || own === undefined ? null : draft - own;
    return [draft, own, value].every(Number.isSafeInteger) ? [{ label: name, value: value as number }] : [];
  });

  const edit = (next: Prices) => {
    setDrafts(next);
    setResult(null);
  };
  const changeAll = (next: number) => {
    setPercent(next);
    edit(Object.fromEntries(products.map(({ id }) => [id, saved[id] == null ? null : moved(saved[id], next)])));
  };
  const focusFilter = () => root.current?.querySelector<HTMLElement>('[role="switch"]')?.focus();
  // Revert turns itself off, and in the filtered list takes its row along: the focus moves first.
  const revert = (id: string, row: Element | null) => {
    const before = saved[id] ?? null;
    const price = products.find((product) => product.id === id)?.price ?? 0;
    const leaves = onlyChanged && before !== null && before > 0 && before <= price;
    const target = leaves ? (row?.nextElementSibling ?? row?.previousElementSibling) : row;
    const input = target?.querySelector('input');
    if (input) input.focus();
    else focusFilter();
    edit({ ...drafts, [id]: before });
  };
  const save = async () => {
    const changed = Object.fromEntries(ready.map(({ id }) => [id, draftOf(id) as number]));
    setSaving(true);
    // A failed note stays while trying again, so its button keeps the focus.
    setResult((current) => (current === 'failed' ? current : null));
    try {
      await onSave(changed);
      // A product that got a new saved price meanwhile keeps that one.
      setBook((current) => ({
        ...current,
        saved: { ...current.saved, ...Object.fromEntries(Object.entries(changed).filter(([id]) => current.revisions.get(id) === revisions.get(id))) },
      }));
      setPercent(0);
      setResult('saved');
    } catch {
      setResult('failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="ui-example-stack" ref={root}>
      <FormSection title="Prices" description="Move every trade price at once, then fine-tune single products.">
        <FormRow minWidth={220} style={{ alignItems: 'end' }}>
          <Field group label="Change all by">
            <Slider aria-label="Change all by" min={-20} max={0} step={1} value={percent} onChange={changeAll} format={writePercent} showValue disabled={saving} />
          </Field>
          <Switch label="Changed only" checked={onlyChanged} onChange={setOnlyChanged} />
        </FormRow>
      </FormSection>

      <div className="ui-main-aside">
        <Card level={2} title="Price list" flush action={changedCount ? <Badge tone="accent">{changedCount} changed</Badge> : <Badge>No changes</Badge>}>
          {shown.length ? (
            <div className="ui-prices">
              <div className="ui-prices-head" aria-hidden="true">
                <span>Product</span>
                <span>Retail</span>
                <span>Trade price</span>
              </div>
              <ul aria-label="Trade price list">
                {shown.map((product) => {
                  const { id, name, category, price } = product;
                  const before = saved[id];
                  return (
                    <li
                      key={id}
                      aria-label={name}
                      onFocus={() => setEditing(id)}
                      onBlur={(event) => {
                        if (!event.currentTarget.contains(event.relatedTarget)) setEditing(null);
                      }}
                    >
                      <div className="ui-prices-name">
                        <Text as="span" weight="medium">
                          {name}
                        </Text>
                        <Text as="span" size="small" tone="muted">
                          {isChanged(product) && before != null ? `${category} · was ${formatCurrency(before)}` : category}
                        </Text>
                      </div>
                      <div className="ui-prices-retail">
                        <span className="ui-prices-term">Retail </span>
                        {formatCurrency(price)}
                      </div>
                      <Field
                        className="ui-prices-trade"
                        label={
                          <>
                            Trade price <VisuallyHidden>of {name}</VisuallyHidden>
                          </>
                        }
                        error={isValid(product) ? undefined : PRICE_PROBLEM}
                      >
                        <div className="ui-prices-entry">
                          <MoneyInput value={draftOf(id)} onChange={(next) => edit({ ...drafts, [id]: next })} negative={false} disabled={saving} />
                          <IconButton size="sm" variant="ghost" icon="reply" label={`Revert ${name}`} disabled={!isChanged(product) || saving} onClick={(event) => revert(id, event.currentTarget.closest('li'))} />
                        </div>
                      </Field>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <EmptyState
              size="sm"
              icon="check"
              title="No changes."
              action={
                <Button
                  size="sm"
                  onClick={() => {
                    focusFilter();
                    setOnlyChanged(false);
                  }}
                >
                  Show all
                </Button>
              }
            />
          )}
        </Card>
        <Card level={2} title="Margins" description="Trade price minus cost, per unit.">
          <BarList label="Margins" items={margins} format={formatCurrency} />
        </Card>
      </div>

      {result === 'failed' ? (
        <Alert
          tone="danger"
          title="Prices not saved. Try again."
          action={
            <Button size="sm" onClick={() => void save()} disabled={!ready.length} loading={saving}>
              Try again
            </Button>
          }
        />
      ) : null}
      <FormActions align="between">
        <span role="status" tabIndex={-1} ref={state}>
          {result === 'saved' ? <Badge tone="positive">Prices saved.</Badge> : null}
        </span>
        <Button variant="primary" loading={saving} disabled={!ready.length} onClick={() => void save()}>
          Save prices
        </Button>
      </FormActions>
    </div>
  );
}
