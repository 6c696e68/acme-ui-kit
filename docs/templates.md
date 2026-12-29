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
| Product website | `ProductLaunch`, `AppDownload`, `DeveloperLanding`, `CompanyStory`, inside `SiteFrame` |
| Shop website | `ShopFront`, `ProductSpotlight`, `ShopBasket`, `TastingEvent`, `TradeInquiry`, `ShopHelp`, `GiftFinder`, between a header and a footer of your own |
| Account | `Login`, `Register`, `Forgot`, `NewPassword`, `Otp`, `Settings` |
| Admin | `Dashboard`, `Orders`, `OrderDetail`, `Reports`, `Users` |
| Shop floor | `CollectionEditor`, `StockCount`, `PickRun`, `ReturnIntake`, `PriceBook`, `VoucherStudio`, `ChangeHistory`, `ProductCatalog`, `CustomerProfile`, `InvoiceSheet`, `LiveMonitor` |
| App | `Onboarding`, `Inbox`, `CalendarPage`, `KanbanPage`, `Files`, `Notifications` |
| Errors | `NotFound`, `Forbidden`, `ServerError`, `Maintenance`, or your own text in `ErrorPage` |

Admin, shop floor and app pages go inside `AppFrame`, which brings the sidebar and the top bar.

Pages that show data take `loading`, `error` and `onRetry` and render `PageState` in their place while the data is away or failed; `Orders` shows that state in its table. A template mounts its content only after loading, so data that arrives later is still used. One primary button per view, and deleting asks first. On the shop screens, removing from a basket or a shelf can be undone instead, and sending an invoice or recording a return asks first.

Props of each: [API reference](api/templates.md). Working examples with sample data: `kit/src/docs/pages/Templates*.tsx` and `kit/src/docs/pages/*Demo.tsx`, and the data in `kit/src/demo/`.

## The shop floor and shop website demos

Each of the 22 screens in the rows "Product website", "Shop website" and "Shop floor" has one adapter, `kit/src/docs/pages/<Name>Demo.tsx`. It is the only part that reads the sample data; the template gets everything through props. The list in `kit/src/docs/exampleNav.ts` names the screens, and the documentation site adds a route for each one whose adapter file is there.

The adapters use three frames: shop floor screens sit in `AppFrame`, with the pages of the demo app and a "Shop floor" group in the sidebar; the seven shop pages share a header and a footer; the four product pages use `SiteFrame`. The two shop frames are in `kit/src/docs/pages/ExampleFrames.tsx` and are not exported.

Add a query to the address of one of these screens to see a state, such as `#/templates/count?state=error`:

| Query | Shows |
| --- | --- |
| `?state=loading` | The page while it waits |
| `?state=error` | What failed, and "Try again", which drops `state` and keeps the rest of the address |
| `?state=empty` | The page with nothing to show |
| `?state=denied` | "This page is not open to you", on shop floor screens only; the others ignore it |

Nothing is sent or stored. What you save stays in the page until you leave it. The basket is the exception: the product page and the basket page share it in memory, so it lasts until a reload.

## Making one your own

Copy the template file next to your own pages and change it there. The templates are built from exported components only, so a copy keeps working once its imports point to the kit. The shared style sheets in `kit/src/templates/` come with the entry of the kit; leave their imports out of the copy.
