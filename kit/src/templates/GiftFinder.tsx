import { useEffect, useRef, useState } from 'react';
import { Button } from '../components/Button';
import { ChoiceCard, RadioGroup } from '../components/Choice';
import { EmptyState } from '../components/EmptyState';
import { Field } from '../components/Field';
import { Icon, type IconName } from '../components/Icon';
import { Text, VisuallyHidden } from '../components/Primitives';
import { Stepper } from '../components/Steps';
import { Band } from '../components/site/Band';
import { FeatureSplit } from '../components/site/Features';
import { formatCurrency } from '../lib/format';
import { PageState, type PageStateProps } from './PageState';
import type { Product } from './shop';
import './examples.css';
import './GiftFinder.css';

export type GiftFinderProps = PageStateProps & {
  choices: { product: Product; kind: string }[];
  kinds: { value: string; label: string; icon: IconName }[];
  /** The budgets on offer, in cents. */
  limits: number[];
  itemHref: (id: string) => string;
  /** Told once for each search what it found. */
  onMatch: (id: string | null) => void;
};

/** The dearest gift of the kind that the budget holds; of equal ones, the lowest id. */
function closest(choices: GiftFinderProps['choices'], kind: string, limit: number): Product | null {
  const fitting = choices.filter((choice) => choice.kind === kind && choice.product.price <= limit).map((choice) => choice.product);
  fitting.sort((a, b) => b.price - a.price || a.id.localeCompare(b.id, 'en', { numeric: true }));
  return fitting[0] ?? null;
}

/** A drawn gift: a pack and a cup, or the sign of the kind that was found. */
function GiftArt({ icon }: { icon?: IconName }) {
  return (
    <div className="ui-example-art ui-gift-art" aria-hidden="true">
      <span className="ui-example-pack" />
      {icon ? <Icon name={icon} className="ui-gift-sign" /> : <span className="ui-example-pack ui-gift-small" />}
      <span className="ui-example-tea" />
    </div>
  );
}

function Finder({ choices, kinds, limits, itemHref, onMatch }: Omit<GiftFinderProps, keyof PageStateProps>) {
  const [step, setStep] = useState<1 | 2>(1);
  const [kind, setKind] = useState<string | null>(null);
  const [limit, setLimit] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [missing, setMissing] = useState(false);
  const view = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  // After a move the focus goes to the new question, or to the result. Not when the page first shows.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    const radio = view.current?.querySelector<HTMLInputElement>('input:checked') ?? view.current?.querySelector('input');
    (done ? view.current : radio)?.focus();
  }, [step, done]);

  const go = (next: 1 | 2, finished = false) => {
    moved.current = true;
    setMissing(false);
    setStep(next);
    setDone(finished);
  };

  const restart = () => {
    setKind(null);
    setLimit(null);
    go(1);
  };

  const answer = step === 1 ? kind : limit;
  const forward = () => {
    if (answer === null) {
      setMissing(true);
      view.current?.querySelector('input')?.focus();
      return;
    }
    if (step === 1) return go(2);
    onMatch(closest(choices, kind!, Number(limit))?.id ?? null);
    go(2, true);
  };

  const chosen = kinds.find((entry) => entry.value === kind);
  const match = done ? closest(choices, kind!, Number(limit)) : null;
  const note = match && chosen ? `${match.name} is the closest ${chosen.label} within ${formatCurrency(Number(limit))}.` : undefined;
  const heading = match ? 'Your match' : 'Nothing fits this budget.';
  const question = step === 1 ? 'What kind?' : 'How much?';
  const pick = (value: string) => {
    setMissing(false);
    (step === 1 ? setKind : setLimit)(value);
  };

  return (
    <>
      <VisuallyHidden>
        <span role="status">{done ? (note ?? heading) : ''}</span>
      </VisuallyHidden>
      {done ? (
        <div ref={view} tabIndex={-1} role="group" aria-label={heading} className="ui-gift-result">
          <FeatureSplit
            title={heading}
            note={note}
            media={<GiftArt icon={chosen?.icon} />}
            action={
              <div className="ui-example-row">
                {match ? (
                  <>
                    <Button variant="primary" href={itemHref(match.id)}>
                      View product
                    </Button>
                    <Button onClick={restart}>Start over</Button>
                  </>
                ) : (
                  <Button variant="primary" onClick={() => go(2)}>
                    Change budget
                  </Button>
                )}
              </div>
            }
          />
        </div>
      ) : (
        <div className="ui-gift-layout">
          <div ref={view} className="ui-example-stack">
            <Stepper step={step} count={2} label={step === 1 ? 'Kind' : 'Budget'} />
            {/* The key gives each question its own group of radios. */}
            <Field key={step} label={question} group error={missing ? 'Choose an option.' : undefined} className="ui-gift-question">
              <RadioGroup value={answer} onChange={pick} className={step === 1 ? 'ui-gift-choices ui-gift-kinds' : 'ui-gift-choices'}>
                {step === 1
                  ? kinds.map((entry) => <ChoiceCard key={entry.value} value={entry.value} title={entry.label} icon={entry.icon} />)
                  : limits.map((value) => <ChoiceCard key={value} value={String(value)} title={`Up to ${formatCurrency(value)}`} />)}
              </RadioGroup>
            </Field>
            <div className="ui-gift-actions">
              <Button disabled={step === 1} onClick={() => go(1)}>
                Back
              </Button>
              <Button variant="primary" onClick={forward}>
                {step === 1 ? 'Next' : 'Find gift'}
              </Button>
            </div>
          </div>
          <div className="ui-gift-media">
            <GiftArt />
          </div>
        </div>
      )}
    </>
  );
}

/** Two questions, and the one gift that answers them best. */
export function GiftFinder({ choices, kinds, limits, itemHref, onMatch, loading, error, onRetry }: GiftFinderProps) {
  if (loading || error) {
    return (
      <Band>
        <PageState title="Find a gift" loading={loading} error={error} onRetry={onRetry} />
      </Band>
    );
  }
  // A price or budget that is not a whole number of cents cannot be compared.
  const priced = choices.filter((choice) => Number.isSafeInteger(choice.product.price) && choice.product.price >= 0);
  const budgets = limits.filter((value) => Number.isSafeInteger(value) && value >= 0);
  const ready = priced.length > 0 && kinds.length > 0 && budgets.length > 0;
  return (
    <Band className="ui-gift">
      <Text as="h1" size="title" className="ui-gift-title">
        Find a gift
      </Text>
      {ready ? (
        // Other goods, kinds or budgets start the search afresh.
        <Finder
          key={JSON.stringify([priced, kinds, budgets])}
          choices={priced}
          kinds={kinds}
          limits={budgets}
          itemHref={itemHref}
          onMatch={onMatch}
        />
      ) : (
        <EmptyState icon="heart" title="No gifts available." />
      )}
    </Band>
  );
}
