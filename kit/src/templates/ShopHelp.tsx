import { useEffect, useRef, useState } from 'react';
import { Accordion } from '../components/Accordion';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Radio, RadioGroup } from '../components/Choice';
import { EmptyState } from '../components/EmptyState';
import { Field } from '../components/Field';
import type { IconName } from '../components/Icon';
import { SearchInput } from '../components/Input';
import { Text, Tile } from '../components/Primitives';
import { Rating } from '../components/Rating';
import { NativeSelect } from '../components/Select';
import { Band } from '../components/site/Band';
import { useMediaQuery } from '../lib/useMediaQuery';
import { PageState, type PageStateProps } from './PageState';
import './templates.css';
import './ShopHelp.css';

type ShopHelpAnswer = { id: string; topic: string; question: string; answer: string };

export type ShopHelpProps = PageStateProps & {
  answers: ShopHelpAnswer[];
  onOpen: (id: string | null) => void;
  onRate: (id: string, stars: number) => void;
};

const ALL = 'All topics';
const ICONS = new Map<string, IconName>([
  ['Delivery', 'truck'],
  ['Returns', 'reply'],
  ['Tea', 'leaf'],
  ['Account', 'person'],
]);

/** What an open answer and a rating belong to: these words under this ID. */
const signOf = ({ id, topic, question, answer }: ShopHelpAnswer): string => JSON.stringify([id, topic, question, answer]);
const answersText = (count: number): string => `${count} ${count === 1 ? 'answer' : 'answers'}`;

export function ShopHelp({ answers, onOpen, onRate, loading, error, onRetry }: ShopHelpProps) {
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState(ALL);
  const [open, setOpen] = useState<{ id: string; of: string } | null>(null);
  const [ratings, setRatings] = useState<ReadonlyMap<string, { of: string; stars: number }>>(new Map());
  const search = useRef<HTMLInputElement>(null);
  const narrow = useMediaQuery('(max-width: 40em)');

  // While loading or failed the answers are not there to compare.
  const ready = !loading && !error;
  const signs = new Map(answers.map((entry) => [entry.id, signOf(entry)]));
  const topics = [ALL, ...new Set(answers.map((entry) => entry.topic))];
  const topic = topics.includes(picked) ? picked : ALL;
  if (ready && topic !== picked) setPicked(topic);
  // A rating of changed words is dropped for good, so the old words do not bring it back.
  if (ready && [...ratings].some(([id, rating]) => signs.get(id) !== rating.of)) {
    setRatings(new Map([...ratings].filter(([id, rating]) => signs.get(id) === rating.of)));
  }

  const needle = query.trim().toLowerCase();
  const shown = answers.filter(
    (entry) => (topic === ALL || entry.topic === topic) && (entry.question.toLowerCase().includes(needle) || entry.answer.toLowerCase().includes(needle)),
  );
  const lost = ready && open !== null && !shown.some((entry) => entry.id === open.id && signs.get(entry.id) === open.of);

  // A filtered or changed answer closes, and the page above hears of it once.
  useEffect(() => {
    if (!lost) return;
    setOpen(null);
    onOpen(null);
  }, [lost, onOpen]);

  if (!ready) {
    return (
      <Band>
        <PageState title="How can we help?" loading={loading} error={error} onRetry={onRetry} />
      </Band>
    );
  }

  const head = (
    <div className="ui-page-head ui-help-head">
      <Tile icon="help" tone="soft" size="lg" />
      <Text as="h1" size="display">
        How can we help?
      </Text>
      <Text as="p" size="lead" tone="muted">
        Delivery, returns, tea and your account.
      </Text>
    </div>
  );

  if (answers.length === 0) {
    return (
      <Band>
        {head}
        <Card>
          <EmptyState icon="help" title="No answers published." />
        </Card>
      </Band>
    );
  }

  const toggle = (values: string[]) => {
    const id = values[0] ?? null;
    setOpen(id === null ? null : { id, of: signs.get(id)! });
    onOpen(id);
  };
  const rate = (id: string, stars: number) => {
    setRatings((all) => new Map(all).set(id, { of: signs.get(id)!, stars }));
    onRate(id, stars);
  };
  const clear = () => {
    setQuery('');
    setPicked(ALL);
    search.current?.focus();
  };
  const count = (
    <Text as="p" size="small" tone="muted" role="status">
      {answersText(shown.length)}
    </Text>
  );

  return (
    <Band>
      {head}
      <div className="ui-help-search">
        <Field label="Search help">
          <SearchInput ref={search} aria-label="Search help" placeholder="Try “tea” or “password”" value={query} onChange={setQuery} />
        </Field>
        {narrow ? (
          <Field label="Topic">
            <NativeSelect options={topics.map((value) => ({ value, label: value }))} value={topic} onChange={setPicked} />
          </Field>
        ) : null}
        {count}
      </div>
      <div className="ui-help" data-narrow={narrow ? '' : undefined}>
        {narrow ? null : (
          <Card className="ui-help-topics">
            <Field group label="Topic">
              <RadioGroup value={topic} onChange={setPicked}>
                {topics.map((value) => (
                  <Radio key={value} value={value} label={value} />
                ))}
              </RadioGroup>
            </Field>
          </Card>
        )}
        {shown.length === 0 ? (
          <Card>
            <EmptyState icon="search" title="No answers match." action={<Button onClick={clear}>Clear filters</Button>} />
          </Card>
        ) : (
          <Accordion
            className="ui-help-answers"
            variant="card"
            single
            level={2}
            value={open && !lost ? [open.id] : []}
            onChange={toggle}
            items={shown.map((entry) => {
              const stars = ratings.get(entry.id)?.stars ?? 0;
              return {
                value: entry.id,
                title: entry.question,
                icon: ICONS.get(entry.topic) ?? 'help',
                content: (
                  <div className="ui-help-answer">
                    <Text as="p">
                      {entry.answer}
                    </Text>
                    <div className="ui-help-rate">
                      <Badge variant="outline">{entry.topic}</Badge>
                      <Text as="span" size="small" weight="semibold">
                        Did this help?
                      </Text>
                      <Rating aria-label="Did this help?" value={stars} onChange={(value) => rate(entry.id, value)} max={5} clearable={false} />
                      <Text as="span" size="small" tone="muted" role="status">
                        {stars ? 'Thanks for rating.' : ''}
                      </Text>
                    </div>
                  </div>
                ),
              };
            })}
          />
        )}
      </div>
    </Band>
  );
}
