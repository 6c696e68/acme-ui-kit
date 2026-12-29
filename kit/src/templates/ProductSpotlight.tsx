import { useEffect, useRef, useState } from 'react';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { Field } from '../components/Field';
import { Icon } from '../components/Icon';
import { NumberInput } from '../components/Input';
import { DescriptionList } from '../components/List';
import { Stack, Text } from '../components/Primitives';
import { Segmented } from '../components/Segmented';
import { Backdrop } from '../components/site/Backdrop';
import { Band } from '../components/site/Band';
import { formatCurrency } from '../lib/format';
import { PageState, type PageStateProps } from './PageState';
import type { Product } from './shop';
import './examples.css';
import './ProductSpotlight.css';

export type ProductSpotlightProps = PageStateProps & {
  product: Product | null;
  /** How many more units the basket can take. */
  available: number;
  /** How many units of this product the basket already holds. */
  inBasket: number;
  facts: { term: string; value: string }[];
  care: string[];
  /** Puts units into the basket; reject to say it did not happen. */
  onAdd: (units: number) => Promise<void>;
  basketHref: string;
  shopHref: string;
};

type View = 'pack' | 'detail';

type ViewProps = Omit<ProductSpotlightProps, keyof PageStateProps | 'product'> & { product: Product };

type State = {
  /** The data this state belongs to. */
  item: string;
  available: number;
  inBasket: number;
  /** Counts the times the data was replaced; what belongs to older data is dropped. */
  generation: number;
  units: number | null;
  /** Whether something that is not a number stands in the field. */
  unreadable: boolean;
  /** The units last sent, until the data moves: that move is our own and replaces nothing. Nothing is announced before it. */
  sent: number | null;
  pending: boolean;
  failed: boolean;
  added: boolean;
};

type Data = Pick<State, 'item' | 'available' | 'inBasket'>;

const fresh = (data: Data, generation: number): State => ({ ...data, generation, units: 1, unreadable: false, sent: null, pending: false, failed: false, added: false });

