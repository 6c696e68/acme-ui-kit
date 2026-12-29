# Forms

## Field

`Field` connects a label, a hint and an error with the control inside it. You do not set `id` or `aria-describedby` yourself.

```tsx
import { Field, Input } from './acme/kit/src';

export const WorkEmail = ({ error }: { error?: string }) => (
  <Field label="Work email" hint="We send the invoice here." error={error} required>
    <Input type="email" autoComplete="email" />
  </Field>
);
```

- `error` with a text marks the control invalid. A `ChoiceCard` takes it from its group or its `Field` and shows the red glass edge.
- `group` is for a label over several controls, such as radios.
- `FormRow` puts fields side by side and wraps them when they get narrow. `FormSection` gives a group a title. `FormActions` holds the buttons at the end.

## useForm

```tsx
import { Alert, Button, Field, Form, FormActions, Input, MoneyInput, useForm } from './acme/kit/src';

type Product = { name: string; price: number | null };

export function ProductForm({ save }: { save: (product: Product) => Promise<{ taken: boolean }> }) {
  const form = useForm<Product>({
    initial: { name: '', price: null },
    validate: ({ name, price }) => ({
      name: name.trim() ? '' : 'Enter a name.',
      price: price === null ? 'Enter a price.' : '',
    }),
    onSubmit: async (values) => {
      const { taken } = await save(values);
      if (taken) return { errors: { name: 'This name is taken.' } };
    },
  });
  return (
    <Form form={form} aria-label="Product">
      {form.message ? <Alert tone="danger" title={form.message} /> : null}
      <Field label="Name" error={form.errors.name}>
        <Input {...form.bind('name')} />
      </Field>
      <Field label="Price" error={form.errors.price}>
        <MoneyInput {...form.bind('price')} />
      </Field>
      <FormActions>
        <Button type="submit" variant="primary" loading={form.submitting} disabled={!form.dirty}>
          Save
        </Button>
      </FormActions>
    </Form>
  );
}
```

How it behaves:

- Nothing is marked while someone is still typing. The first check is on submit; from then on a marked field is checked again with every change.
- When a submit is refused, `Form` moves the focus to the first problem.
- `onSubmit` may return `{ errors, message }`: `errors` belong to single fields, `message` to the whole form. Returning nothing means it worked.
- A field that changed while the submit was on its way is not marked for its old value. If that leaves nothing to show, the form says that the last change was not sent yet.
- `check(['name'])` checks some fields without sending, for a form in steps.
- `dirty`, `saved` and `reset()` help with "unsaved changes". `saved` ends with the next change or the next submit.
- `reset(values)` moves the form on to other values, such as another record or an emptied form. If a submit is still on its way, its answer is left out, an error too; `reset()` without values keeps listening to it.

## Which control

| For | Use |
| --- | --- |
| One line of text | `Input`, `PasswordInput`, `SearchInput` |
| A number, an amount | `NumberInput`, `MoneyInput` (integer, smallest unit) |
| A card number, an account | `MaskedInput` |
| A one-time code | `OtpInput` |
| Up to about five options, all in view | `RadioGroup`, `Segmented`, `ChoiceCard` |
| More options | `Select`; `NativeSelect` on phones and for long plain lists; `Combobox` to search |
| Several short values | `TagInput`, `CheckboxGroup` |
| On or off, at once | `Switch` |
| On or off, sent with the form | `Checkbox` |
| A date, a range, a time | `DatePicker`, `DateRangePicker`, `TimeInput` |
| A file | `FileUpload` |
| A set of fields, repeated | `Repeater` |

Checks for common fields are in [rules](api/lib.md#rules): email, new password, card number, expiry date.

Whole forms ready to use: `SignInForm`, `RegisterForm`, `ProfileForm`, `CheckoutForm`, `ProductForm`, `WorkspaceForm`. See [templates](api/templates.md).
