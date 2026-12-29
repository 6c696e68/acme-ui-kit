import { useEffect, useRef, useState } from 'react';
import { Accordion } from '../components/Accordion';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { Field } from '../components/Field';
import { SearchInput } from '../components/Input';
import { DescriptionList } from '../components/List';
import { Stack, Text, Tile } from '../components/Primitives';
import { Segmented } from '../components/Segmented';
import { NativeSelect } from '../components/Select';
import { PageHeader } from '../components/Shell';
import { Timeline } from '../components/Timeline';
import { formatDate, formatTime } from '../lib/format';
import './admin.css';
import { PageState, type PageStateProps } from './PageState';
import './ChangeHistory.css';

type ChangeHistoryEvent = {
  id: string;
  at: Date;
  actor: string;
  product: { id: string; name: string };
  field: string;
  before: string;
  after: string;
};

export type ChangeHistoryProps = PageStateProps & {
  events: ChangeHistoryEvent[];
  onInspect: (id: string) => void;
};

type ChangeHistoryMode = 'before' | 'after' | 'both';

const MODES: { value: ChangeHistoryMode; label: string }[] = [
  { value: 'before', label: 'Before' },
  { value: 'after', label: 'After' },
  { value: 'both', label: 'Both' },
];
// A Map: a field may be named like something every object inherits.
const ICONS = new Map<string, 'tag' | 'box'>([
  ['Price', 'tag'],
  ['Stock', 'box'],
]);

// A pick holds for the change as it was read: another one under the same id is not picked.
const identity = ({ id, at, product, field, before, after }: ChangeHistoryEvent): string => JSON.stringify([id, at.getTime(), product.id, field, before, after]);

function matching(events: ChangeHistoryEvent[], product: string, query: string): ChangeHistoryEvent[] {
  const wanted = query.trim().toLowerCase();
  return events
    .filter((event) => !product || event.product.id === product)
    .filter((event) => [event.id, event.product.id, event.product.name, event.actor, event.field].some((text) => text.toLowerCase().includes(wanted)))
    .sort((a, b) => b.at.getTime() - a.at.getTime());
}

/** The changes, newest first, under the day each was made. */
function byDay(events: ChangeHistoryEvent[]): { day: string; events: ChangeHistoryEvent[] }[] {
  const days: { day: string; events: ChangeHistoryEvent[] }[] = [];
  for (const event of events) {
    const day = formatDate(event.at);
    const last = days[days.length - 1];
    if (last?.day === day) last.events.push(event);
    else days.push({ day, events: [event] });
  }
  return days;
}

/** Who changed what on a product, and the value before and after. Reads only. */
export function ChangeHistory({ events, loading, error, onRetry, onInspect }: ChangeHistoryProps) {
  if (loading || error) return <PageState title="Change history" loading={loading} error={error} onRetry={onRetry} />;
  return <ChangeHistoryView events={events} onInspect={onInspect} />;
}

