import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ChoiceCard, RadioGroup } from '../components/Choice';
import { EmptyState } from '../components/EmptyState';
import { Field } from '../components/Field';
import { Form } from '../components/Form';
import { Text, Tile } from '../components/Primitives';
import { Timeline } from '../components/Timeline';
import { Band } from '../components/site/Band';
import { Hero } from '../components/site/Hero';
import { formatDate, formatTime } from '../lib/format';
import { useForm } from '../lib/useForm';
import { PageState, type PageStateProps } from './PageState';
import type { Product } from './shop';
import './examples.css';
import './templates.css';
import './TastingEvent.css';

export type TastingEventProps = PageStateProps & {
  slots: { id: string; at: Date; /** Seats that are still free. */ left: number }[];
  teas: Product[];
  agenda: { id: string; time: string; title: string; note: string }[];
  place: string;
  /** Reserves one seat at a session; rejects when it could not. */
  onReserve: (id: string) => Promise<void>;
};

type Slot = TastingEventProps['slots'][number];

const TITLE = 'Tea tasting';
const FAILED = 'Booking failed. Try again.';

// What makes a session the same one: not its seats, which go down when somebody else books.
const stampOf = (slot: Slot, place: string): string => JSON.stringify([slot.id, slot.at.getTime(), place]);
const isOpen = (slot: Slot): boolean => Number.isSafeInteger(slot.left) && slot.left > 0;
const seatsOf = (slot: Slot): string => (isOpen(slot) ? `${slot.left} ${slot.left === 1 ? 'seat' : 'seats'} left` : 'Full');
const whenOf = (at: Date): string => `${formatDate(at)} · ${formatTime(at)}`;

/** Enter on a radio reserves, as it does in a text field. */
function submitOnEnter(event: KeyboardEvent<HTMLDivElement>): void {
  if (event.key !== 'Enter') return;
  event.preventDefault();
  (event.target as HTMLElement).closest('form')?.requestSubmit();
}

function Booking({ slots, place, onReserve }: Pick<TastingEventProps, 'slots' | 'place' | 'onReserve'>) {
  const [done, setDone] = useState<string | null>(null);
  const find = (stamp: string) => slots.find((slot) => stampOf(slot, place) === stamp);
  // Counts the changes of the schedule: a late answer is about the one it was sent from, also when that returns.
  const data = JSON.stringify(slots.map((slot) => stampOf(slot, place)));
  const version = useRef({ data, number: 0 });
  if (version.current.data !== data) version.current = { data, number: version.current.number + 1 };
  const form = useForm<{ pick: string }>({
    initial: { pick: '' },
    validate: ({ pick }) => {
      if (!pick) return { pick: 'Choose a time.' };
      const slot = find(pick);
      return slot && isOpen(slot) ? {} : { pick: 'That seat is gone. Choose another time.' };
    },
    onSubmit: async ({ pick }) => {
      const slot = find(pick);
      if (!slot) return;
      const asked = version.current.number;
      try {
        await onReserve(slot.id);
      } catch {
        return version.current.number === asked ? { message: FAILED } : undefined;
      }
      if (version.current.number === asked) setDone(pick);
    },
  });
  const reserved = done === null ? undefined : find(done);
  if (done !== null && !reserved) setDone(null);
  // A session that is no longer offered takes its pick with it.
  const lost = form.values.pick !== '' && !find(form.values.pick);
  useEffect(() => {
    if (lost) form.reset({ pick: '' });
  }, [lost]);

  const full = !slots.some(isOpen);
  const success = useRef<HTMLDivElement>(null);
  const fullNote = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (done !== null) success.current?.focus();
  }, [done]);
  const wasFull = useRef(full);
  useEffect(() => {
    // The button left with the last seat: the focus it had goes to what says why.
    if (full && !wasFull.current && document.activeElement === document.body) fullNote.current?.focus();
    wasFull.current = full;
  }, [full]);

  if (reserved) {
    return (
      <div ref={success} className="ui-tasting-done" role="status" tabIndex={-1}>
        <Tile icon="check" tone="accent" />
        <div>
          <Text size="heading">Seat reserved.</Text>
          <Text tone="muted">{whenOf(reserved.at)}</Text>
          <Text tone="muted">{place}</Text>
        </div>
      </div>
    );
  }
  return (
    <Form form={form} aria-label="Reserve a seat">
      <Field group label="Session" error={form.errors.pick}>
        <RadioGroup {...form.bind('pick')} onKeyDown={submitOnEnter}>
          {slots.map((slot) => (
            <ChoiceCard key={slot.id} value={stampOf(slot, place)} title={whenOf(slot.at)} description={seatsOf(slot)} disabled={!isOpen(slot)} />
          ))}
        </RadioGroup>
      </Field>
      {full ? (
        <div ref={fullNote} role="status" tabIndex={-1}>
          <Text weight="medium">All sessions full.</Text>
        </div>
      ) : (
        <Button type="submit" variant="primary" block loading={form.submitting}>
          Reserve a seat
        </Button>
      )}
    </Form>
  );
}

/** A tasting: what is poured, how the session goes, and a seat to reserve. */
export function TastingEvent({ slots, teas, agenda, place, onReserve, loading, error, onRetry }: TastingEventProps) {
  if (loading || error) {
    return (
      <Band>
        <PageState title={TITLE} loading={loading} error={error} onRetry={onRetry} />
      </Band>
    );
  }
  if (slots.length === 0) {
    return (
      <Band>
        <div className="ui-page-head">
          <Text as="h1" size="display">
            {TITLE}
          </Text>
        </div>
        <EmptyState icon="calendar" title="New dates coming soon." />
      </Band>
    );
  }
  return (
    <>
      <Hero
        layout="split"
        tint={2}
        level={1}
        eyebrow={place}
        title={TITLE}
        media={
          teas.length > 0 ? (
            <Card>
              <ul className="ui-tasting-flight" aria-label="Teas to taste">
                {teas.map((tea) => (
                  <li key={tea.id}>
                    <div className="ui-example-art" aria-hidden="true">
                      <span className="ui-example-tea" />
                    </div>
                    <Text as="span" size="small" weight="medium">
                      {/* A pack size such as "50 g" does not break apart. */}
                      {tea.name.replace(/(\d) (?=k?g\b)/g, '$1\u00a0')}
                    </Text>
                  </li>
                ))}
              </ul>
            </Card>
          ) : undefined
        }
      />
      <Band>
        <div className="ui-tasting">
          {agenda.length > 0 ? (
            <Card title="Agenda" level={2}>
              <Timeline
                label="Agenda"
                items={agenda.map(({ id, time, title, note }) => ({
                  id,
                  time,
                  title,
                  children: <Text tone="muted">{note}</Text>,
                }))}
              />
            </Card>
          ) : null}
          <Card title="Choose a time" level={2}>
            <Booking slots={slots} place={place} onReserve={onReserve} />
          </Card>
        </div>
      </Band>
    </>
  );
}
