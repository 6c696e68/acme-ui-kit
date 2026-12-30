import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button, IconButton } from '../components/Button';
import { Card } from '../components/Card';
import { TagInput } from '../components/Combobox';
import { Drawer } from '../components/Dialog';
import { EmptyState } from '../components/EmptyState';
import { Field } from '../components/Field';
import { Input, SearchInput } from '../components/Input';
import { MoneyInput } from '../components/MaskedInput';
import { ContextMenu, Menu, MenuItem } from '../components/Menu';
import { Meter } from '../components/Meter';
import { Grid, Text } from '../components/Primitives';
import { PageHeader } from '../components/Shell';
import { Tabs } from '../components/Tabs';
import { useToast } from '../components/Toast';
import { formatCurrency } from '../lib/format';
import { PageState, type PageStateProps } from './PageState';
import type { Product } from './shop';
import './admin.css';
import './examples.css';
import './ProductCatalog.css';

type ProductCatalogItem = Product & { stock: number; tags: string[] };

export type ProductCatalogProps = PageStateProps & {
  products: ProductCatalogItem[];
  onSave: (next: ProductCatalogItem) => Promise<void>;
};

type View = 'all' | 'low';
type Draft = { id: string; version: number; name: string; tags: string[]; price: number | null; errors: { name?: string; tags?: string; price?: string }; refused: boolean };

const LOW = 4;
const FULL = 20;

const signOf = ({ id, name, category, price, stock, tags }: ProductCatalogItem): string => JSON.stringify([id, name, category, price, stock, tags]);
const isLow = (product: ProductCatalogItem): boolean => product.stock <= LOW;
const isCounted = ({ stock }: ProductCatalogItem): boolean => Number.isSafeInteger(stock) && stock >= 0;

/** Tags without blanks or repeats, whatever their case. */
const tidy = (tags: string[]): string[] => {
  const seen = new Map<string, string>();
  for (const tag of tags.map((entry) => entry.trim()).filter(Boolean)) if (!seen.has(tag.toLowerCase())) seen.set(tag.toLowerCase(), tag);
  return [...seen.values()];
};

