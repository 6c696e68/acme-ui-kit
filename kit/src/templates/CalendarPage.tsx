import { useState } from 'react';
import { Button, ButtonGroup, IconButton } from '../components/Button';
import { dayLabel } from '../components/Calendar';
import { CalendarMonth, type CalendarEvent } from '../components/CalendarMonth';
import { Card } from '../components/Card';
import { Checkbox, CheckboxGroup } from '../components/Choice';
import { DatePicker, TimeInput } from '../components/DatePicker';
import { Dialog } from '../components/Dialog';
import { EmptyState } from '../components/EmptyState';
import { Field, FormActions, FormRow } from '../components/Field';
import { Form } from '../components/Form';
import { Input } from '../components/Input';
import { List, ListRow } from '../components/List';
import { Stack } from '../components/Primitives';
import { Select } from '../components/Select';
import { PageHeader } from '../components/Shell';
import { addMonths, isSameDay, MONTHS, startOfMonth } from '../lib/dates';
import { needed } from '../lib/rules';
import { useForm } from '../lib/useForm';
import { PageState, type PageStateProps } from './PageState';

export type EventColor = NonNullable<CalendarEvent['color']>;
export type CalendarSource = { id: string; name: string; color: EventColor };
export type PlannedEvent = CalendarEvent & { source: string };
export type EventValues = { title: string; date: Date | null; time: string; source: string };

type CalendarPageDataProps = {
  events: PlannedEvent[];
  sources: CalendarSource[];
  today: Date;
  onAdd: (event: EventValues) => Promise<unknown>;
};

export type CalendarPageProps = PageStateProps & CalendarPageDataProps;

/** Whole days first, then by the clock. */
const byTime = (a: CalendarEvent, b: CalendarEvent): number => (a.time ?? '').localeCompare(b.time ?? '');

function EventForm({ sources, day, onSubmit, onCancel }: { sources: CalendarSource[]; day: Date; onSubmit: (values: EventValues) => Promise<void>; onCancel: () => void }) {
  const form = useForm<EventValues>({
    initial: { title: '', date: day, time: '', source: sources[0]?.id ?? '' },
    validate: ({ title, date }) => ({ title: needed(title, 'a title'), date: date ? '' : 'Choose a day.' }),
    onSubmit,
  });
  return (
    <Form form={form} aria-label="New event">
      <Field label="Title" error={form.errors.title}>
        <Input {...form.bind('title')} />
      </Field>
      <FormRow minWidth={150}>
        <Field label="Day" error={form.errors.date}>
          <DatePicker {...form.bind('date')} />
        </Field>
        <Field label="Time" optional hint="Empty for the whole day">
          <TimeInput {...form.bind('time')} />
        </Field>
      </FormRow>
      <Field label="Calendar">
        <Select options={sources.map(({ id, name }) => ({ value: id, label: name }))} value={form.values.source} onChange={(source) => form.set('source', source)} />
      </Field>
      <FormActions>
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" loading={form.submitting}>
          Add
        </Button>
      </FormActions>
    </Form>
  );
}

/** A month, the day somebody chose, and which calendars are shown. */
export function CalendarPage({ events, sources, today, onAdd, loading, error, onRetry }: CalendarPageProps) {
  if (error || loading) return <PageState title="Calendar" loading={loading} error={error} onRetry={onRetry} />;
  return <CalendarPageView events={events} sources={sources} today={today} onAdd={onAdd} />;
}

function CalendarPageView({ events, sources, today, onAdd }: CalendarPageDataProps) {
  const [list, setList] = useState(events);
  const [month, setMonth] = useState(() => startOfMonth(today));
  const [day, setDay] = useState(today);
  const [on, setOn] = useState(() => sources.map((source) => source.id));
  const [adding, setAdding] = useState(false);
  const shown = list.filter((event) => on.includes(event.source)).sort(byTime);
  const ofDay = shown.filter((event) => isSameDay(event.date, day));
  const goTo = (next: Date) => {
    setMonth(startOfMonth(next));
    setDay(next);
  };
  return (
    <Stack gap={20}>
      <PageHeader
        title={`${MONTHS[month.getMonth()]} ${month.getFullYear()}`}
        actions={
          <>
            <ButtonGroup label="Month">
              <IconButton icon="chevron-left" label="Previous month" onClick={() => setMonth(addMonths(month, -1))} />
              <Button onClick={() => goTo(today)}>Today</Button>
              <IconButton icon="chevron" label="Next month" onClick={() => setMonth(addMonths(month, 1))} />
            </ButtonGroup>
            <Button variant="primary" icon="plus" onClick={() => setAdding(true)}>
              New event
            </Button>
          </>
        }
      />
      <div className="ui-main-aside" data-aside="narrow">
        <CalendarMonth month={month} events={shown} today={today} selected={day} onSelectDay={setDay} onSelectEvent={(event) => setDay(event.date)} />
        <Stack gap={16}>
          <Card level={2} title={dayLabel(day)} flush={ofDay.length > 0}>
            {ofDay.length ? (
              <List inset>
                {ofDay.map((event) => (
                  <ListRow key={event.id} title={event.title} description={`${event.time ?? 'The whole day'}, ${sources.find((source) => source.id === event.source)?.name ?? ''}`} leading={<i className="ui-event-dot" data-series={event.color ?? 1} />} />
                ))}
              </List>
            ) : (
              <EmptyState size="sm" icon="calendar" title="Nothing planned" />
            )}
          </Card>
          <Card level={2} title="Calendars">
            <CheckboxGroup aria-label="Calendars" value={on} onChange={setOn}>
              {sources.map((source) => (
                <Checkbox
                  key={source.id}
                  value={source.id}
                  label={
                    <span className="ui-event-source">
                      <i className="ui-event-dot" data-series={source.color} />
                      {source.name}
                    </span>
                  }
                />
              ))}
            </CheckboxGroup>
          </Card>
        </Stack>
      </div>
      <Dialog open={adding} onClose={() => setAdding(false)} size="sm" icon="calendar" title="New event">
        <EventForm
          sources={sources}
          day={day}
          onCancel={() => setAdding(false)}
          onSubmit={async (values) => {
            await onAdd(values);
            const { date } = values;
            if (!date) return;
            setList((before) => [...before, { id: `event-${Date.now()}`, title: values.title.trim(), date, time: values.time || undefined, source: values.source, color: sources.find((source) => source.id === values.source)?.color }]);
            setOn((before) => (before.includes(values.source) ? before : [...before, values.source]));
            goTo(date);
            setAdding(false);
          }}
        />
      </Dialog>
    </Stack>
  );
}
