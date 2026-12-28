import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Checkbox, Switch } from '../components/Choice';
import { TimeInput } from '../components/DatePicker';
import { Field, FormActions, FormRow } from '../components/Field';
import { Form } from '../components/Form';
import { Text } from '../components/Primitives';
import { Table } from '../components/Table';
import { useForm, type FormConfig } from '../lib/useForm';

/** What the notices are about, in reading order. */
export const NOTICES = [
  { id: 'mentions', label: 'Mentions', note: 'Somebody writes your name.' },
  { id: 'replies', label: 'Replies', note: 'An answer to something you wrote.' },
  { id: 'orders', label: 'New orders', note: 'As they come in.' },
  { id: 'reports', label: 'Weekly report', note: 'Monday morning.' },
] as const;

export const CHANNELS = [
  { id: 'email', label: 'Email' },
  { id: 'push', label: 'Push' },
] as const;

export type NoticeValues = {
  /** The chosen pairs: "mentions.email". */
  on: string[];
  quiet: boolean;
  from: string;
  to: string;
};

export function SettingsNotices({ initial, onSubmit }: { initial: NoticeValues; onSubmit: FormConfig<NoticeValues>['onSubmit'] }) {
  const form = useForm<NoticeValues>({
    initial,
    validate: ({ quiet, from, to }) => ({
      from: quiet && !from ? 'Enter a time.' : '',
      to: !quiet ? '' : !to ? 'Enter a time.' : to === from ? 'Choose another time than the start.' : '',
    }),
    onSubmit,
  });
  const toggle = (key: string, on: boolean) => form.set('on', [...form.values.on.filter((entry) => entry !== key), ...(on ? [key] : [])].sort());

  return (
    <Form form={form} aria-label="Notifications">
      <Card level={2} title="What we tell you about" flush>
        <Table label="Notifications" className="ui-notices">
          <thead>
            <tr>
              <th scope="col">About</th>
              {CHANNELS.map((channel) => (
                <th key={channel.id} scope="col">
                  {channel.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {NOTICES.map((notice) => (
              <tr key={notice.id}>
                <th scope="row">
                  <Text as="span">{notice.label}</Text>
                  <Text as="span" size="small" tone="muted">
                    {notice.note}
                  </Text>
                </th>
                {CHANNELS.map((channel) => {
                  const key = `${notice.id}.${channel.id}`;
                  return (
                    <td key={channel.id}>
                      <Checkbox aria-label={`${notice.label} by ${channel.label.toLowerCase()}`} checked={form.values.on.includes(key)} onChange={(on) => toggle(key, on)} />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
      <Card level={2} title="Quiet hours" description="Nothing makes a sound in this time. It is all there when you look.">
        <div className="ui-form">
          <Switch labelPosition="start" label="Keep quiet every day" checked={form.values.quiet} onChange={(on) => form.set('quiet', on)} />
          {form.values.quiet ? (
            <FormRow minWidth={140}>
              <Field label="From" error={form.errors.from}>
                <TimeInput {...form.bind('from')} />
              </Field>
              <Field label="To" error={form.errors.to}>
                <TimeInput {...form.bind('to')} />
              </Field>
            </FormRow>
          ) : null}
        </div>
      </Card>
      <FormActions>
        <Button variant="ghost" disabled={!form.dirty || form.submitting} onClick={() => form.reset()}>
          Discard
        </Button>
        <Button type="submit" variant="primary" disabled={!form.dirty} loading={form.submitting}>
          Save changes
        </Button>
      </FormActions>
    </Form>
  );
}