function ChangeHistoryView({ events, onInspect }: Pick<ChangeHistoryProps, 'events' | 'onInspect'>) {
  const [picked, setProduct] = useState('');
  const [query, setQuery] = useState('');
  const [inspected, setInspected] = useState<string | null>(null);
  const [mode, setMode] = useState<ChangeHistoryMode>('both');
  // Until a day is opened or closed by hand, the newest one that matches is open.
  const [opened, setOpened] = useState<string[] | null>(null);
  const [back, setBack] = useState<string | null>(null);
  const heading = useRef<HTMLElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  const products = [...new Map(events.map((event) => [event.product.id, event.product.name]))];
  // A pick, a selection and an opened day that the records no longer hold are dropped for good, not hidden.
  const product = products.some(([id]) => id === picked) ? picked : '';
  const shown = matching(events, product, query);
  const days = byDay(shown);
  const open = opened ?? days.slice(0, 1).map(({ day }) => day);
  const current = shown.find((event) => identity(event) === inspected);
  if (picked !== product) setProduct(product);
  if (inspected !== null && !current) setInspected(null);
  // With none of the opened days left, the newest one opens again.
  if (opened?.some((day) => !days.some((group) => group.day === day))) {
    const kept = opened.filter((day) => days.some((group) => group.day === day));
    setOpened(kept.length ? kept : null);
  }

  // An inspected change takes the focus to what it shows; Back returns it to the button it came from.
  useEffect(() => {
    if (moved.current) heading.current?.focus();
    moved.current = false;
  }, [inspected]);
  useEffect(() => {
    if (!back) return;
    list.current?.querySelector<HTMLElement>(`[data-change="${CSS.escape(back)}"]`)?.focus();
    setBack(null);
  }, [back]);

  const filter = (nextProduct: string, nextQuery: string) => {
    setProduct(nextProduct);
    setQuery(nextQuery);
    setOpened(null);
  };
  const inspect = (event: ChangeHistoryEvent) => {
    const next = identity(event);
    moved.current = true;
    setInspected(next);
    if (next === inspected) heading.current?.focus();
    onInspect(event.id);
  };
  const goBack = () => {
    if (!current) return;
    const day = formatDate(current.at);
    setOpened(open.includes(day) ? open : [...open, day]);
    setInspected(null);
    setBack(current.id);
  };

  return (
    <Stack gap={20}>
      <PageHeader title="Change history" note="What a product said before an edit, and what it says after." />
      {events.length === 0 ? (
        <Card>
          <EmptyState icon="clock" title="No changes recorded." />
        </Card>
      ) : (
        <>
          <div className="ui-filters">
            <Field label="Product" className="ui-history-product">
              <NativeSelect
                value={product}
                onChange={(next) => filter(next, query)}
                options={[{ value: '', label: 'All products' }, ...products.map(([value, label]) => ({ value, label }))]}
              />
            </Field>
            <Field label="Search changes" className="ui-history-search">
              <SearchInput ref={search} placeholder="Search changes" value={query} onChange={(next) => filter(product, next)} />
            </Field>
          </div>
          <Text size="small" tone="muted" role="status">
            {current ? `Viewing ${current.id}.` : 'Select a change.'}
          </Text>
          <div className="ui-main-aside ui-history" data-inspecting={current ? '' : undefined}>
            <div className="ui-history-days" ref={list}>
              {days.length === 0 ? (
                <Card>
                  <EmptyState
                    icon="search"
                    title="No changes match."
                    action={
                      <Button
                        onClick={() => {
                          filter('', '');
                          search.current?.focus();
                        }}
                      >
                        Clear filters
                      </Button>
                    }
                  />
                </Card>
              ) : (
                <Accordion
                  variant="card"
                  level={2}
                  value={open}
                  onChange={setOpened}
                  items={days.map(({ day, events: changes }) => ({
                    value: day,
                    title: (
                      <span className="ui-history-day">
                        {day}
                        <Badge>{changes.length === 1 ? '1 change' : `${changes.length} changes`}</Badge>
                      </span>
                    ),
                    content: (
                      <Timeline
                        label={`Changes on ${day}`}
                        items={changes.map((event) => ({
                          id: event.id,
                          title: `${event.field} · ${event.product.name}`,
                          time: formatTime(event.at),
                          icon: ICONS.get(event.field) ?? 'edit',
                          tone: event.id === current?.id ? 'accent' : 'neutral',
                          children: (
                            <div className="ui-history-change">
                              <span>{event.actor}</span>
                              <Button size="sm" data-change={event.id} aria-current={event.id === current?.id ? 'true' : undefined} onClick={() => inspect(event)}>
                                Inspect {event.id}
                              </Button>
                            </div>
                          ),
                        }))}
                      />
                    ),
                  }))}
                />
              )}
            </div>
            <div className="ui-history-detail">
              <Card>
                {current ? (
                  <Stack gap={16}>
                    <Button className="ui-history-back" variant="ghost" size="sm" icon="arrow-left" onClick={goBack}>
                      Back
                    </Button>
                    <div className="ui-history-subject">
                      <Tile icon={ICONS.get(current.field) ?? 'edit'} tone="soft" />
                      <div className="ui-history-title">
                        <Text as="h2" size="heading" ref={heading} tabIndex={-1}>
                          Field change
                        </Text>
                        <Text size="small" tone="muted">
                          {current.field} · {current.product.name}
                        </Text>
                      </div>
                    </div>
                    <Text size="small" tone="muted">
                      {current.actor}, {formatDate(current.at)} at {formatTime(current.at)}
                    </Text>
                    <Segmented block aria-label="Comparison" options={MODES} value={mode} onChange={setMode} />
                    <DescriptionList
                      layout="stacked"
                      items={[
                        ...(mode === 'after' ? [] : [{ term: 'Before', value: <span className="ui-history-value">{current.before}</span> }]),
                        ...(mode === 'before' ? [] : [{ term: 'After', value: <span className="ui-history-value">{current.after}</span> }]),
                      ]}
                    />
                  </Stack>
                ) : (
                  <Text size="small" tone="muted">
                    The old and the new value show here.
                  </Text>
                )}
              </Card>
            </div>
          </div>
        </>
      )}
    </Stack>
  );
}
