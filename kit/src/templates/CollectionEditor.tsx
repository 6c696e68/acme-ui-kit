import { useLayoutEffect, useRef, useState } from 'react';
import { Alert } from '../components/Alert';
import { Button, IconButton } from '../components/Button';
import { Card } from '../components/Card';
import { Combobox } from '../components/Combobox';
import { EmptyState } from '../components/EmptyState';
import { Field } from '../components/Field';
import { Icon, type IconName } from '../components/Icon';
import { List, ListRow } from '../components/List';
import { Stack, VisuallyHidden } from '../components/Primitives';
import { PageHeader } from '../components/Shell';
import { Tree } from '../components/Tree';
import { foldText, formatCurrency } from '../lib/format';
import { PageState, type PageStateProps } from './PageState';
import type { Product } from './shop';
import './CollectionEditor.css';
import './examples.css';

type Shelf = { id: string; name: string; ids: string[] };

export type CollectionEditorProps = PageStateProps & {
  products: Product[];
  shelves: Shelf[];
  onSave: (next: { id: string; ids: string[] }) => Promise<void>;
};

type Act = 'up' | 'down' | 'remove';
/** The order a shelf had before the last change, and what to focus when it comes back. */
type Undo = { ids: string[]; product: string; act: Act };

/** What was done to one shelf, the order it last came in with, and the one being saved. */
type Work = { from: string; sent?: string[]; saved?: string[]; draft?: string[]; undo?: Undo; outcome?: 'saved' | 'failed' };
type Works = ReadonlyMap<string, Work>;

const signature = (ids: string[]): string => JSON.stringify(ids);

const ART_ICONS: Record<string, IconName> = { Tools: 'tool', Gifts: 'box' };

const same = (a: string[], b: string[]): boolean => a.length === b.length && a.every((id, index) => id === b[index]);

/** Drops the work on shelves that are gone or have other content; our own order coming back is not other content. */
function stillValid(works: Works, shelves: Shelf[]): Works {
  let next: Map<string, Work> | null = null;
  for (const [id, work] of works) {
    const shelf = shelves.find((candidate) => candidate.id === id);
    const now = shelf ? signature(shelf.ids) : null;
    if (now === work.from) continue;
    next ??= new Map(works);
    if (now !== null && [work.saved, work.sent].some((ids) => ids && signature(ids) === now)) next.set(id, { ...work, from: now });
    else next.delete(id);
  }
  return next ?? works;
}

/** The drawn goods of the preview; the name beside it says what it is. */
function Art({ category }: { category: string }) {
  return (
    <span className="ui-shelf-art" aria-hidden="true">
      {category === 'Tea' ? <span className="ui-example-pack" /> : category === 'Tableware' ? <span className="ui-example-tea" /> : <Icon name={ART_ICONS[category] ?? 'tag'} />}
    </span>
  );
}

/** The order in which the products of each shelf are shown. */
export function CollectionEditor({ products, shelves, onSave, loading, error, onRetry }: CollectionEditorProps) {
  if (error || loading) return <PageState title="Collections" loading={loading} error={error} onRetry={onRetry} />;
  return <CollectionEditorView products={products} shelves={shelves} onSave={onSave} />;
}

