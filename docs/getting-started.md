# Getting started

## Look around first

```sh
cd kit
npm install
npm run dev
```

The documentation site opens at http://127.0.0.1:5173. The port is fixed, so stop whatever else uses it.

## Bring the kit into an app

The kit is not published on npm. It is TypeScript and CSS source that your bundler compiles with the rest of the app. It is built and tested with Vite 8, React 19 and TypeScript 7.

1. Copy `tokens.css` and `kit/src/` into the app. Keep their places relative to each other, because `kit/src/styles/tokens.kit.css` imports `../../../tokens.css`:

   ```text
   src/
     acme/
       tokens.css
       kit/src/…
     main.tsx
   ```

2. Leave out what an app does not need: `kit/src/docs`, `kit/src/demo`, `kit/src/main.tsx` and the `*.test.*` files. Nothing that `index.ts` exports depends on them.
3. Make sure `react` and `react-dom` 19 are installed.
4. Import from `./acme/kit/src`. The entry loads the tokens and the base styles; each component brings its own style sheet.

The base styles include rules for the whole page (`kit/src/styles/base.css`). Read that file first when you add the kit to an app that already has a look of its own.

## A first form

```tsx
import { Button, Checkbox, Field, Form, Input, PasswordInput, ThemeProvider, ToastProvider, useForm } from './acme/kit/src';

type Values = { email: string; password: string; remember: boolean };

function SignIn({ send }: { send: (values: Values) => Promise<void> }) {
  const form = useForm<Values>({
    initial: { email: '', password: '', remember: true },
    validate: ({ email, password }) => ({
      email: email.includes('@') ? '' : 'Enter your email.',
      password: password ? '' : 'Enter your password.',
    }),
    onSubmit: send,
  });
  return (
    <Form form={form} aria-label="Sign in">
      <Field label="Email" error={form.errors.email}>
        <Input {...form.bind('email')} type="email" autoComplete="username" />
      </Field>
      <Field label="Password" error={form.errors.password}>
        <PasswordInput {...form.bind('password')} />
      </Field>
      <Checkbox label="Keep me signed in" checked={form.values.remember} onChange={(on) => form.set('remember', on)} />
      <Button type="submit" variant="primary" loading={form.submitting}>
        Sign in
      </Button>
    </Form>
  );
}

export function App({ send }: { send: (values: Values) => Promise<void> }) {
  return (
    <ThemeProvider defaultTheme="light" defaultAccent="blue">
      <ToastProvider>
        <SignIn send={send} />
      </ToastProvider>
    </ThemeProvider>
  );
}
```

`ThemeProvider` takes `defaultTheme`, `defaultAccent`, `defaultScale` and `defaultScreen`. It writes `data-theme`, `data-accent`, `data-scale` and `data-screen` on `<html>` (the last two only when not medium and auto). A choice made with its setters is remembered in `localStorage` under `ui-theme`, `ui-accent`, `ui-scale` and `ui-screen`. See [Theming](theming.md#theme-accent-size-and-screen). `ToastProvider` is needed only where `useToast` is used.

### No flash on load

The provider applies a remembered choice only when the bundle has run, so the page could paint with other colours or sizes first. Copy the `<script>` in the `<head>` of `kit/index.html` into the page of your app. It reads the four keys and sets the attributes before anything is drawn. With nothing remembered, it picks the dark theme when the system asks for it.

## Conventions of the props

- A control with a value takes `value` and `onChange(value)`. The handler gets the value, not the event. Without `value` it keeps its own state and starts at `defaultValue`.
- Checkboxes and switches use `checked`, `defaultChecked` and `onChange(on)`.
- Options are `{ value, label }` objects, with an optional `description` and more; see [Select](api/components.md#select).
- Money is an integer in the smallest unit (cents). Only the display divides.
- Icons are names, not components: `<Button icon="plus">`. The list is `iconNames` in `kit/src/components/icons.ts`.
- An `IconButton` always needs a `label`: it is what assistive technology reads.

## An app frame

```tsx
import { AppShell, Button, PageHeader, Sidebar, SidebarGroup, SidebarItem, Topbar } from './acme/kit/src';

export function Shell() {
  return (
    <AppShell
      sidebar={
        <Sidebar label="Main">
          <SidebarGroup label="Shop">
            <SidebarItem icon="home" href="/" current>
              Overview
            </SidebarItem>
            <SidebarItem icon="users" href="/people">
              People
            </SidebarItem>
          </SidebarGroup>
        </Sidebar>
      }
      topbar={<Topbar title="Overview" />}
    >
      <PageHeader title="Overview" note="How the shop did this week." actions={<Button variant="primary">New order</Button>} />
    </AppShell>
  );
}
```

Under 900px the sidebar leaves the layout and slides in over the page with the shape and glass of a left `Drawer`. While it is open it keeps the focus and the page behind does not scroll. It closes on a choice, on Escape, on a tap beside it and when the address changes.

## A table

```tsx
import { Badge, DataTable, formatCurrency, type Column } from './acme/kit/src';

type Order = { id: string; customer: string; total: number; paid: boolean };

const columns: Column<Order>[] = [
  { key: 'id', header: 'Order' },
  { key: 'customer', header: 'Customer', sortBy: (order) => order.customer },
  { key: 'total', header: 'Total', align: 'end', sortBy: (order) => order.total, render: (order) => formatCurrency(order.total) },
  { key: 'paid', header: 'Payment', render: (order) => <Badge tone={order.paid ? 'positive' : 'warning'}>{order.paid ? 'Paid' : 'Waiting'}</Badge> },
];

export function OrderTable({ orders }: { orders: Order[] }) {
  return <DataTable label="Orders" columns={columns} rows={orders} rowKey={(order) => order.id} pageSize={20} defaultSort={{ key: 'total', direction: 'desc' }} />;
}
```

The table sorts and pages the rows it is given. Filter them before they go in.

## Browsers

The kit uses `light-dark()` and relative colours: Chrome and Edge 123, Firefox 128, Safari 18 or later. In Safari 17.5 filled buttons lose their edge and shadow but keep their colour. A TV browser needs Chromium 123 or later.
