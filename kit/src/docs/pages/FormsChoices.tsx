import { useState } from 'react';
import { Checkbox, CheckboxGroup, ChoiceCard, Radio, RadioGroup, Switch } from '../../components/Choice';
import { Field } from '../../components/Field';
import { Stack, Surface, Text } from '../../components/Primitives';
import { Segmented } from '../../components/Segmented';
import { DocPage, Example, Section } from '../Demo';

const REGIONS = ['Europe', 'Americas', 'Asia Pacific'];

export function FormsChoices() {
  const [regions, setRegions] = useState<string[]>(['Europe']);
  const [plan, setPlan] = useState('team');
  const [range, setRange] = useState('week');
  const [view, setView] = useState('list');
  const [sync, setSync] = useState(true);
  const all = regions.length === REGIONS.length;

  return (
    <DocPage
      title="Choices"
      lead="Checkboxes, radios, switches, cards that are options, and the segmented control. The switch and the segmented control are the ones of the Relay window: the knob swells while it is held and the thumb slides."
    >
      <Section title="Checkbox" note="A parent box shows a dash while only some of its children are ticked.">
        <Example
          layout="column"
          code={`<Checkbox label="All regions" checked={all} indeterminate={some && !all} onChange={toggleAll} />
<CheckboxGroup value={regions} onChange={setRegions}>
  <Checkbox value="Europe" label="Europe" />
</CheckboxGroup>`}
        >
          <Stack gap={10} align="start">
            <Checkbox label="All regions" checked={all} indeterminate={regions.length > 0 && !all} onChange={(next) => setRegions(next ? REGIONS : [])} />
            <CheckboxGroup value={regions} onChange={setRegions} style={{ paddingInlineStart: 28 }}>
              {REGIONS.map((region) => (
                <Checkbox key={region} value={region} label={region} />
              ))}
            </CheckboxGroup>
          </Stack>
          <Stack gap={10} align="start">
            <Checkbox defaultChecked label="Email me the weekly summary" description="Every Monday at 9:00, in your own time zone." />
            <Checkbox label="A very long label wraps onto the next line and the box stays on the first line of it, however narrow the column gets" />
            <Checkbox label="Disabled" disabled />
            <Checkbox label="Disabled and ticked" disabled defaultChecked />
          </Stack>
        </Example>
        <Example title="In a field" layout="column">
          <div className="doc-form">
            <Field label="Terms" group error="Accept the terms to continue.">
              <Checkbox label="I accept the terms of service" invalid />
            </Field>
          </div>
        </Example>
      </Section>

      <Section title="Radio" note="Arrow keys move to the next option and choose it; a disabled option is skipped.">
        <Example
          layout="column"
          code={`<Field label="Billing period" group>
  <RadioGroup value={plan} onChange={setPlan}>
    <Radio value="free" label="Free" description="Up to 3 people." />
    <Radio value="team" label="Team" />
  </RadioGroup>
</Field>`}
        >
          <div className="doc-form">
            <Field label="Plan" group hint="You can change it at any time.">
              <RadioGroup value={plan} onChange={setPlan}>
                <Radio value="free" label="Free" description="Up to 3 people, 1 GB of files." />
                <Radio value="team" label="Team" description="Unlimited people, 100 GB of files." />
                <Radio value="business" label="Business" description="Single sign-on and audit log." />
                <Radio value="legacy" label="Legacy" description="No longer offered." disabled />
              </RadioGroup>
            </Field>
            <Field label="Reply to" group>
              <RadioGroup defaultValue="all" orientation="horizontal">
                <Radio value="all" label="Everyone" />
                <Radio value="team" label="My team" />
                <Radio value="none" label="No one" />
              </RadioGroup>
            </Field>
          </div>
        </Example>
      </Section>

      <Section title="Switch" note="For a setting that takes effect at once. Hold it to see the knob swell.">
        <Example
          layout="column"
          code={`<Switch label="Sync over mobile data" checked={sync} onChange={setSync} />
<Switch labelPosition="start" label="Notifications" description="Sounds and banners." />`}
        >
          <Stack gap={14} align="start">
            <Switch label="Sync over mobile data" checked={sync} onChange={setSync} />
            <Switch size="sm" label="Compact" defaultChecked />
            <Switch label="Disabled" disabled />
            <Switch label="Disabled and on" disabled defaultChecked />
          </Stack>
        </Example>
        <Example title="Settings rows" layout="block" well>
          <Surface variant="card" style={{ maxWidth: 480, padding: '6px 16px' }}>
            <Stack gap={0}>
              <div style={{ paddingBlock: 12 }}>
                <Switch labelPosition="start" label="Notifications" description="Sounds and banners for new messages." defaultChecked />
              </div>
              <div style={{ paddingBlock: 12, borderTop: '1px solid var(--ui-line)' }}>
                <Switch labelPosition="start" label="Read receipts" description="Let people see when you have read their message." />
              </div>
              <div style={{ paddingBlock: 12, borderTop: '1px solid var(--ui-line)' }}>
                <Switch labelPosition="start" label="Two-step sign-in" description="Managed by your administrator." disabled defaultChecked />
              </div>
            </Stack>
          </Surface>
        </Example>
      </Section>

      <Section title="Choice cards" note="A whole card as one option. Radio cards belong to a radio group; checkbox cards stand alone or share a group.">
        <Example
          layout="column"
          code={`<RadioGroup aria-label="Shipping" defaultValue="standard">
  <ChoiceCard value="standard" icon="truck" title="Standard" description="3 to 5 working days" end="Free" />
</RadioGroup>`}
        >
          <div className="doc-form" data-wide="">
            <RadioGroup aria-label="Shipping" defaultValue="standard" style={{ alignItems: 'stretch' }}>
              <ChoiceCard value="standard" icon="truck" title="Standard" description="3 to 5 working days" end="Free" />
              <ChoiceCard value="express" icon="bolt" title="Express" description="Next working day, signed for on delivery" end="$12.00" />
              <ChoiceCard value="pickup" icon="box" title="Pick up in store" description="Not available for this order." end="Free" disabled />
            </RadioGroup>
            <CheckboxGroup aria-label="Add-ons" defaultValue={['backup']} style={{ alignItems: 'stretch' }}>
              <ChoiceCard type="checkbox" value="backup" title="Daily backup" description="Thirty days of history for every file." end="$4 / mo" />
              <ChoiceCard type="checkbox" value="support" title="Priority support" description="Answers within one hour, every day of the week." end="$9 / mo" />
            </CheckboxGroup>
          </div>
        </Example>
      </Section>

      <Section title="Segmented control" note="A few options in one bar. It is a radio group for the keyboard and for screen readers.">
        <Example
          layout="column"
          code={`<Segmented aria-label="Range" value={range} onChange={setRange}
  options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }]} />`}
        >
          <Stack gap={14} align="start">
            <Segmented
              aria-label="Range"
              value={range}
              onChange={setRange}
              options={[
                { value: 'day', label: 'Day' },
                { value: 'week', label: 'Week' },
                { value: 'month', label: 'Month' },
                { value: 'year', label: 'Year' },
              ]}
            />
            <Segmented
              aria-label="View"
              size="sm"
              value={view}
              onChange={setView}
              options={[
                { value: 'list', icon: 'list', title: 'List' },
                { value: 'grid', icon: 'grid', title: 'Grid' },
                { value: 'board', icon: 'board', title: 'Board' },
              ]}
            />
            <Segmented
              aria-label="Status"
              size="lg"
              defaultValue="open"
              options={[
                { value: 'open', label: 'Open', icon: 'inbox' },
                { value: 'done', label: 'Done', icon: 'check' },
                { value: 'archived', label: 'Archived', disabled: true },
              ]}
            />
            <Text tone="muted" size="small" aria-live="polite">
              Showing the {range} as a {view}.
            </Text>
          </Stack>
          <div style={{ maxWidth: 420 }}>
            <Segmented
              aria-label="Billing"
              block
              defaultValue="yearly"
              options={[
                { value: 'monthly', label: 'Monthly' },
                { value: 'yearly', label: 'Yearly, two months free' },
              ]}
            />
          </div>
        </Example>
      </Section>
    </DocPage>
  );
}