function CollectionEditorView({ products, shelves, onSave }: Pick<CollectionEditorProps, 'products' | 'shelves' | 'onSave'>) {
  const [picked, setPicked] = useState<string | null>(null);
  // Only shelves that were touched are here; the others show what came in.
  const [stored, setWorks] = useState<Works>(() => new Map());
  const [query, setQuery] = useState('');
  const [choice, setChoice] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [announced, setAnnounced] = useState('');
  const rows = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const saving = useRef<HTMLDivElement>(null);
  const wanted = useRef<{ product: string; act: Act } | 'search' | 'saved' | null>(null);

  // A moved row can lose the focus when the list is put in its new order.
  useLayoutEffect(() => {
    const target = wanted.current;
    if (!target) return;
    wanted.current = null;
    if (target === 'search') {
      search.current?.focus();
      return;
    }
    if (target === 'saved') {
      // The button that was pressed is off or gone; leave the focus alone if it moved on.
      const panel = saving.current;
      if (document.activeElement !== document.body && !panel?.contains(document.activeElement)) return;
      const next = panel?.querySelector<HTMLButtonElement>('[data-act="save"]:not(:disabled)') ?? panel?.querySelector<HTMLButtonElement>('[data-act="undo"]:not(:disabled)');
      if (next) next.focus();
      else search.current?.focus();
      return;
    }
    const row = rows.current?.querySelector(`[data-product="${CSS.escape(target.product)}"]`);
    const button = row?.querySelector<HTMLButtonElement>(`[data-act="${target.act}"]:not(:disabled)`) ?? row?.querySelector<HTMLButtonElement>('button:not(:disabled)');
    button?.focus();
  });

  const shelf = shelves.find((candidate) => candidate.id === picked) ?? shelves[0];
  // What the new data no longer allows is deleted, so it cannot come back with older data.
  const works = stillValid(stored, shelves);
  if (works !== stored) setWorks(works);
  if (picked !== null && shelf?.id !== picked) setPicked(null);
  const came = shelf ? signature(shelf.ids) : '';
  const [seen, setSeen] = useState({ id: shelf?.id, ids: came });
  if (seen.id !== shelf?.id || seen.ids !== came) {
    const another = seen.id !== shelf?.id;
    setSeen({ id: shelf?.id, ids: came });
    // A choice made for other content goes; the typed text stays with the field unless the shelf is another.
    if (another || works.get(seen.id ?? '')?.from !== came) setChoice(null);
    if (another) setQuery('');
  }
  if (choice !== null && !products.some((product) => product.id === choice)) setChoice(null);
  const workOf = (entry: Shelf): Work | undefined => works.get(entry.id);
  const baseOf = (entry: Shelf): string[] => workOf(entry)?.saved ?? entry.ids;
  const idsOf = (entry: Shelf): string[] => workOf(entry)?.draft ?? baseOf(entry);
  const dirtyOf = (entry: Shelf): boolean => !same(idsOf(entry), baseOf(entry));

  const header = <PageHeader title="Collections" note="Set the order of each shelf. The products themselves stay as they are." />;

  if (!shelf || products.length === 0) {
    return (
      <Stack gap={20}>
        {header}
        <Card>
          <EmptyState icon="layers" title={shelf ? 'Add your first product.' : 'No shelves yet.'} />
        </Card>
      </Stack>
    );
  }

  const ids = idsOf(shelf);
  const items = ids.flatMap((id) => products.find((product) => product.id === id) ?? []);
  const needle = foldText(query).trim();
  const matches = products.filter((product) => foldText(product.name).includes(needle));
  const options = matches.filter((product) => !ids.includes(product.id)).map((product) => ({ value: product.id, label: product.name }));
  const locked = pending === shelf.id;
  const dirty = dirtyOf(shelf);
  const work = workOf(shelf);
  const undo = work?.undo;
  const state = work?.outcome;
  // What is chosen may be on the shelf by now.
  const addable = choice !== null && !ids.includes(choice);
  const patch = (next: Omit<Work, 'from' | 'saved' | 'sent'>) => setWorks((before) => new Map(before).set(shelf.id, { from: came, saved: work?.saved, draft: work?.draft, undo, outcome: state, ...next }));

  const change = (next: string[], product: string, act: Act) => {
    patch({ draft: next, undo: { ids, product, act }, outcome: undefined });
  };
  const move = (index: number, step: -1 | 1) => {
    const id = items[index]?.id;
    const other = items[index + step]?.id;
    if (!id || !other) return;
    const act = step < 0 ? 'up' : 'down';
    change(ids.map((entry) => (entry === id ? other : entry === other ? id : entry)), id, act);
    wanted.current = { product: id, act };
    setAnnounced(`Position ${index + step + 1} of ${items.length}`);
  };
  const remove = (index: number) => {
    const id = items[index]?.id;
    if (!id) return;
    change(ids.filter((entry) => entry !== id), id, 'remove');
    const neighbour = items[index + 1] ?? items[index - 1];
    wanted.current = neighbour ? { product: neighbour.id, act: 'remove' } : 'search';
    setAnnounced('');
  };
  const add = () => {
    if (!addable || choice === null || locked) return;
    change([...ids, choice], choice, 'remove');
    wanted.current = 'search';
    setChoice(null);
    setQuery('');
    setAnnounced(`Position ${items.length + 1} of ${items.length + 1}`);
  };
  const restore = () => {
    if (!undo) return;
    patch({ draft: undo.ids, undo: undefined, outcome: undefined });
    wanted.current = undo.ids.includes(undo.product) ? { product: undo.product, act: undo.act } : 'search';
    const at = undo.ids.indexOf(undo.product);
    setAnnounced(at < 0 ? '' : `Position ${at + 1} of ${undo.ids.length}`);
  };
  const save = async () => {
    if (pending) return;
    const { id } = shelf;
    const next = ids;
    // The answer counts only while this work is there: other content deletes it, and the lock keeps new work out.
    const settle = (result: Partial<Work>) =>
      setWorks((before) => {
        const current = before.get(id);
        return current ? new Map(before).set(id, { ...current, sent: undefined, ...result }) : before;
      });
    setPending(id);
    setWorks((before) => new Map(before).set(id, { from: came, saved: work?.saved, draft: next, sent: next, undo }));
    try {
      await onSave({ id, ids: [...next] });
      settle({ saved: next, draft: undefined, outcome: 'saved' });
    } catch {
      settle({ outcome: 'failed' });
    } finally {
      setPending(null);
      wanted.current = 'saved';
    }
  };

  return (
    <Stack gap={20}>
      {header}
      <div className="ui-collections">
        <div className="ui-collections-grid">
          <Card level={2} title="Shelves" className="ui-collections-shelves">
            <Tree
              label="Shelves"
              selected={shelf.id}
              onSelect={(id) => {
                if (!id || id === shelf.id) return;
                setPicked(id);
                setChoice(null);
                setQuery('');
                setAnnounced('');
              }}
              nodes={shelves.map((entry) => ({ id: entry.id, label: entry.name, icon: 'layers', end: dirtyOf(entry) ? `${idsOf(entry).length} · edited` : idsOf(entry).length }))}
            />
          </Card>
          <Card level={2} title="Add to the shelf" className="ui-collections-add">
            <Stack gap={12}>
              <Field label="Find a product">
                <Combobox
                  ref={search}
                  options={options}
                  value={choice}
                  onChange={(value) => {
                    setChoice(value);
                    setQuery('');
                  }}
                  onQuery={setQuery}
                  onBlur={() => setQuery('')}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') setQuery('');
                  }}
                  emptyText={matches.length === 0 ? 'No products match.' : 'Already on this shelf.'}
                  placeholder="Product name"
                  disabled={locked}
                />
              </Field>
              <Button icon="plus" block disabled={!addable || locked} onClick={add}>
                Add
              </Button>
            </Stack>
          </Card>
          <Card level={2} title={`${shelf.name} order`} flush className="ui-collections-order">
            <div ref={rows}>
              {items.length === 0 ? (
                <EmptyState size="sm" icon="layers" title="Add your first product." />
              ) : (
                <List divided inset>
                  {items.map((product, index) => (
                    <ListRow
                      key={product.id}
                      data-product={product.id}
                      leading={
                        <span className="ui-collections-place" aria-hidden="true">
                          {index + 1}
                        </span>
                      }
                      title={<span className="ui-collections-name">{product.name}</span>}
                      description={`${product.category} · ${formatCurrency(product.price)}`}
                      trailing={
                        <Stack direction="row" gap={4}>
                          <IconButton size="sm" icon="chevron-up" label={`Move up ${product.name}`} data-act="up" disabled={locked || index === 0} onClick={() => move(index, -1)} />
                          <IconButton size="sm" icon="chevron-down" label={`Move down ${product.name}`} data-act="down" disabled={locked || index === items.length - 1} onClick={() => move(index, 1)} />
                          <IconButton size="sm" icon="close" label={`Remove ${product.name}`} data-act="remove" disabled={locked} onClick={() => remove(index)} />
                        </Stack>
                      }
                    />
                  ))}
                </List>
              )}
            </div>
          </Card>
          <Card level={2} title="Preview" description={`${shelf.name}, first to last.`} className="ui-collections-preview">
            {items.length === 0 ? (
              <EmptyState size="sm" icon="eye" title="Add your first product." />
            ) : (
              <ol className="ui-shelf-preview" aria-label="Preview">
                {items.map((product) => (
                  <li key={product.id}>
                    <Art category={product.category} />
                    <span>{product.name}</span>
                  </li>
                ))}
              </ol>
            )}
          </Card>
          <Card level={2} title="Changes" className="ui-collections-save">
            <div className="ui-collections-panel" ref={saving}>
              <p className="ui-collections-state" role="status">
                {state === 'saved' && !dirty ? 'Shelf saved.' : dirty ? `${shelf.name} has changes to save.` : `${shelf.name} is up to date.`}
              </p>
              {state === 'failed' ? (
                <Alert
                  tone="danger"
                  title="Shelf not saved. Try again."
                  action={
                    <Button size="sm" loading={locked} onClick={() => void save()}>
                      Try again
                    </Button>
                  }
                />
              ) : null}
              <div className="ui-example-row ui-collections-actions">
                <Button icon="refresh" data-act="undo" disabled={!undo || locked} onClick={restore}>
                  Undo
                </Button>
                <Button variant="primary" data-act="save" loading={locked} disabled={!dirty || (pending !== null && !locked)} onClick={() => void save()}>
                  Save shelf
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </div>
      <VisuallyHidden>
        <span role="status">{announced}</span>
      </VisuallyHidden>
    </Stack>
  );
}