export function ProductCatalog({ products, onSave, loading, error, onRetry }: ProductCatalogProps) {
  const [view, setView] = useState<View>('all');
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  // Saved records the props do not show yet.
  const [edits, setEdits] = useState<ReadonlyMap<string, ProductCatalogItem>>(new Map());
  const [pending, setPending] = useState(false);
  // The write that holds the lock; one overtaken by new data no longer does.
  const writing = useRef<{ id: string } | null>(null);
  const [undone, setUndone] = useState<{ id: string } | null>(null);
  const seen = useRef(new Map<string, string>());
  // Goes up when a record changes from outside: what was started for the old one no longer applies.
  const versions = useRef(new Map<string, number>());
  const echo = useRef<{ id: string; sign: string } | null>(null);
  const latest = useRef<{ id: string; version: number; toast: number } | null>(null);
  const returnTo = useRef<string | null>(null);
  const alive = useRef(true);
  const search = useRef<HTMLInputElement>(null);
  const uid = useId();
  const { toast, dismiss } = useToast();
  const ready = !loading && !error;
  const versionOf = (id: string): number => versions.current.get(id) ?? 0;

  useLayoutEffect(() => {
    if (!ready) return;
    const now = new Map(products.map((product) => [product.id, signOf(product)]));
    const changed = [...seen.current].filter(([id, sign]) => now.get(id) !== sign).map(([id]) => id);
    seen.current = now;
    if (!changed.length) return;
    setEdits((all) => new Map([...all].filter(([id]) => !changed.includes(id))));
    for (const id of changed) {
      // The page above showing what was just written is not a change from outside.
      const written = echo.current?.id === id ? echo.current.sign : null;
      if (written !== null) echo.current = null;
      if (written !== null && written === now.get(id)) continue;
      versions.current.set(id, versionOf(id) + 1);
      if (writing.current?.id === id) {
        writing.current = null;
        setPending(false);
      }
    }
    setDraft((current) => (current && versionOf(current.id) !== current.version ? null : current));
    if (latest.current && versionOf(latest.current.id) !== latest.current.version) {
      dismiss(latest.current.toast);
      latest.current = null;
    }
  }, [products, ready, dismiss]);

  // An Undo left behind would write for a page that is gone.
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (latest.current) dismiss(latest.current.toast);
      latest.current = null;
    };
  }, [dismiss]);

  // After the drawer: back to the menu of the card, or to the search when the card is filtered out.
  useEffect(() => {
    if (draft || returnTo.current === null) return;
    const button = document.getElementById(`${uid}-${returnTo.current}`);
    returnTo.current = null;
    (button ?? search.current)?.focus();
  }, [draft, uid]);

  // Undo closes its own toast: give the focus a place, unless it already has one.
  useEffect(() => {
    if (!undone) return;
    setUndone(null);
    const focused = document.activeElement;
    if (draft || (focused && focused !== document.body)) return;
    (document.getElementById(`${uid}-${undone.id}`) ?? search.current)?.focus();
  }, [undone, draft, uid]);

  if (!ready) return <PageState title="Products" loading={loading} error={error} onRetry={onRetry} />;

  const items = products.map((product) => edits.get(product.id) ?? product);
  const needle = query.trim().toLowerCase();
  const found = items.filter(
    (product) => (view === 'all' || isLow(product)) && [product.id, product.name, ...product.tags].some((text) => text.toLowerCase().includes(needle)),
  );

  /** Writes one record; `false` when the record changed meanwhile and the answer no longer matters. */
  const write = async (next: ProductCatalogItem): Promise<boolean> => {
    const version = versionOf(next.id);
    const before = seen.current.get(next.id);
    const request = { id: next.id };
    writing.current = request;
    setPending(true);
    // A write that changes nothing is followed by no change of the props.
    echo.current = signOf(next) === before ? null : { id: next.id, sign: signOf(next) };
    try {
      await onSave(next);
    } catch (reason) {
      if (writing.current === request) echo.current = null;
      if (!alive.current || versionOf(next.id) !== version) return false;
      throw reason;
    } finally {
      if (writing.current === request) {
        writing.current = null;
        setPending(false);
      }
    }
    if (!alive.current || versionOf(next.id) !== version) return false;
    if (seen.current.get(next.id) === before) setEdits((all) => new Map(all).set(next.id, next));
    return true;
  };

  const announce = (id: string, options: Parameters<typeof toast>[0]) => {
    if (latest.current) dismiss(latest.current.toast);
    latest.current = { id, version: versionOf(id), toast: toast(options) };
  };

  const undo = async (previous: ProductCatalogItem, version: number) => {
    if (versionOf(previous.id) !== version) return;
    const again = { label: 'Undo', onClick: () => void undo(previous, version) };
    if (writing.current) {
      announce(previous.id, { title: 'Could not undo. Try again.', tone: 'danger', action: again, duration: 0 });
      setUndone({ id: previous.id });
      return;
    }
    try {
      if (await write(previous)) announce(previous.id, { title: 'Product restored.', tone: 'positive' });
    } catch {
      announce(previous.id, { title: 'Could not undo. Try again.', tone: 'danger', action: again, duration: 0 });
    }
    setUndone({ id: previous.id });
  };

  const edit = (product: ProductCatalogItem) => {
    if (writing.current) return;
    setDraft({ id: product.id, version: versionOf(product.id), name: product.name, tags: product.tags, price: product.price, errors: {}, refused: false });
  };
  const close = () => {
    if (writing.current || !draft) return;
    returnTo.current = draft.id;
    setDraft(null);
  };
  const change = (next: Partial<Draft>) => setDraft((current) => current && { ...current, ...next, refused: false });

  const save = async () => {
    const previous = items.find((product) => product.id === draft?.id);
    if (writing.current || !draft || !previous) return;
    const name = draft.name.trim();
    const { price } = draft;
    const errors: Draft['errors'] = {
      name: name ? undefined : 'Enter a name.',
      price: price !== null && Number.isSafeInteger(price) && price > 0 ? undefined : 'Enter a positive price.',
    };
    if (errors.name || errors.price || price === null) {
      change({ errors: { ...draft.errors, ...errors } });
      return;
    }
    change({ errors: {} });
    const next = { ...previous, name, price, tags: tidy(draft.tags) };
    try {
      if (!(await write(next))) return;
    } catch {
      setDraft((current) => current && { ...current, refused: true });
      return;
    }
    returnTo.current = next.id;
    setDraft(null);
    const version = versionOf(next.id);
    announce(next.id, { title: 'Product updated.', tone: 'positive', action: { label: 'Undo', onClick: () => void undo(previous, version) } });
  };

  const header = <PageHeader title="Products" note="Find a product and correct its card." />;

  if (products.length === 0) {
    return (
      <div className="ui-example-stack">
        {header}
        <Card>
          <EmptyState icon="grid" title="No products yet." />
        </Card>
      </div>
    );
  }

  const count = `${found.length} ${found.length === 1 ? 'product' : 'products'}`;

  return (
    <div className="ui-example-stack">
      {header}
      <div className="ui-filters ui-catalog-filters">
        <Tabs<View>
          label="Stock"
          variant="pill"
          value={view}
          onChange={setView}
          items={[
            { value: 'all', label: 'All', count: items.length },
            { value: 'low', label: 'Low stock', count: items.filter(isLow).length },
          ]}
        />
        <Field label="Search products" className="ui-catalog-search">
          <SearchInput ref={search} aria-label="Search products" placeholder="Name, tag or ID" value={query} onChange={setQuery} />
        </Field>
      </div>
      <Text as="p" size="small" tone="muted" role="status">
        {count}
      </Text>
      {found.length === 0 ? (
        <Card>
          <EmptyState
            icon="search"
            title="No products match."
            action={
              <Button
                onClick={() => {
                  setView('all');
                  setQuery('');
                  search.current?.focus();
                }}
              >
                Clear filters
              </Button>
            }
          />
        </Card>
      ) : (
        <Grid min={256} className="ui-catalog">
          {found.map((product) => {
            const counted = isCounted(product);
            const action = (
              <MenuItem icon="edit" disabled={pending || !counted} onSelect={() => edit(product)}>
                Edit
              </MenuItem>
            );
            const low = isLow(product);
            const whyId = `${uid}-${product.id}-why`;
            return (
              <ContextMenu key={product.id} label={`Actions for ${product.name}`} items={action}>
                <Card
                  title={product.name}
                  action={
                    <Menu placement="bottom-end" trigger={<IconButton id={`${uid}-${product.id}`} icon="more" label={`Actions for ${product.name}`} aria-describedby={counted ? undefined : whyId} size="sm" variant="ghost" />}>
                      {action}
                    </Menu>
                  }
                >
                  <div className="ui-catalog-card">
                    <div className="ui-example-art ui-catalog-art" aria-hidden="true">
                      <span className={product.category === 'Tableware' ? 'ui-example-tea' : 'ui-example-pack'} />
                    </div>
                    <div className="ui-catalog-price">
                      <Text as="span" size="heading" weight="semibold">
                        {formatCurrency(product.price)}
                      </Text>
                      {!counted ? (
                        <Badge tone="warning" icon="alert">
                          Check stock
                        </Badge>
                      ) : low ? (
                        <Badge tone="warning" icon="alert">
                          Low stock
                        </Badge>
                      ) : (
                        <Badge tone="positive" icon="check">
                          In stock
                        </Badge>
                      )}
                    </div>
                    <div className="ui-catalog-tags" role="group" aria-label={`Tags of ${product.name}`}>
                      {product.tags.map((tag) => (
                        <Badge key={tag} variant="outline">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                    {counted ? (
                      // The bar warns about too little, not about too much.
                      <Meter label="Stock" value={product.stock} max={FULL} warnAt={low ? 0 : 2} dangerAt={2} note={`${product.stock} ${product.stock === 1 ? 'unit' : 'units'}`} />
                    ) : (
                      <Text id={whyId} size="small" tone="muted">
                        Stock reads {product.stock}, which is not a valid count. Correct the count to edit this product.
                      </Text>
                    )}
                  </div>
                </Card>
              </ContextMenu>
            );
          })}
        </Grid>
      )}
      <Drawer
        open={draft !== null}
        title="Edit product"
        onClose={close}
        footer={
          <>
            <Button onClick={close} disabled={pending}>
              Cancel
            </Button>
            <Button variant="primary" loading={pending} onClick={save}>
              Save changes
            </Button>
          </>
        }
      >
        {draft ? (
          <div className="ui-example-stack">
            <Field label="Name" error={draft.errors.name}>
              <Input value={draft.name} disabled={pending} onChange={(name) => change({ name, errors: { ...draft.errors, name: undefined } })} />
            </Field>
            <Field label="Tags" error={draft.errors.tags} hint="Press Enter to add a tag.">
              <TagInput
                value={draft.tags}
                disabled={pending}
                onChange={(tags) => setDraft((current) => current && { ...current, tags, errors: { ...current.errors, tags: undefined }, refused: false })}
                onReject={() => setDraft((current) => current && { ...current, errors: { ...current.errors, tags: 'Tag already added.' } })}
              />
            </Field>
            <Field label="Price" error={draft.errors.price}>
              <MoneyInput value={draft.price} disabled={pending} negative={false} onChange={(price) => change({ price, errors: { ...draft.errors, price: undefined } })} />
            </Field>
            {draft.refused ? <Alert tone="danger" title="Product not saved. Try again." /> : null}
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
