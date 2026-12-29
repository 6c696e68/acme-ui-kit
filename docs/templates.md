# Page templates

A template is a whole page. It never calls a server: data comes in through props, and actions go out through callbacks. That makes each one easy to connect to any router and any API.

```tsx
import { Login, ToastProvider, type AuthLinks } from './acme/kit/src';

const links: AuthLinks = { login: '/login', register: '/register', forgot: '/forgot' };

export const LoginPage = ({ signIn }: { signIn: (email: string, password: string) => Promise<boolean> }) => (
  <ToastProvider>
    <Login
      links={links}
      onSubmit={async ({ email, password }) => {
        const ok = await signIn(email, password);
        if (!ok) return { message: 'The email or the password is not right.' };
      }}
    />
  </ToastProvider>
);
```

A callback that returns a promise makes the button show that it works. A refused form answers with `{ errors, message }`, as in [Forms](forms.md).

## What there is

| Area | Templates |
| --- | --- |
| Website | `Landing`, `PricingPage`, `BlogIndex`, `BlogPost`, inside `SiteFrame` |
| Account | `Login`, `Register`, `Forgot`, `NewPassword`, `Otp`, `Settings` |
| Admin | `Dashboard`, `Orders`, `OrderDetail`, `Reports`, `Users` |
| App | `Onboarding`, `Inbox`, `CalendarPage`, `KanbanPage`, `Files`, `Notifications` |
| Errors | `NotFound`, `Forbidden`, `ServerError`, `Maintenance`, or your own text in `ErrorPage` |

Admin and app pages go inside `AppFrame`, which brings the sidebar and the top bar.

Pages that show data take `loading`, `error` and `onRetry` and render `PageState` in their place while the data is away or failed; `Orders` shows that state in its table. A template mounts its content only after loading, so data that arrives later is still used. One primary button per view, and deleting asks first.

Props of each: [API reference](api/templates.md). Working examples with sample data: `kit/src/docs/pages/Templates*.tsx`, and the data in `kit/src/demo/`.

## Making one your own

Copy the template file next to your own pages and change it there. The templates are built from exported components only, so a copy keeps working once its imports point to the kit. The shared style sheets in `kit/src/templates/` come with the entry of the kit; leave their imports out of the copy.
