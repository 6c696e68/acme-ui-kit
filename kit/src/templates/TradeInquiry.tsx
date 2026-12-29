import { useEffect, useRef, useState } from 'react';
import { Button } from '../components/Button';
import { Card, StatTile } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { Field } from '../components/Field';
import { Form } from '../components/Form';
import { Input, Textarea } from '../components/Input';
import { Text, Tile } from '../components/Primitives';
import { NativeSelect } from '../components/Select';
import { Slider } from '../components/Slider';
import { Band } from '../components/site/Band';
import { FeatureSplit, StepsBlock } from '../components/site/Features';
import { formatCurrency } from '../lib/format';
import { isEmail } from '../lib/mask';
import { useForm, type FormConfig } from '../lib/useForm';
import { PageState, type PageStateProps } from './PageState';
import './examples.css';
import './templates.css';
import './TradeInquiry.css';

type Request = { email: string; volume: string; note: string };

export type TradeInquiryProps = PageStateProps & {
  points: string[];
  /** The price of one pack, in cents. */
  packs: { name: string; price: number }[];
  steps: { title: string; text: string }[];
  /** Bands of packs, written "10-24" or "100+". */
  volumes: string[];
  onSubmit: FormConfig<Request>['onSubmit'];
};

const TITLE = 'Wholesale tea';
const LEAST = 10;
const MOST = 150;

/** The first and last count of a band; nothing for a band that is not written as one. */
function bandOf(text: string): { low: number; high: number } | undefined {
  const match = /^(\d+)(?:-(\d+)|\+)$/.exec(text.trim());
  return match ? { low: Number(match[1]), high: match[2] ? Number(match[2]) : Infinity } : undefined;
}

const bandFor = (volumes: string[], count: number): string =>
  volumes.find((volume) => {
    const band = bandOf(volume);
    return band !== undefined && count >= band.low && count <= band.high;
  }) ?? '';

/** The estimate in cents; nothing when the price cannot be counted with. */
function totalOf(price: number, count: number): number | undefined {
  const total = price * count;
  return Number.isSafeInteger(price) && price >= 0 && Number.isSafeInteger(total) ? total : undefined;
}

function Terms({ points, packs, volumes, onSubmit }: Pick<TradeInquiryProps, 'points' | 'packs' | 'volumes' | 'onSubmit'>) {
  const [chosen, setChosen] = useState('');
  const [count, setCount] = useState(LEAST);
  // Counts the changes of what the request is about: a result belongs to one of them, also when old data returns.
  const data = JSON.stringify([packs, volumes]);
  const version = useRef({ data, number: 0 });
  if (version.current.data !== data) version.current = { data, number: version.current.number + 1 };
  const [sent, setSent] = useState<number | null>(null);
  const done = sent === version.current.number;
  const picked = packs.find((pack) => pack.name === chosen);
  // A pack that left the list does not come back as chosen.
  if (chosen && !picked) setChosen('');
  const pack = picked ?? packs[0]!;
  const total = totalOf(pack.price, count);

  const form = useForm<Request>({
    initial: { email: 'cafe@example.com', volume: '', note: '' },
    validate: ({ email, volume }) => ({
      email: isEmail(email) ? '' : 'Enter a valid email.',
      volume: volumes.includes(volume) ? '' : 'Choose a volume.',
    }),
    onSubmit: async (values) => {
      if (total === undefined) return { message: 'This pack has no valid price. Choose another.' };
      const asked = version.current.number;
      let problem;
      try {
        problem = await onSubmit(values);
      } catch {
        return version.current.number === asked ? { message: 'Request failed. Try again.' } : undefined;
      }
      if (version.current.number !== asked) return;
      if (problem?.message || Object.values(problem?.errors ?? {}).some(Boolean)) return problem;
      setSent(asked);
    },
  });
  // A band that is no longer offered leaves the form; what was typed stays.
  const lost = form.values.volume !== '' && !volumes.includes(form.values.volume);
  useEffect(() => {
    if (lost) form.reset({ ...form.values, volume: '' });
  }, [lost]);

  const success = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (done) success.current?.focus();
  }, [done]);

  const changeCount = (next: number) => {
    setCount(next);
    form.set('volume', bandFor(volumes, next));
  };
  const changeVolume = (next: string) => {
    form.set('volume', next);
    const band = bandOf(next);
    if (band) setCount(Math.min(MOST, Math.max(LEAST, band.low)));
  };

  return (
    <div className="ui-wholesale">
      <FeatureSplit
        className="ui-wholesale-offer"
        title="Tea for your cafe"
        note="Estimate a pack order."
        points={points}
        media={
          <div className="ui-example-stack">
            <div className="ui-example-art ui-wholesale-art" aria-hidden="true">
              <span className="ui-example-pack" />
              <span className="ui-example-pack" />
              <span className="ui-example-pack" />
              <span className="ui-example-tea" />
            </div>
            <Card>
              <div className="ui-example-stack">
                <Field label="Pack">
                  <NativeSelect options={packs.map(({ name }) => ({ value: name, label: name }))} value={pack.name} onChange={setChosen} />
                </Field>
                <Field group label="Packs">
                  <Slider min={LEAST} max={MOST} step={1} value={count} onChange={changeCount} aria-label="Packs" showValue />
                </Field>
              </div>
            </Card>
            <StatTile label="Estimate" value={total === undefined ? 'Unavailable' : formatCurrency(total)} />
          </div>
        }
      />
      <Card title="Request terms" level={2}>
        {done ? (
          <div ref={success} className="ui-wholesale-done" role="status" tabIndex={-1}>
            <Tile icon="check" tone="accent" />
            <div>
              <Text size="heading">Request recorded.</Text>
              <Text tone="muted">Demo only. No email sent.</Text>
            </div>
          </div>
        ) : (
          <Form form={form} aria-label="Request terms">
            <Field label="Email" error={form.errors.email}>
              <Input {...form.bind('email')} type="email" autoComplete="email" placeholder="cafe@example.com" />
            </Field>
            <Field label="Volume" hint="Packs in one order." error={form.errors.volume}>
              <NativeSelect options={volumes.map((value) => ({ value, label: value }))} value={form.values.volume} onChange={changeVolume} placeholder="Choose a volume" />
            </Field>
            <Field label="Note" optional error={form.errors.note}>
              <Textarea {...form.bind('note')} showCount maxLength={300} rows={4} />
            </Field>
            <Button type="submit" variant="primary" block loading={form.submitting}>
              Request terms
            </Button>
          </Form>
        )}
      </Card>
    </div>
  );
}

/** Wholesale: an estimate of an order of packs, and a request for trade terms. */
export function TradeInquiry({ points, packs, steps, volumes, onSubmit, loading, error, onRetry }: TradeInquiryProps) {
  if (loading || error) {
    return (
      <Band>
        <PageState title={TITLE} loading={loading} error={error} onRetry={onRetry} />
      </Band>
    );
  }
  const paused = packs.length === 0 || volumes.length === 0;
  const head = (
    <div className="ui-page-head">
      <Text as="h1" size="display">
        {TITLE}
      </Text>
    </div>
  );
  if (paused) {
    return (
      <Band>
        {head}
        <EmptyState icon="inbox" title="Trade requests are paused." />
      </Band>
    );
  }
  return (
    <>
      <Band>
        {head}
        <Terms points={points} packs={packs} volumes={volumes} onSubmit={onSubmit} />
      </Band>
      {steps.length > 0 ? (
        <Band tone="box" title="Next steps">
          <StepsBlock items={steps} />
        </Band>
      ) : null}
    </>
  );
}
