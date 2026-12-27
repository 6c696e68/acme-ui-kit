import { useEffect, useRef, useState } from 'react';
import { Button } from '../components/Button';
import { Checkbox, ChoiceCard, Radio, RadioGroup, Switch } from '../components/Choice';
import { Combobox, TagInput } from '../components/Combobox';
import { DatePicker } from '../components/DatePicker';
import { Field, FormActions, FormRow, FormSection } from '../components/Field';
import { FileUpload, type UploadItem } from '../components/FileUpload';
import { Form, Repeater } from '../components/Form';
import { Input, NumberInput, Textarea } from '../components/Input';
import { DescriptionList } from '../components/List';
import { MaskedInput, MoneyInput } from '../components/MaskedInput';
import { Text } from '../components/Primitives';
import { Select } from '../components/Select';
import { Steps } from '../components/Steps';
import { formatCurrency } from '../lib/format';
import { cardCodeProblem, cardProblem, emailProblem, expiryProblem, needed } from '../lib/rules';
import { useForm, type FormConfig, type FormErrors } from '../lib/useForm';

const COUNTRIES = [
  { value: 'AU', label: 'Australia' },
  { value: 'CA', label: 'Canada' },
  { value: 'DE', label: 'Germany' },
  { value: 'JP', label: 'Japan' },
  { value: 'SG', label: 'Singapore' },
  { value: 'GB', label: 'United Kingdom' },
  { value: 'US', label: 'United States' },
  { value: 'VN', label: 'Việt Nam' },
];

/* ===== Profile: saved in place ===== */

export type ProfileValues = { name: string; handle: string; email: string; country: string | null; bio: string; news: boolean };

