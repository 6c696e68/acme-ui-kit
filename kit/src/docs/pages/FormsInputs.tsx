import { useState } from 'react';
import { Button, IconButton } from '../../components/Button';
import { Field, FormActions, FormRow, FormSection } from '../../components/Field';
import { Input, NumberInput, PasswordInput, SearchInput, Textarea } from '../../components/Input';
import { Link, Surface, Text } from '../../components/Primitives';
import { Backdrop } from '../../components/site/Backdrop';
import { DocPage, Example, Section } from '../Demo';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function FormsInputs() {
  const [email, setEmail] = useState('ada@acme');
  const [touched, setTouched] = useState(true);
  const [seats, setSeats] = useState<number | null>(5);
  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState('');
  const emailError = touched && !EMAIL.test(email) ? 'Enter an address like name@example.com.' : undefined;

  return (
    <DocPage
      title="Text inputs"
      lead="A Field gives a control its label, hint and error and wires them together for screen readers. Inputs share the three heights of buttons, so a row of controls lines up."
    >
      <Section title="Field" note="The error is linked to the control and marks it invalid. The hint stays, so the rule is still on screen while it is being fixed.">
        <Example
          layout="column"
          code={`<Field label="Work email" required hint="We only use it to sign you in." error={error}>
  <Input type="email" value={email} onChange={setEmail} />
</Field>`}
        >
          <div className="doc-form">
            <Field label="Work email" required hint="We only use it to sign you in." error={emailError}>
              <Input type="email" value={email} onChange={setEmail} onBlur={() => setTouched(true)} autoComplete="email" placeholder="name@example.com" />
            </Field>
            <Field label="Company" optional>
              <Input placeholder="Acme Inc." autoComplete="organization" />
            </Field>
            <Field label="Password" labelEnd={<Link href="#/forms/inputs">Forgot it?</Link>}>
              <PasswordInput defaultValue="correct horse" />
            </Field>
            <Field label="Workspace address" hint="Lower-case letters, digits and hyphens.">
              <Input prefix="acme.app/" defaultValue="design-team" spellCheck={false} />
            </Field>
            <Field label="Account ID" hint="Read-only: it never changes.">
              <Input readOnly defaultValue="acct_4f81c0d2" iconEnd="lock" />
            </Field>
            <Field label="Plan" disabled hint="Managed by your administrator.">
              <Input defaultValue="Business" />
            </Field>
          </div>
        </Example>
      </Section>

      <Section title="Sizes and looks" note="Every control is made of the same glass: a sheen from top to bottom, an edge of light, a soft shadow. While you type the edge lights up in the accent.">
        <Example
          layout="column"
          code={`<Input size="sm" placeholder="Small" />
<Input placeholder="Medium" />
<Input size="lg" placeholder="Large" />`}
        >
          <div className="doc-form">
            <Input size="sm" aria-label="Small" placeholder="Small, 28 px" />
            <Input aria-label="Medium" placeholder="Medium, 36 px" />
            <Input size="lg" aria-label="Large" placeholder="Large, 44 px" />
            <Input iconStart="mail" aria-label="Email" placeholder="With an icon" clearable defaultValue="ada@acme.example" />
            <Input aria-label="Amount" prefix="$" suffix="USD" defaultValue="1,250.00" inputMode="decimal" />
            <Input aria-label="Invalid" invalid defaultValue="Not right" />
          </div>
        </Example>
        <Example flush>
          <Backdrop tint={2} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', padding: 28, flex: 1 }}>
            <Input iconStart="mail" aria-label="Email for updates" placeholder="name@example.com" style={{ flex: '1 1 220px', width: 'auto' }} />
            <Button variant="glass">Follow updates</Button>
            <IconButton variant="glass" icon="sun" label="Switch theme" />
          </Backdrop>
        </Example>
      </Section>

      <Section title="Search" note="Enter searches, Escape empties. The key hint shows only while the field is empty.">
        <Example
          layout="column"
          code={`<SearchInput value={query} onChange={setQuery} onSearch={run} shortcut="/" />`}
        >
          <div className="doc-form">
            <SearchInput value={query} onChange={setQuery} onSearch={setSearched} shortcut="/" placeholder="Search orders" />
            <SearchInput size="sm" placeholder="Filter" defaultValue="paid" />
            <SearchInput loading defaultValue="quarterly report" placeholder="Search files" />
            <Text tone="muted" size="small" aria-live="polite">
              {searched ? `Searched for “${searched}”.` : 'Type and press Enter.'}
            </Text>
          </div>
        </Example>
      </Section>

      <Section title="Number" note="Typing is free; leaving the field clamps the number to its range. Arrow keys step, with Shift ten steps at a time.">
        <Example
          layout="column"
          code={`<NumberInput value={seats} onChange={setSeats} min={1} max={50} />
<NumberInput defaultValue={0.5} step={0.1} min={0} max={1} suffix="×" />`}
        >
          <div className="doc-form">
            <Field label="Seats" hint={`From 1 to 50. Now: ${seats ?? 'empty'}.`}>
              <NumberInput value={seats} onChange={setSeats} min={1} max={50} />
            </Field>
            <FormRow minWidth={150}>
              <Field label="Speed">
                <NumberInput defaultValue={0.5} step={0.1} min={0} max={1} suffix="×" />
              </Field>
              <Field label="Budget">
                <NumberInput defaultValue={1200} step={50} min={0} prefix="$" controls={false} />
              </Field>
            </FormRow>
          </div>
        </Example>
      </Section>

      <Section title="Textarea" note="It can grow with its text, and count against a limit.">
        <Example
          layout="column"
          code={`<Textarea autoGrow maxLength={160} showCount />`}
        >
          <div className="doc-form">
            <Field label="Bio" hint="Shown on your profile.">
              <Textarea autoGrow maxLength={160} showCount defaultValue="Designs the things people touch. Collects fonts, bikes and bad puns." />
            </Field>
            <Field label="Reason" error="Tell us why, in a sentence or two.">
              <Textarea rows={2} placeholder="Why are you cancelling?" />
            </Field>
          </div>
        </Example>
      </Section>

      <Section title="Form layout" note="Sections put the title beside the fields on a wide screen and above them on a narrow one. Rows wrap when a field would get too narrow.">
        <Example layout="block" well>
          <Surface variant="card" style={{ padding: 24 }}>
            <form onSubmit={(event) => event.preventDefault()}>
              <FormSection title="Profile" description="This is how you appear to the rest of your team.">
                <FormRow>
                  <Field label="First name" required>
                    <Input defaultValue="Ada" autoComplete="given-name" />
                  </Field>
                  <Field label="Last name" required>
                    <Input defaultValue="Lindqvist-Montgomery" autoComplete="family-name" />
                  </Field>
                </FormRow>
                <Field label="Title" optional>
                  <Input placeholder="Product designer" />
                </Field>
              </FormSection>
              <FormSection title="Billing" description="Receipts go to this address on the first of each month.">
                <Field label="Billing email" required>
                  <Input type="email" defaultValue="billing@acme.example" iconStart="mail" />
                </Field>
                <FormRow minWidth={140}>
                  <Field label="City">
                    <Input defaultValue="Göteborg" />
                  </Field>
                  <Field label="Postal code">
                    <Input defaultValue="411 03" />
                  </Field>
                  <Field label="Seats">
                    <NumberInput defaultValue={12} min={1} />
                  </Field>
                </FormRow>
              </FormSection>
              <FormActions>
                <Button variant="ghost">Cancel</Button>
                <Button variant="primary" type="submit">
                  Save changes
                </Button>
              </FormActions>
            </form>
          </Surface>
        </Example>
      </Section>
    </DocPage>
  );
}