function Spotlight({ product, available, inBasket, facts, care, onAdd, basketHref, shopHref }: ViewProps) {
  const data: Data = { item: JSON.stringify([product.name, product.category, product.price]), available, inBasket };
  const [held, setState] = useState<State>(() => fresh(data, 0));
  const [view, setView] = useState<View>('pack');
  const saving = useRef<number | null>(null);
  const refocus = useRef(false);
  const field = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  let state = held;
  if (data.item !== held.item || !Object.is(available, held.available) || !Object.is(inBasket, held.inBasket)) {
    const ours = held.sent !== null && data.item === held.item && inBasket === held.inBasket + held.sent && available === held.available - held.sent;
    state = ours ? { ...held, ...data, sent: null } : fresh(data, held.generation + 1);
    setState(state);
  }
  const { generation, units, unreadable, sent, pending, failed, added } = state;

  const sound = Number.isSafeInteger(product.price) && product.price >= 0 && Number.isSafeInteger(inBasket) && inBasket >= 0;
  const soldOut = !Number.isSafeInteger(available) || available <= 0;
  const valid =
    !unreadable &&
    units !== null &&
    Number.isSafeInteger(units) &&
    units > 0 &&
    units <= available &&
    Number.isSafeInteger(inBasket + units) &&
    Number.isSafeInteger(product.price * (inBasket + units));

  // A disabled button cannot keep the focus: after the last units are taken it goes to the field.
  useEffect(() => {
    if (pending || !refocus.current) return;
    refocus.current = false;
    if (soldOut && (document.activeElement === button.current || document.activeElement === document.body)) field.current?.focus();
    else if (document.activeElement === document.body) button.current?.focus();
  }, [pending, soldOut]);

  const add = async () => {
    if (saving.current === generation || soldOut || !sound) return;
    if (!valid) {
      field.current?.focus();
      return;
    }
    saving.current = generation;
    refocus.current = true;
    // An answer for data that has been replaced since is not ours to show.
    const mine = (change: Partial<State>) => setState((now) => (now.generation === generation ? { ...now, pending: false, ...change } : now));
    setState((now) => ({ ...now, sent: units, pending: true, failed: false, added: false }));
    try {
      await onAdd(units);
      mine({ units: 1, added: true });
    } catch {
      mine({ failed: true, sent: null });
    } finally {
      if (saving.current === generation) saving.current = null;
    }
  };

  const retry = () => {
    button.current?.focus();
    void add();
  };

  return (
    <div className="ui-spotlight">
      <div className="ui-spotlight-head">
        <Button className="ui-spotlight-back" variant="ghost" size="sm" icon="arrow-left" href={shopHref}>
          Back to shop
        </Button>
        <Text as="h1" size="title">
          {product.name}
        </Text>
        <Text as="p" size="heading" tone="muted">
          {formatCurrency(product.price)}
        </Text>
      </div>

      <Backdrop tint={2} rounded className="ui-spotlight-stage">
        <div className="ui-example-art ui-spotlight-art" data-view={view} aria-hidden="true">
          <div className="ui-spotlight-goods">
            {product.category === 'Tea' ? <div className="ui-example-pack" /> : null}
            <div className="ui-example-tea" />
          </div>
        </div>
        <Segmented<View>
          aria-label="View"
          options={[
            { value: 'pack', label: 'Pack' },
            { value: 'detail', label: 'Detail' },
          ]}
          value={view}
          onChange={setView}
        />
      </Backdrop>

      <div className="ui-spotlight-body">
        <Card>
          <DescriptionList items={facts} />
        </Card>
        <Stack gap={12}>
          <Text as="p" size="small" weight="medium">
            {soldOut ? 'Sold out.' : `${available} available to add`}
          </Text>
          <div className="ui-spotlight-buy">
            <Field label="Quantity" error={soldOut || valid ? undefined : `Choose 1 to ${available} whole ${available === 1 ? 'unit' : 'units'}.`}>
              <NumberInput
                key={`${generation}:${available}:${inBasket}`}
                ref={field}
                value={units}
                step={1}
                readOnly={soldOut || pending}
                onChange={(next) => setState((now) => ({ ...now, units: next, unreadable: false }))}
                onInput={(event) => {
                  const text = event.currentTarget.value.trim().replace(',', '.');
                  setState((now) => ({ ...now, unreadable: !Number.isFinite(Number(text)) }));
                }}
              />
            </Field>
            <Button ref={button} variant="primary" icon="cart" loading={pending} disabled={soldOut || !sound} onClick={() => void add()}>
              Add to basket
            </Button>
          </div>
          <div className="ui-example-row">
            <Button variant="secondary" href={basketHref}>
              View basket
            </Button>
            <Text as="p" size="small" role="status">
              {added && sent === null ? `${inBasket} in basket.` : ''}
            </Text>
          </div>
          {failed ? (
            <Alert
              tone="danger"
              title="Could not add to basket. Try again."
              action={
                <Button size="sm" onClick={retry}>
                  Try again
                </Button>
              }
            />
          ) : null}
        </Stack>
      </div>

      <Card className="ui-spotlight-care" level={2} title="Care">
        <ul className="ui-spotlight-notes">
          {care.map((note) => (
            <li key={note}>
              <Icon name="check" />
              {note}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

export function ProductSpotlight({ loading, error, onRetry, product, ...rest }: ProductSpotlightProps) {
  return (
    <Band>
      {loading || error ? (
        <PageState title="Product" loading={loading} error={error} onRetry={onRetry} />
      ) : product ? (
        <Spotlight key={product.id} product={product} {...rest} />
      ) : (
        <Stack gap={20}>
          <Text as="h1" size="title">
            Product
          </Text>
          <Card>
            <EmptyState icon="box" title="Product not found." action={<Button href={rest.shopHref}>Back to shop</Button>} />
          </Card>
        </Stack>
      )}
    </Band>
  );
}