export function ProfileForm({ initial, onSubmit }: { initial: ProfileValues; onSubmit: FormConfig<ProfileValues>['onSubmit'] }) {
  const form = useForm<ProfileValues>({
    initial,
    validate: ({ name, handle, email }) => ({
      name: needed(name, 'your name'),
      handle: needed(handle, 'a user name') || (/^[a-z0-9-]{3,}$/.test(handle) ? '' : 'Use three or more lower-case letters, digits or hyphens.'),
      email: emailProblem(email),
    }),
    onSubmit,
  });
  return (
    <Form form={form} aria-label="Profile">
      <FormSection title="Profile" description="What other people in the workspace see.">
        <FormRow>
          <Field label="Full name" error={form.errors.name}>
            <Input {...form.bind('name')} autoComplete="name" />
          </Field>
          <Field label="User name" error={form.errors.handle}>
            <Input {...form.bind('handle')} prefix="@" autoComplete="username" spellCheck={false} />
          </Field>
        </FormRow>
        <Field label="About you" optional>
          <Textarea {...form.bind('bio')} autoGrow showCount maxLength={160} />
        </Field>
      </FormSection>
      <FormSection title="Contact" description="Only administrators see your address.">
        <FormRow>
          <Field label="Email" error={form.errors.email}>
            <Input {...form.bind('email')} type="email" autoComplete="email" />
          </Field>
          <Field label="Country">
            <Combobox {...form.bind('country')} options={COUNTRIES} placeholder="Choose a country" />
          </Field>
        </FormRow>
        <Switch label="Product news" description="About once a month." labelPosition="start" checked={form.values.news} onChange={(on) => form.set('news', on)} />
      </FormSection>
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

/* ===== Checkout ===== */

export type CheckoutValues = { email: string; name: string; country: string | null; street: string; city: string; postcode: string; shipping: string; card: string; expiry: string; code: string; keep: boolean };

/** Prices in cents. */
export const SHIPPING = [
  { value: 'standard', title: 'Standard', description: '3 to 5 working days', price: 0 },
  { value: 'express', title: 'Express', description: 'Next working day', price: 1200 },
];

export function CheckoutForm({ subtotal, onSubmit }: { /** In cents. */ subtotal: number; onSubmit: FormConfig<CheckoutValues>['onSubmit'] }) {
  const form = useForm<CheckoutValues>({
    initial: { email: '', name: '', country: 'US', street: '', city: '', postcode: '', shipping: 'standard', card: '', expiry: '', code: '', keep: false },
    validate: (values) => ({
      email: emailProblem(values.email),
      name: needed(values.name, 'the name of the person who receives it'),
      country: values.country ? '' : 'Choose a country.',
      street: needed(values.street, 'a street and number'),
      city: needed(values.city, 'a city'),
      postcode: needed(values.postcode, 'a postcode'),
      card: cardProblem(values.card),
      expiry: expiryProblem(values.expiry),
      code: cardCodeProblem(values.code),
    }),
    onSubmit,
  });
  const total = subtotal + (SHIPPING.find((option) => option.value === form.values.shipping)?.price ?? 0);
  return (
    <Form form={form} aria-label="Checkout">
      <Text size="heading">Delivery</Text>
      <Field label="Email" hint="For the receipt and the tracking link." error={form.errors.email}>
        <Input {...form.bind('email')} type="email" autoComplete="email" />
      </Field>
      <FormRow>
        <Field label="Full name" error={form.errors.name}>
          <Input {...form.bind('name')} autoComplete="shipping name" />
        </Field>
        <Field label="Country" error={form.errors.country}>
          <Combobox {...form.bind('country')} options={COUNTRIES} placeholder="Choose a country" />
        </Field>
      </FormRow>
      <Field label="Street and number" error={form.errors.street}>
        <Input {...form.bind('street')} autoComplete="shipping street-address" />
      </Field>
      <FormRow>
        <Field label="City" error={form.errors.city}>
          <Input {...form.bind('city')} autoComplete="shipping address-level2" />
        </Field>
        <Field label="Postcode" error={form.errors.postcode}>
          <Input {...form.bind('postcode')} autoComplete="shipping postal-code" />
        </Field>
      </FormRow>
      <Field group label="Shipping">
        <RadioGroup value={form.values.shipping} onChange={(value) => form.set('shipping', value)}>
          {SHIPPING.map((option) => (
            <ChoiceCard key={option.value} value={option.value} title={option.title} description={option.description} end={option.price ? formatCurrency(option.price) : 'Free'} />
          ))}
        </RadioGroup>
      </Field>
      <Text size="heading">Payment</Text>
      <Field label="Card number" error={form.errors.card}>
        <MaskedInput {...form.bind('card')} mask="#### #### #### #### ###" iconStart="card" autoComplete="cc-number" placeholder="1234 1234 1234 1234" />
      </Field>
      <FormRow minWidth={130}>
        <Field label="Expires" error={form.errors.expiry}>
          <MaskedInput {...form.bind('expiry')} mask="## / ##" autoComplete="cc-exp" placeholder="MM / YY" />
        </Field>
        <Field label="Security code" error={form.errors.code}>
          <MaskedInput {...form.bind('code')} mask="####" autoComplete="cc-csc" placeholder="123" />
        </Field>
      </FormRow>
      <Checkbox label="Remember this card for next time" checked={form.values.keep} onChange={(on) => form.set('keep', on)} />
      <Button type="submit" variant="primary" size="lg" block icon="lock" loading={form.submitting}>
        Pay {formatCurrency(total)}
      </Button>
    </Form>
  );
}

/* ===== Product: a long form in sections ===== */

type Variant = { name: string; stock: number | null };
export type ProductValues = { name: string; description: string; photos: UploadItem[]; price: number | null; before: number | null; category: string; tags: string[]; variants: Variant[]; from: Date | null; visibility: string };

const CATEGORIES = [
  { value: 'home', label: 'Home' },
  { value: 'kitchen', label: 'Kitchen' },
  { value: 'stationery', label: 'Stationery' },
  { value: 'gifts', label: 'Gifts' },
];

export function ProductForm({ onSubmit, onCancel }: { onSubmit: FormConfig<ProductValues>['onSubmit']; onCancel?: () => void }) {
  const form = useForm<ProductValues>({
    initial: { name: '', description: '', photos: [], price: null, before: null, category: '', tags: [], variants: [{ name: '', stock: 0 }], from: null, visibility: 'draft' },
    validate: ({ name, price, before, category, variants, photos }) => ({
      name: needed(name, 'a name'),
      price: price === null ? 'Enter a price.' : price > 0 ? '' : 'The price has to be more than zero.',
      before: before !== null && price !== null && before <= price ? 'This has to be more than the price.' : '',
      category: category ? '' : 'Choose a category.',
      variants: variants.length > 1 && variants.some((variant) => !variant.name.trim()) ? 'Give each variant a name.' : '',
      photos: photos.some((photo) => photo.error) ? 'Remove the files that could not be added.' : '',
    }),
    onSubmit,
  });
  return (
    <Form form={form} aria-label="New product">
      <FormSection title="Product" description="What people see in the shop.">
        <Field label="Name" error={form.errors.name}>
          <Input {...form.bind('name')} placeholder="Beeswax candle" />
        </Field>
        <Field label="Description" optional>
          <Textarea {...form.bind('description')} rows={4} autoGrow />
        </Field>
        <Field group label="Photos" optional error={form.errors.photos}>
          <FileUpload {...form.bind('photos')} accept="image/*" maxSize={5_000_000} maxFiles={6} multiple note="PNG or JPG, up to 5 MB each" />
        </Field>
      </FormSection>
      <FormSection title="Price" description="Tax is added at checkout.">
        <FormRow>
          <Field label="Price" error={form.errors.price}>
            <MoneyInput {...form.bind('price')} />
          </Field>
          <Field label="Price before" optional hint="Shown crossed out." error={form.errors.before}>
            <MoneyInput {...form.bind('before')} />
          </Field>
        </FormRow>
      </FormSection>
      <FormSection title="Organisation">
        <FormRow>
          <Field label="Category" error={form.errors.category}>
            <Select {...form.bind('category')} options={CATEGORIES} placeholder="Choose one" />
          </Field>
          <Field label="On sale from" optional>
            <DatePicker {...form.bind('from')} />
          </Field>
        </FormRow>
        <Field label="Tags" optional hint="Enter or a comma adds a tag.">
          <TagInput {...form.bind('tags')} max={8} />
        </Field>
      </FormSection>
      <FormSection title="Variants" description="Sizes, scents, colours. One is enough.">
        <Field group label="Variants" error={form.errors.variants}>
          <Repeater label="Variant" {...form.bind('variants')} create={(): Variant => ({ name: '', stock: 0 })} min={1} max={10}>
            {(variant, update) => (
              <FormRow minWidth={120}>
                <Input aria-label="Name of the variant" placeholder="Small" value={variant.name} onChange={(name) => update({ ...variant, name })} />
                <NumberInput aria-label="In stock" min={0} value={variant.stock} onChange={(stock) => update({ ...variant, stock })} suffix="in stock" />
              </FormRow>
            )}
          </Repeater>
        </Field>
      </FormSection>
      <FormSection title="Visibility">
        <Field group label="Who can see it">
          <RadioGroup value={form.values.visibility} onChange={(value) => form.set('visibility', value)}>
            <Radio value="draft" label="Draft" description="Only your team." />
            <Radio value="public" label="In the shop" description="Everyone, from the date above." />
          </RadioGroup>
        </Field>
      </FormSection>
      <FormActions sticky>
        <Button variant="ghost" onClick={() => (onCancel ? onCancel() : form.reset())} disabled={form.submitting}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" loading={form.submitting}>
          Create product
        </Button>
      </FormActions>
    </Form>
  );
}

/* ===== Workspace: one step at a time ===== */

export type WorkspaceValues = { name: string; email: string; company: string; address: string; size: string; plan: string };

const STEPS: Array<{ label: string; fields: Array<keyof WorkspaceValues> }> = [
  { label: 'You', fields: ['name', 'email'] },
  { label: 'Workspace', fields: ['company', 'address', 'size'] },
  { label: 'Plan', fields: ['plan'] },
  { label: 'Check', fields: [] },
];
const SIZES = ['1 to 10', '11 to 50', '51 to 200', 'More than 200'].map((label) => ({ value: label, label }));
const PLANS = [
  { value: 'Free', description: 'Up to 3 people', end: '$0' },
  { value: 'Team', description: 'Unlimited people and history', end: '$12 a month' },
  { value: 'Business', description: 'Single sign-on and audit log', end: '$24 a month' },
];

export function WorkspaceForm({ onSubmit }: { onSubmit: FormConfig<WorkspaceValues>['onSubmit'] }) {
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLElement>(null);
  const moved = useRef(false);
  const last = STEPS.length - 1;
  const go = (to: number) => {
    moved.current = true;
    setStep(to);
  };
  const form = useForm<WorkspaceValues>({
    initial: { name: '', email: '', company: '', address: '', size: '', plan: 'Team' },
    validate: ({ name, email, company, address, size }) => ({
      name: needed(name, 'your name'),
      email: emailProblem(email),
      company: needed(company, 'a name for the workspace'),
      address: /^[a-z0-9-]{3,}$/.test(address) ? '' : 'Use three or more lower-case letters, digits or hyphens.',
      size: size ? '' : 'Choose a size.',
    }),
    onSubmit: async (values) => {
      const problem = await onSubmit(values);
      // A field the server refused can be on an earlier step: go there, so the mark is on screen.
      const errors: FormErrors<WorkspaceValues> = problem?.errors ?? {};
      const at = STEPS.findIndex((entry) => entry.fields.some((name) => errors[name]));
      if (at >= 0) setStep(at);
      return problem;
    },
  });
  // The new step is announced by its title.
  useEffect(() => {
    if (moved.current) heading.current?.focus();
    moved.current = false;
  }, [step]);

  const { values, errors } = form;
  return (
    <Form form={form} aria-label="New workspace" onAdvance={step < last ? () => form.check(STEPS[step]?.fields ?? []) && go(step + 1) : undefined}>
      <Steps items={STEPS} current={step} onSelect={form.submitting ? undefined : go} label="Progress" />
      <Text size="heading" ref={heading} tabIndex={-1}>
        {['About you', 'Your workspace', 'Choose a plan', 'Is this right?'][step]}
      </Text>
      {step === 0 ? (
        <>
          <Field label="Full name" error={errors.name}>
            <Input {...form.bind('name')} autoComplete="name" />
          </Field>
          <Field label="Work email" error={errors.email}>
            <Input {...form.bind('email')} type="email" autoComplete="email" />
          </Field>
        </>
      ) : null}
      {step === 1 ? (
        <>
          <Field label="Workspace name" error={errors.company}>
            <Input {...form.bind('company')} autoComplete="organization" />
          </Field>
          <Field label="Address" hint="You can change it later." error={errors.address}>
            <Input {...form.bind('address')} prefix="acme.app/" spellCheck={false} autoCapitalize="none" />
          </Field>
          <Field label="How many people" error={errors.size}>
            <Select {...form.bind('size')} options={SIZES} placeholder="Choose a size" />
          </Field>
        </>
      ) : null}
      {step === 2 ? (
        <Field group label="Plan">
          <RadioGroup value={values.plan} onChange={(plan) => form.set('plan', plan)}>
            {PLANS.map((plan) => (
              <ChoiceCard key={plan.value} value={plan.value} title={plan.value} description={plan.description} end={plan.end} />
            ))}
          </RadioGroup>
        </Field>
      ) : null}
      {step === last ? (
        <DescriptionList
          items={[
            { term: 'Name', value: values.name },
            { term: 'Email', value: values.email },
            { term: 'Workspace', value: values.company },
            { term: 'Address', value: `acme.app/${values.address}` },
            { term: 'People', value: values.size },
            { term: 'Plan', value: values.plan },
          ]}
        />
      ) : null}
      <FormActions align="between">
        <Button variant="ghost" disabled={step === 0 || form.submitting} onClick={() => go(step - 1)}>
          Back
        </Button>
        <Button type="submit" variant="primary" loading={form.submitting}>
          {step < last ? 'Continue' : 'Create workspace'}
        </Button>
      </FormActions>
    </Form>
  );
}
