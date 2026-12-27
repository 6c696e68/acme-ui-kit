import { useState } from 'react';
import { Accordion } from '../../components/Accordion';
import { Breadcrumb } from '../../components/Breadcrumb';
import { Button } from '../../components/Button';
import { Pagination } from '../../components/Pagination';
import { Stack, Text } from '../../components/Primitives';
import { Stepper, Steps } from '../../components/Steps';
import { Tabs } from '../../components/Tabs';
import { DocPage, Example, Section } from '../Demo';

const QUESTIONS = [
  { value: 'cancel', title: 'Can I cancel at any time?', content: 'Yes. The plan runs until the end of the month that is already paid, and your data stays available for another 30 days.' },
  { value: 'seats', title: 'How are seats counted?', content: 'Everyone who can sign in takes a seat. Guests who only view a shared link do not.' },
  { value: 'invoice', title: 'Do you send invoices?', content: 'An invoice is sent to the billing address on the first day of each month.' },
  { value: 'onprem', title: 'Self-hosting (coming later)', content: '', disabled: true },
];

const STEPS = [
  { label: 'Account', description: 'Your name and email' },
  { label: 'Workspace', description: 'What your team is called' },
  { label: 'Invite people', description: 'You can do this later' },
  { label: 'Finish' },
];

export function Navigation() {
  const [page, setPage] = useState(10);
  const [step, setStep] = useState(1);

  return (
    <DocPage title="Navigation" lead="Moving between views, pages and the parts of a longer task.">
      <Section title="Tabs" note="Arrows move and select, Home and End go to the ends. On a narrow screen the row scrolls sideways.">
        <Example
          layout="column"
          code={`<Tabs
  label="Order"
  items={[
    { value: 'items', label: 'Items', count: 3, content: <Items /> },
    { value: 'history', label: 'History', content: <History /> },
  ]}
/>`}
        >
          <Tabs
            label="Order"
            items={[
              { value: 'items', label: 'Items', count: 3, content: <Text tone="muted">Three items, packed on Tuesday.</Text> },
              { value: 'history', label: 'History', content: <Text tone="muted">Paid, packed, handed to the carrier.</Text> },
              { value: 'notes', label: 'Notes', content: <Text tone="muted">No notes on this order.</Text> },
              { value: 'refunds', label: 'Refunds', disabled: true },
            ]}
          />
        </Example>
        <Example layout="column" code={`<Tabs variant="pill" label="Period" items={…} />
<Tabs variant="box" label="View" items={…} />`}>
          <Tabs
            variant="pill"
            label="Section"
            items={[
              { value: 'overview', label: 'Overview', icon: 'grid' },
              { value: 'people', label: 'People', icon: 'users' },
              { value: 'files', label: 'Files', icon: 'folder' },
              { value: 'settings', label: 'Settings', icon: 'gear' },
            ]}
          />
          <Tabs
            variant="box"
            label="Period"
            items={[
              { value: 'day', label: 'Day' },
              { value: 'week', label: 'Week' },
              { value: 'month', label: 'Month' },
            ]}
          />
        </Example>
      </Section>

      <Section title="Accordion" note="For text most people skip. A closed answer cannot be reached with Tab.">
        <Example layout="column" code={`<Accordion single items={questions} defaultValue={['cancel']} />`}>
          <Accordion single items={QUESTIONS} defaultValue={['cancel']} />
        </Example>
        <Example layout="column" code={`<Accordion variant="card" items={questions} />`}>
          <Accordion variant="card" items={QUESTIONS.slice(0, 3)} />
        </Example>
      </Section>

      <Section title="Breadcrumb and pages">
        <Example layout="column" code={`<Breadcrumb items={[{ label: 'Orders', href: '…' }, { label: 'Order 10482' }]} />
<Pagination page={page} pageCount={20} onChange={setPage} />`}>
          <Breadcrumb items={[{ label: 'Home', href: '#/' }, { label: 'Customers and wholesale partners in northern Europe', href: '#/navigation' }, { label: 'Order 10482' }]} />
          <Pagination page={page} pageCount={20} onChange={setPage} />
          <Pagination page={page} pageCount={20} onChange={setPage} compact label="Pages, compact" />
        </Example>
      </Section>

      <Section title="Steps" note="On a phone the row turns into a column. The stepper says the same in one line.">
        <Example layout="column" code={`<Steps items={steps} current={1} onSelect={setStep} />
<Stepper step={2} count={4} label="Workspace" />`}>
          <Steps items={STEPS} current={step} onSelect={setStep} />
          <Stack direction="row" gap={8}>
            <Button size="sm" variant="secondary" disabled={step === 0} onClick={() => setStep(step - 1)}>
              Back
            </Button>
            <Button size="sm" variant="primary" disabled={step === STEPS.length} onClick={() => setStep(step + 1)}>
              Continue
            </Button>
          </Stack>
        </Example>
        <Example>
          <Steps orientation="vertical" items={STEPS} current={step} label="Steps, vertical" />
          <div className="doc-form">
            <Stepper step={Math.min(step + 1, STEPS.length)} count={STEPS.length} label={STEPS[Math.min(step, STEPS.length - 1)]?.label} />
          </div>
        </Example>
      </Section>
    </DocPage>
  );
}
