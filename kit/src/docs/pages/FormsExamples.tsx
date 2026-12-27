import { useState } from 'react';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import type { DateRange } from '../../components/Calendar';
import { DateRangePicker } from '../../components/DatePicker';
import { SearchInput } from '../../components/Input';
import { Stack, Text } from '../../components/Primitives';
import { Segmented } from '../../components/Segmented';
import { Select } from '../../components/Select';
import { useToast } from '../../components/Toast';
import type { SubmitProblem } from '../../lib/useForm';
import { RegisterForm, SignInForm } from '../../templates/AuthForms';
import { CheckoutForm, ProductForm, ProfileForm, WorkspaceForm } from '../../templates/ExampleForms';
import { DocPage, Example, Section } from '../Demo';

const ANSWERS = [
  { value: 'accepts', label: 'Accepts' },
  { value: 'refuses', label: 'Refuses' },
  { value: 'fails', label: 'Is down' },
];
const STATUSES = ['Paid', 'Packing', 'Refunded'].map((label) => ({ value: label, label }));
const NO_DATES: DateRange = [null, null];

export function FormsExamples() {
  const { toast } = useToast();
  const [answer, setAnswer] = useState('accepts');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<string[]>(['Paid']);
  const [dates, setDates] = useState<DateRange>(NO_DATES);
  const filters = (query ? 1 : 0) + (status.length ? 1 : 0) + (dates[0] ? 1 : 0);

  /** Stands in for a server: it takes a moment, then answers as chosen above. */
  const server =
    <Values,>(done: string, problem: SubmitProblem<Values>) =>
    async (): Promise<SubmitProblem<Values> | void> => {
      await new Promise((resolve) => setTimeout(resolve, 900));
      if (answer === 'fails') throw new Error('The demo server is down');
      if (answer === 'refuses') return problem;
      toast({ tone: 'positive', title: done });
      return undefined;
    };

  return (
    <DocPage title="Complete forms" lead="Whole forms to copy from. Send one empty: the focus goes to the first problem, and each mark goes away as soon as it is fixed.">
      <Section title="The server" note="Choose how the forms on this page are answered, then send one that is filled in.">
        <Example>
          <Segmented aria-label="The server" options={ANSWERS} value={answer} onChange={setAnswer} />
        </Example>
      </Section>
      <Section title="Sign in and register" note="Large controls, one column, one action. A refused sign-in never says which of the two was wrong.">
        <div className="doc-forms">
          <Card title="Sign in" level={3}>
            <SignInForm onSubmit={server('Signed in', { message: 'The email or the password is not right.' })} />
          </Card>
          <Card title="Create an account" level={3}>
            <RegisterForm onSubmit={server('Account created', { errors: { email: 'There is already an account with this email.' } })} />
          </Card>
        </div>
      </Section>
      <Section title="Profile" note="Save is available only when something changed. Discard goes back to what was saved last.">
        <Example
          layout="block"
          code={`const form = useForm({ initial, validate, onSubmit });

<Form form={form}>
  <Field label="Full name" error={form.errors.name}>
    <Input {...form.bind('name')} />
  </Field>
  <Button type="submit" disabled={!form.dirty} loading={form.submitting}>Save changes</Button>
</Form>`}
        >
          <ProfileForm
            initial={{ name: 'Maya Osei', handle: 'maya', email: 'maya@example.com', country: 'GB', bio: 'Runs the shop and the newsletter.', news: true }}
            onSubmit={server('Profile saved', { errors: { handle: 'Somebody else has this user name.' } })}
          />
        </Example>
      </Section>
      <Section title="Checkout" note="Card digits are grouped while they are typed, and checked before anything is sent.">
        <div className="doc-form" data-wide="">
          <Card>
            <CheckoutForm subtotal={8450} onSubmit={server('Order placed', { message: 'The bank refused the card. Try another one.' })} />
          </Card>
        </div>
      </Section>
      <Section title="New product" note="A long form in sections. The actions stay in reach at the bottom.">
        <Example layout="block">
          <ProductForm onSubmit={server('Product created', { errors: { name: 'There is already a product with this name.' } })} />
        </Example>
      </Section>
      <Section title="Step by step" note="Each step is checked before the next one opens. Steps that are done can be opened again.">
        <div className="doc-form" data-wide="">
          <Card>
            <WorkspaceForm onSubmit={server('Workspace created', { errors: { address: 'This address is taken.' } })} />
          </Card>
        </div>
      </Section>
      <Section title="Filters" note="No submit button: a filter works at once. Clear is there only when there is something to clear.">
        <Example layout="column">
          <Stack direction="row" gap={8} wrap align="center" role="search" aria-label="Filter orders">
            <SearchInput value={query} onChange={setQuery} placeholder="Search orders" style={{ flex: '1 1 200px' }} />
            <Select multiple aria-label="Status" options={STATUSES} value={status} onChange={setStatus} placeholder="Any status" className="doc-filter" />
            <DateRangePicker aria-label="Dates" value={dates} onChange={setDates} clearable className="doc-filter" />
            {filters ? (
              <Button
                variant="ghost"
                onClick={() => {
                  setQuery('');
                  setStatus([]);
                  setDates(NO_DATES);
                }}
              >
                Clear
              </Button>
            ) : null}
          </Stack>
          <Text size="small" tone="muted" role="status">
            {filters ? <Badge tone="accent">{filters === 1 ? '1 filter' : `${filters} filters`}</Badge> : 'No filters: all orders are shown.'}
          </Text>
        </Example>
      </Section>
    </DocPage>
  );
}
