<!-- Written by tools/make-docs.mjs from the source. Do not edit by hand. -->

# Page templates

Everything here is imported from the kit's entry, `kit/src/index.ts`. Types are quoted from the source.

[AppDownload](#appdownload) · [AppFrame](#appframe) · [Auth](#auth) · [AuthForms](#authforms) · [Blog](#blog) · [CalendarPage](#calendarpage) · [ChangeHistory](#changehistory) · [CollectionEditor](#collectioneditor) · [CompanyStory](#companystory) · [CustomerProfile](#customerprofile) · [Dashboard](#dashboard) · [DeveloperLanding](#developerlanding) · [Errors](#errors) · [ExampleForms](#exampleforms) · [Files](#files) · [GiftFinder](#giftfinder) · [Inbox](#inbox) · [InvoiceSheet](#invoicesheet) · [KanbanPage](#kanbanpage) · [Landing](#landing) · [LiveMonitor](#livemonitor) · [Notifications](#notifications) · [Onboarding](#onboarding) · [OrderDetail](#orderdetail) · [Orders](#orders) · [PageState](#pagestate) · [PickRun](#pickrun) · [PriceBook](#pricebook) · [PricingPage](#pricingpage) · [ProductCatalog](#productcatalog) · [ProductLaunch](#productlaunch) · [ProductSpotlight](#productspotlight) · [Reports](#reports) · [ReturnIntake](#returnintake) · [Settings](#settings) · [SettingsBilling](#settingsbilling) · [SettingsKeys](#settingskeys) · [SettingsNotices](#settingsnotices) · [SettingsSecurity](#settingssecurity) · [shop](#shop) · [ShopBasket](#shopbasket) · [ShopFront](#shopfront) · [ShopHelp](#shophelp) · [SiteFrame](#siteframe) · [StockCount](#stockcount) · [TastingEvent](#tastingevent) · [TradeInquiry](#tradeinquiry) · [Users](#users) · [VoucherStudio](#voucherstudio)

## AppDownload

Source: [`kit/src/templates/AppDownload.tsx`](../../kit/src/templates/AppDownload.tsx)

| Component | What it is |
| --- | --- |
| `AppDownload` | - |

```ts
export type AppDownloadProps = PageStateProps & {
  /** The conversation in the phone. */
  messages: ChatMessage[];
  /** The shape of the voice note, 0 to 1. */
  levels: number[];
  /** What the voice note says; it is read out by a voice of this device. */
  transcript: string;
  chapters: { id: string; title: string; note: string; icon: IconName }[];
  /** Colours of the phone; the first one that is available is chosen at the start. */
  swatches: Swatch[];
  /** Where "Get started" goes. */
  appHref: string;
};
```

## AppFrame

Source: [`kit/src/templates/AppFrame.tsx`](../../kit/src/templates/AppFrame.tsx)

| Component | What it is |
| --- | --- |
| `AppFrame` | The frame the app templates share: the navigation, the top bar and the page. |

```ts
export type NavEntry = { id: string; label: string; icon: IconName; href: string; count?: number };

export type NavGroup = { label?: string; items: NavEntry[] };

export type AppFrameProps = {
  nav: NavGroup[];
  /** The id of the entry on screen. */
  current: string;
  title: string;
  /** Who is signed in. */
  person: string;
  /** Controls of the top bar, before the picture. */
  actions?: ReactNode;
  flush?: boolean;
  children: ReactNode;
};
```

## Auth

Source: [`kit/src/templates/Auth.tsx`](../../kit/src/templates/Auth.tsx)

| Component | What it is |
| --- | --- |
| `AuthLayout` | A form on one side, a picture of the brand on the other. On a narrow screen only the form is left. |
| `Login` | - |
| `Register` | - |
| `Forgot` | The answer is the same whether there is an account or not, so nobody can find out who has one. |
| `NewPassword` | - |
| `Otp` | - |

```ts
export function Login({ onSubmit, onPasskey, links }: { onSubmit: FormConfig<SignInValues>['onSubmit']; /** Leave it out to hide the button. */ onPasskey?: () => void; links: AuthLinks })

export function Register({ onSubmit, links }: { onSubmit: FormConfig<RegisterValues>['onSubmit']; links: AuthLinks })

export function Forgot({ onSubmit, links, resendAfter }: { onSubmit: FormConfig<ForgotValues>['onSubmit']; links: AuthLinks; resendAfter?: number })

export function NewPassword({ onSubmit, links }: { onSubmit: FormConfig<NewPasswordValues>['onSubmit']; links: AuthLinks })

export function Otp({ onSubmit, onResend, sentTo, links, resendAfter }: { onSubmit: FormConfig<CodeValues>['onSubmit']; onResend: () => unknown; /** Where the code went: "m…@example.com". */ sentTo: string; links: AuthLinks; resendAfter?: number })
```

```ts
/** Where the links between these pages go. */
export type AuthLinks = { login: string; register: string; forgot: string; terms?: string };

export type AuthLayoutProps = {
  title: ReactNode;
  note?: ReactNode;
  children: ReactNode;
  /** The way to the neighbouring page. */
  foot?: ReactNode;
  /** 2, 5 and night are dark enough for small white text. */
  tint?: BackdropTint;
  /** What the picture side says; it is left out on narrow screens. */
  claim: string;
  points?: string[];
};
```

## AuthForms

Source: [`kit/src/templates/AuthForms.tsx`](../../kit/src/templates/AuthForms.tsx)

| Component | What it is |
| --- | --- |
| `SignInForm` | - |
| `NewPasswordFields` | A new password and the same again, with how strong it is. For any form that has both values. |
| `RegisterForm` | - |
| `ForgotForm` | - |
| `NewPasswordForm` | - |
| `CodeForm` | Asks for a one-time code. The sixth digit sends it; a refused code can be typed over. |
| `ResendButton` | "Send it again", held back for a while after each message. |

```ts
export function SignInForm({ onSubmit, forgotHref = '#' }: { onSubmit: FormConfig<SignInValues>['onSubmit']; forgotHref?: string })

export function NewPasswordFields<Values extends

export function RegisterForm({ onSubmit, termsHref = '#' }: { onSubmit: FormConfig<RegisterValues>['onSubmit']; termsHref?: string })

export function ForgotForm({ onSubmit }: { onSubmit: FormConfig<ForgotValues>['onSubmit'] })

export function NewPasswordForm({ onSubmit }: { onSubmit: FormConfig<NewPasswordValues>['onSubmit'] })

export function CodeForm({ onSubmit, submitLabel = 'Verify' }: { onSubmit: FormConfig<CodeValues>['onSubmit']; submitLabel?: string })

export function ResendButton({ onResend, wait = 30 }: { onResend: () => unknown; wait?: number })
```

```ts
export type SignInValues = { email: string; password: string; remember: boolean };

export type RegisterValues = { name: string; email: string; password: string; repeat: string; terms: boolean };

export type ForgotValues = { email: string };

export type NewPasswordValues = { password: string; repeat: string };

export type CodeValues = { code: string };
```

## Blog

Source: [`kit/src/templates/Blog.tsx`](../../kit/src/templates/Blog.tsx)

| Component | What it is |
| --- | --- |
| `BlogIndex` | The articles, newest first, by topic. |
| `BlogPost` | One article. `children` is plain text with headings, lists and quotes. |

```ts
export function BlogPost({ post, more, links, children }: { post: Post; /** What to read next. */ more: Post[]; links: SiteLinks; children: ReactNode })
```

## CalendarPage

Source: [`kit/src/templates/CalendarPage.tsx`](../../kit/src/templates/CalendarPage.tsx)

| Component | What it is |
| --- | --- |
| `CalendarPage` | A month, the day somebody chose, and which calendars are shown. |

```ts
export type EventColor = NonNullable<CalendarEvent['color']>;

export type CalendarSource = { id: string; name: string; color: EventColor };

export type PlannedEvent = CalendarEvent & { source: string };

export type EventValues = { title: string; date: Date | null; time: string; source: string };

type CalendarPageDataProps = {
  events: PlannedEvent[];
  sources: CalendarSource[];
  today: Date;
  onAdd: (event: EventValues) => Promise<unknown>;
};

export type CalendarPageProps = PageStateProps & CalendarPageDataProps;
```

## ChangeHistory

Source: [`kit/src/templates/ChangeHistory.tsx`](../../kit/src/templates/ChangeHistory.tsx)

| Component | What it is |
| --- | --- |
| `ChangeHistory` | Who changed what on a product, and the value before and after. Reads only. |

```ts
type ChangeHistoryEvent = {
  id: string;
  at: Date;
  actor: string;
  product: { id: string; name: string };
  field: string;
  before: string;
  after: string;
};

export type ChangeHistoryProps = PageStateProps & {
  events: ChangeHistoryEvent[];
  onInspect: (id: string) => void;
};
```

## CollectionEditor

Source: [`kit/src/templates/CollectionEditor.tsx`](../../kit/src/templates/CollectionEditor.tsx)

| Component | What it is |
| --- | --- |
| `CollectionEditor` | The order in which the products of each shelf are shown. |

```ts
type Shelf = { id: string; name: string; ids: string[] };

export type CollectionEditorProps = PageStateProps & {
  products: Product[];
  shelves: Shelf[];
  onSave: (next: { id: string; ids: string[] }) => Promise<void>;
};
```

## CompanyStory

Source: [`kit/src/templates/CompanyStory.tsx`](../../kit/src/templates/CompanyStory.tsx)

| Component | What it is |
| --- | --- |
| `CompanyStory` | - |

```ts
export type CompanyStoryProps = PageStateProps & {
  years: { id: string; year: string; title: string; note: string }[];
  team: { id: string; name: string; group: string; note: string }[];
  figures: { value: string; label: string }[];
  roles: { id: string; title: string; group: string; note: string }[];
  onSubscribe: NewsletterProps['onSubmit'];
};
```

## CustomerProfile

Source: [`kit/src/templates/CustomerProfile.tsx`](../../kit/src/templates/CustomerProfile.tsx)

| Component | What it is |
| --- | --- |
| `CustomerProfile` | One buyer: who they are, what they ordered and what the team noted about them. |

```ts
type Customer = { id: string; name: string; email: string; groups: string[] };

export type CustomerProfileProps = PageStateProps & {
  customer: Customer | null;
  orders: Order[];
  notes: { id: string; author: string; time: string; text: string }[];
  onNote: (customerId: string, text: string) => Promise<void>;
  onGroups: (customerId: string, groups: string[]) => Promise<void>;
};
```

## Dashboard

Source: [`kit/src/templates/Dashboard.tsx`](../../kit/src/templates/Dashboard.tsx)

| Component | What it is |
| --- | --- |
| `Dashboard` | How the shop does: the figures of a period beside the one before, and what waits for somebody. |

```ts
type DashboardDataProps = {
  orders: Order[];
  /** The last day of every period. */
  today: Date;
  /** Who it greets. */
  name: string;
  ordersHref: string;
  /** Where the orders with one status are. */
  statusHref: (status: OrderStatus) => string;
  orderHref: (id: string) => string;
};

export type DashboardProps = PageStateProps & DashboardDataProps;
```

## DeveloperLanding

Source: [`kit/src/templates/DeveloperLanding.tsx`](../../kit/src/templates/DeveloperLanding.tsx)

| Component | What it is |
| --- | --- |
| `DeveloperLanding` | - |

```ts
export type DeveloperLandingProps = PageStateProps & {
  samples: { id: string; label: string; read: string; write: string }[];
  steps: { title: string; text: string }[];
  topics: { id: string; question: string; answer: string }[];
};
```

## Errors

Source: [`kit/src/templates/Errors.tsx`](../../kit/src/templates/Errors.tsx)

| Component | What it is |
| --- | --- |
| `ErrorPage` | A whole page that says what went wrong and what to do now. |
| `NotFound` | - |
| `Forbidden` | - |
| `ServerError` | - |
| `Maintenance` | - |

```ts
export function NotFound({ homeHref }: { homeHref: string })

export function Forbidden({ homeHref, onAsk }: { homeHref: string; onAsk?: () => void })

export function ServerError({ onRetry, reference }: { onRetry: () => void; /** What support needs to find the case. */ reference?: string })

export function Maintenance({ until, onRetry }: { /** "14:30". */ until?: string; onRetry: () => void })
```

```ts
export type ErrorPageProps = { icon: IconName; /** "404", or a word. */ code: string; title: string; children: ReactNode; /** The way out: one or two buttons. */ action?: ReactNode };
```

## ExampleForms

Source: [`kit/src/templates/ExampleForms.tsx`](../../kit/src/templates/ExampleForms.tsx)

| Component | What it is |
| --- | --- |
| `ProfileForm` | - |
| `CheckoutForm` | - |
| `ProductForm` | - |
| `WorkspaceForm` | - |

```ts
export const SHIPPING
```

Prices in cents.

```ts
export function ProfileForm({ initial, onSubmit }: { initial: ProfileValues; onSubmit: FormConfig<ProfileValues>['onSubmit'] })

export function CheckoutForm({ subtotal, onSubmit }: { /** In cents. */ subtotal: number; onSubmit: FormConfig<CheckoutValues>['onSubmit'] })

export function ProductForm({ onSubmit, onCancel }: { onSubmit: FormConfig<ProductValues>['onSubmit']; onCancel?: () => void })

export function WorkspaceForm({ onSubmit }: { onSubmit: FormConfig<WorkspaceValues>['onSubmit'] })
```

```ts
export type ProfileValues = { name: string; handle: string; email: string; country: string | null; bio: string; news: boolean };

export type CheckoutValues = { email: string; name: string; country: string | null; street: string; city: string; postcode: string; shipping: string; card: string; expiry: string; code: string; keep: boolean };

type Variant = { name: string; stock: number | null };

export type ProductValues = { name: string; description: string; photos: UploadItem[]; price: number | null; before: number | null; category: string; tags: string[]; variants: Variant[]; from: Date | null; visibility: string };

export type WorkspaceValues = { name: string; email: string; company: string; address: string; size: string; plan: string };
```

## Files

Source: [`kit/src/templates/Files.tsx`](../../kit/src/templates/Files.tsx)

| Component | What it is |
| --- | --- |
| `Files` | Folders and files: go in and out, add, look at one, delete. |

```ts
export function withContents(files: FileEntry[], id: string): FileEntry[]
```

What is in a folder, however deep, with the folder itself.

```ts
export const sizeOf = (files: FileEntry[], id: string): number
```

```ts
export function pathTo(files: FileEntry[], id: string | null): FileEntry[]
```

From the top down to a folder.

```ts
export type FileKind = 'folder' | 'text' | 'image' | 'table';

export type FileEntry = { id: string; name: string; /** The folder it is in; null at the top. */ parent: string | null; kind: FileKind; /** In bytes; a folder is as large as what is in it. */ size: number; changed: Date; by: string };

type FilesDataProps = {
  files: FileEntry[];
  /** How much there is room for, in bytes. */
  room: number;
  /** Who adds files. */
  person: string;
  onUpload: (files: File[], folder: string | null) => Promise<unknown>;
  onCreateFolder: (name: string, parent: string | null) => Promise<unknown>;
  onDelete: (id: string) => Promise<unknown>;
};

export type FilesProps = PageStateProps & FilesDataProps;
```

## GiftFinder

Source: [`kit/src/templates/GiftFinder.tsx`](../../kit/src/templates/GiftFinder.tsx)

| Component | What it is |
| --- | --- |
| `GiftFinder` | Two questions, and the one gift that answers them best. |

```ts
export type GiftFinderProps = PageStateProps & {
  choices: { product: Product; kind: string }[];
  kinds: { value: string; label: string; icon: IconName }[];
  /** The budgets on offer, in cents. */
  limits: number[];
  itemHref: (id: string) => string;
  /** Told once for each search what it found. */
  onMatch: (id: string | null) => void;
};
```

## Inbox

Source: [`kit/src/templates/Inbox.tsx`](../../kit/src/templates/Inbox.tsx)

| Component | What it is |
| --- | --- |
| `Inbox` | Conversations on one side, the open one on the other; on a narrow screen one after the other. |

```ts
export type Conversation = { id: string; name: string; presence?: Presence; /** When it last moved, already written out. */ time: string; unread: number; messages: ChatMessage[] };

type InboxDataProps = {
  conversations: Conversation[];
  /** The one that is open at first; none on a phone. */
  defaultOpen?: string | null;
  /** Sends a message. When it fails, the message stays with "Not sent". */
  onSend: (conversation: string, text: string) => Promise<unknown>;
};

export type InboxProps = PageStateProps & InboxDataProps;
```

## InvoiceSheet

Source: [`kit/src/templates/InvoiceSheet.tsx`](../../kit/src/templates/InvoiceSheet.tsx)

| Component | What it is |
| --- | --- |
| `InvoiceSheet` | An invoice on paper: write the lines, check the total and send it. |

```ts
type Invoice = {
  id: string;
  buyer: string;
  due: Date;
  sent: boolean;
  lines: { name: string; count: number; price: number }[];
};

export type InvoiceSheetProps = PageStateProps & {
  invoice: Invoice | null;
  /** Takes the finished invoice with its total in cents; rejects to keep the draft. */
  onSend: (next: Omit<Invoice, 'sent'> & { total: number }) => Promise<void>;
};
```

## KanbanPage

Source: [`kit/src/templates/KanbanPage.tsx`](../../kit/src/templates/KanbanPage.tsx)

| Component | What it is |
| --- | --- |
| `KanbanPage` | The work of a team on one board. |

```ts
export type WorkCard = KanbanCard & { person: string; label?: { text: string; tone: TagTone }; note?: string };

export type WorkColumn = KanbanColumn<WorkCard>;

type KanbanPageDataProps = {
  title: string;
  columns: WorkColumn[];
  people: string[];
  /** The board after each change, to keep it somewhere. */
  onChange: (columns: WorkColumn[]) => void;
};

export type KanbanPageProps = PageStateProps & KanbanPageDataProps;
```

## Landing

Source: [`kit/src/templates/Landing.tsx`](../../kit/src/templates/Landing.tsx)

| Component | What it is |
| --- | --- |
| `Landing` | - |

```ts
export type LandingProps = {
  links: SiteLinks;
  features: Feature[];
  customers: Array<{ name: string; icon: IconName }>;
  figures: Array<{ value: string; label: string }>;
  steps: Array<{ title: string; text: string }>;
  quotes: Testimonial[];
  questions: Array<{ question: string; answer: string }>;
  onSubscribe: NewsletterProps['onSubmit'];
};
```

## LiveMonitor

Source: [`kit/src/templates/LiveMonitor.tsx`](../../kit/src/templates/LiveMonitor.tsx)

| Component | What it is |
| --- | --- |
| `LiveMonitor` | A rolling feed of response times, with the fault of one service easy to single out. |

```ts
type Service = { id: string; name: string; points: { tick: number; ms: number }[] };

export type LiveMonitorProps = PageStateProps & {
  /** Each service with its readings, oldest first. */
  services: Service[];
  paused: boolean;
  /** Less motion is asked for: nothing updates by itself. */
  reduced: boolean;
  onPause: (paused: boolean) => void;
  /** One more reading, asked for by hand. */
  onStep: () => void;
};
```

## Notifications

Source: [`kit/src/templates/Notifications.tsx`](../../kit/src/templates/Notifications.tsx)

| Component | What it is |
| --- | --- |
| `Notifications` | What happened while somebody was away, today first. |

```ts
export type Notice = { id: string; title: string; text: string; icon: IconName; at: Date; read: boolean; href: string };

type NotificationsDataProps = {
  notices: Notice[];
  now?: Date;
  /** These were read: one that was opened, or all. */
  onRead: (ids: string[]) => void;
};

export type NotificationsProps = PageStateProps & NotificationsDataProps;
```

## Onboarding

Source: [`kit/src/templates/Onboarding.tsx`](../../kit/src/templates/Onboarding.tsx)

| Component | What it is |
| --- | --- |
| `Onboarding` | The first things to do in a new workspace. |

```ts
export type StartTask = { id: string; title: string; text: string; icon: IconName; done: boolean; action: string; href?: string };

export type OnboardingProps = {
  name: string;
  tasks: StartTask[];
  /** Somebody ticked a task off without going there. */
  onDone: (id: string) => void;
  /** Where it goes on when all is done, or when the rest is left for later. */
  homeHref: string;
};
```

## OrderDetail

Source: [`kit/src/templates/OrderDetail.tsx`](../../kit/src/templates/OrderDetail.tsx)

| Component | What it is |
| --- | --- |
| `OrderDetail` | One order: what is in it, where it goes, how far it is. |

```ts
type OrderDetailDataProps = {
  order: Order;
  ordersHref: string;
  onStatus: (status: OrderStatus) => void | Promise<unknown>;
};

type OrderDetailEmptyProps = {
  order?: undefined;
  ordersHref?: string;
  onStatus?: (status: OrderStatus) => void | Promise<unknown>;
};

export type OrderDetailProps = PageStateProps & (OrderDetailDataProps | OrderDetailEmptyProps);
```

## Orders

Source: [`kit/src/templates/Orders.tsx`](../../kit/src/templates/Orders.tsx)

| Component | What it is |
| --- | --- |
| `Orders` | Every order, by status and by text, one or many at a time. |

```ts
export type StatusFilter = OrderStatus | 'All';

export type OrdersProps = PageStateProps & {
  orders: Order[];
  /** What the page starts with. */
  defaultStatus?: StatusFilter;
  orderHref: (id: string) => string;
  /** Orders were moved on: change them where they are kept. */
  onStatus: (ids: string[], status: OrderStatus) => void;
};
```

## PageState

Source: [`kit/src/templates/PageState.tsx`](../../kit/src/templates/PageState.tsx)

| Component | What it is |
| --- | --- |
| `PageState` | What a page shows in place of its data while it loads, or when loading it failed. |

```ts
export type PageStateProps = {
  /** Whether the page is still waiting for its data. */
  loading?: boolean;
  /** Why the data could not be loaded; shows instead of the page. */
  error?: string | null;
  /** Tries to load the data again; shows a button when given. */
  onRetry?: () => void;
};
```

## PickRun

Source: [`kit/src/templates/PickRun.tsx`](../../kit/src/templates/PickRun.tsx)

| Component | What it is |
| --- | --- |
| `PickRun` | - |

```ts
export type PickRunProps = PageStateProps & {
  orders: Order[];
  aisle: Record<string, string>;
  onFinish: (orderIds: string[]) => Promise<void>;
};
```

## PriceBook

Source: [`kit/src/templates/PriceBook.tsx`](../../kit/src/templates/PriceBook.tsx)

| Component | What it is |
| --- | --- |
| `PriceBook` | Trade prices beside retail: try a change, watch the margins, then save it. |

```ts
export type PriceBookProps = PageStateProps & {
  products: Product[];
  /** The saved trade price of each product id, in cents. */
  trade: Record<string, number>;
  /** What each product id costs, in cents. */
  cost: Record<string, number>;
  /** Takes only the valid prices that differ from the saved ones; rejects to keep the draft. */
  onSave: (changed: Record<string, number>) => Promise<void>;
};
```

## PricingPage

Source: [`kit/src/templates/PricingPage.tsx`](../../kit/src/templates/PricingPage.tsx)

| Component | What it is |
| --- | --- |
| `PricingPage` | - |

```ts
export type PricingPageProps = {
  links: SiteLinks;
  plans: Array<Omit<PricePlan, 'action'>>;
  /** What each plan has; the values are in the order of the plans. */
  comparison: Array<{ id: string; what: string; values: Array<string | boolean> }>;
  questions: Array<{ question: string; answer: string }>;
};
```

## ProductCatalog

Source: [`kit/src/templates/ProductCatalog.tsx`](../../kit/src/templates/ProductCatalog.tsx)

| Component | What it is |
| --- | --- |
| `ProductCatalog` | - |

```ts
type ProductCatalogItem = Product & { stock: number; tags: string[] };

export type ProductCatalogProps = PageStateProps & {
  products: ProductCatalogItem[];
  onSave: (next: ProductCatalogItem) => Promise<void>;
};
```

## ProductLaunch

Source: [`kit/src/templates/ProductLaunch.tsx`](../../kit/src/templates/ProductLaunch.tsx)

| Component | What it is |
| --- | --- |
| `ProductLaunch` | - |

```ts
export type ProductLaunchProps = PageStateProps & {
  /** Monthly prices per person, in cents. The estimate reads the plan named "Team". */
  plans: { name: string; monthly: number }[];
  /** The stops of the tour; the text of each is shown in its preview. */
  features: Feature[];
  /** Names of the example team; their number is where the team size starts. */
  people: string[];
  links: SiteLinks;
  /** The answer to the cookie question, once. */
  onConsent: (accepted: boolean) => void;
};
```

## ProductSpotlight

Source: [`kit/src/templates/ProductSpotlight.tsx`](../../kit/src/templates/ProductSpotlight.tsx)

| Component | What it is |
| --- | --- |
| `ProductSpotlight` | - |

```ts
export type ProductSpotlightProps = PageStateProps & {
  product: Product | null;
  /** How many more units the basket can take. */
  available: number;
  /** How many units of this product the basket already holds. */
  inBasket: number;
  facts: { term: string; value: string }[];
  care: string[];
  /** Puts units into the basket; reject to say it did not happen. */
  onAdd: (units: number) => Promise<void>;
  basketHref: string;
  shopHref: string;
};
```

## Reports

Source: [`kit/src/templates/Reports.tsx`](../../kit/src/templates/Reports.tsx)

| Component | What it is |
| --- | --- |
| `Reports` | Sales in a period of one's choice, by category and by product. |

```ts
type ReportsDataProps = {
  orders: Order[];
  today: Date;
  /** Gets the table as a CSV file. */
  onExport: (name: string, csv: string) => void;
};

export type ReportsProps = PageStateProps & ReportsDataProps;
```

## ReturnIntake

Source: [`kit/src/templates/ReturnIntake.tsx`](../../kit/src/templates/ReturnIntake.tsx)

| Component | What it is |
| --- | --- |
| `ReturnIntake` | Takes back the goods of a delivered order: choose lines, say how they arrived, record them. |

```ts
type ReturnIntakeCondition = 'sealed' | 'damaged';

export type ReturnIntakeProps = PageStateProps & {
  order: Order | null;
  onReceive: (next: { orderId: string; items: { id: string; condition: ReturnIntakeCondition }[] }) => Promise<void>;
};
```

## Settings

Source: [`kit/src/templates/Settings.tsx`](../../kit/src/templates/Settings.tsx)

| Component | What it is |
| --- | --- |
| `Settings` | The settings of an account. What was typed in one tab is still there after a look at another. |

```ts
export type SettingsTab = 'profile' | 'security' | 'notifications' | 'keys' | 'billing';

export type SettingsProps = {
  profile: ProfileValues;
  onProfile: FormConfig<ProfileValues>['onSubmit'];
  onDelete: () => Promise<unknown>;
  security: SecurityProps;
  notices: NoticeValues;
  onNotices: FormConfig<NoticeValues>['onSubmit'];
  keys: KeysProps;
  billing: BillingProps;
  defaultTab?: SettingsTab;
};
```

## SettingsBilling

Source: [`kit/src/templates/SettingsBilling.tsx`](../../kit/src/templates/SettingsBilling.tsx)

| Component | What it is |
| --- | --- |
| `SettingsBilling` | - |

```ts
export type Plan = { name: string; /** In cents, for a month. */ price: number; renews: Date; seats: number; seatsUsed: number; storage: number; storageUsed: number };

/** What may be kept of a card. */
export type SavedCard = { last4: string; /** "0828". */ expiry: string };

export type Invoice = { id: string; date: Date; /** In cents. */ amount: number; status: 'Paid' | 'Due' };

export type CardValues = { card: string; expiry: string; code: string };

export type BillingProps = {
  plan: Plan;
  card: SavedCard;
  invoices: Invoice[];
  onCard: FormConfig<CardValues>['onSubmit'];
  onCancelPlan: () => Promise<unknown>;
  onDownload: (invoice: Invoice) => void;
};
```

## SettingsKeys

Source: [`kit/src/templates/SettingsKeys.tsx`](../../kit/src/templates/SettingsKeys.tsx)

| Component | What it is |
| --- | --- |
| `SettingsKeys` | - |

```ts
export type ApiKey = { id: string; name: string; /** The last characters, to tell keys apart. The key itself is never kept. */ hint: string; access: 'read' | 'write'; created: Date; used: Date | null };

export type KeyValues = { name: string; access: ApiKey['access'] };

export type KeysProps = {
  keys: ApiKey[];
  now?: Date;
  /** Makes a key. The secret is shown once and then forgotten. */
  onCreate: (values: KeyValues) => Promise<{ key: ApiKey; secret: string }>;
  onRevoke: (id: string) => Promise<unknown>;
};
```

## SettingsNotices

Source: [`kit/src/templates/SettingsNotices.tsx`](../../kit/src/templates/SettingsNotices.tsx)

| Component | What it is |
| --- | --- |
| `SettingsNotices` | - |

```ts
export const NOTICES
```

What the notices are about, in reading order.

```ts
export const CHANNELS = [ { id: 'email', label: 'Email' }, { id: 'push', label: 'Push' }, ] as const
```

```ts
export function SettingsNotices({ initial, onSubmit }: { initial: NoticeValues; onSubmit: FormConfig<NoticeValues>['onSubmit'] })
```

```ts
export type NoticeValues = {
  /** The chosen pairs: "mentions.email". */
  on: string[];
  quiet: boolean;
  from: string;
  to: string;
};
```

## SettingsSecurity

Source: [`kit/src/templates/SettingsSecurity.tsx`](../../kit/src/templates/SettingsSecurity.tsx)

| Component | What it is |
| --- | --- |
| `PasswordForm` | - |
| `SettingsSecurity` | The password, the second step, and where the account is open. |

```ts
export function PasswordForm({ onSubmit }: { onSubmit: FormConfig<PasswordValues>['onSubmit'] })
```

```ts
export type Session = { id: string; device: string; place: string; seen: Date; kind: 'computer' | 'phone'; current?: boolean };

export type PasswordValues = { old: string; password: string; repeat: string };

export type SecurityProps = {
  twoStep: boolean;
  /** The key an authenticator app is set up with. */
  setupKey: string;
  sessions: Session[];
  now?: Date;
  onPassword: FormConfig<PasswordValues>['onSubmit'];
  /** Turns two-step sign-in on, when the code is right. */
  onTwoStepOn: FormConfig<CodeValues>['onSubmit'];
  onTwoStepOff: () => Promise<unknown>;
  onEndSessions: (ids: string[]) => Promise<unknown>;
};
```

## shop

Source: [`kit/src/templates/shop.ts`](../../kit/src/templates/shop.ts)

```ts
export const STATUSES = ['New', 'Packing', 'Sent', 'Delivered', 'Refunded'] as const
```

```ts
export const STATUS_TONES: Record<OrderStatus, BadgeTone> = { New: 'accent', Packing: 'warning', Sent: 'neutral', Delivered: 'positive', Refunded: 'danger' }
```

```ts
export const goodsOf = (order: Order): number
```

```ts
export const orderTotal = (order: Order): number
```

```ts
export const kept = (orders: Order[]): Order[]
```

Orders that brought money: all but those paid back.

```ts
export const revenueOf = (orders: Order[]): number
```

```ts
export const goodsSum = (orders: Order[]): number
```

```ts
export const shippingSum = (orders: Order[]): number
```

```ts
export const refundedSum = (orders: Order[]): number
```

```ts
export const placedIn = (orders: Order[], first: Date, last: Date): Order[]
```

The orders from the first to the last day, both included.

```ts
export const changeFrom = (before: number, now: number): number | undefined
```

How much more than before, as a ratio; nothing to say when there was nothing before.

```ts
export function spansOf(first: Date, last: Date): Span[]
```

The days of a period, or its weeks when it is longer than a month.

```ts
export function salesByProduct(orders: Order[]): ProductSales[]
```

What each product sold, without shipping, the best first.

```ts
export const categorySum = (orders: Order[], category: string): number
```

What one category sold, without shipping.

```ts
export type OrderStatus = (typeof STATUSES)[number];

export type Product = { id: string; name: string; category: string; price: number };

export type OrderLine = { product: Product; count: number };

export type Order = { id: string; customer: string; email: string; address: string[]; placed: Date; status: OrderStatus; lines: OrderLine[]; shipping: number };

export type Span = { label: string; first: Date; last: Date };

export type ProductSales = { product: Product; count: number; revenue: number };
```

## ShopBasket

Source: [`kit/src/templates/ShopBasket.tsx`](../../kit/src/templates/ShopBasket.tsx)

| Component | What it is |
| --- | --- |
| `ShopBasket` | - |

```ts
export type ShopBasketProps = PageStateProps & {
  lines: OrderLine[];
  /** How many units of each product there are, by its id. */
  stock: Record<string, number>;
  fee: number;
  /** The amount of goods from which shipping is free. */
  freeAt: number;
  shopHref: string;
  checkoutHref?: string;
  /** Replaces the saved basket; reject to say it did not happen. */
  onSave: (lines: OrderLine[]) => Promise<void>;
};
```

## ShopFront

Source: [`kit/src/templates/ShopFront.tsx`](../../kit/src/templates/ShopFront.tsx)

| Component | What it is |
| --- | --- |
| `ShopFront` | The tea shop: what is in season, and everything on sale by category and price. |

```ts
export type ShopFrontProps = PageStateProps & {
  products: Product[];
  /** What the shop is showing off now, and where to read about it. */
  season: { title: string; note: string; href: string };
  itemHref: (id: string) => string;
};
```

## ShopHelp

Source: [`kit/src/templates/ShopHelp.tsx`](../../kit/src/templates/ShopHelp.tsx)

| Component | What it is |
| --- | --- |
| `ShopHelp` | - |

```ts
type ShopHelpAnswer = { id: string; topic: string; question: string; answer: string };

export type ShopHelpProps = PageStateProps & {
  answers: ShopHelpAnswer[];
  onOpen: (id: string | null) => void;
  onRate: (id: string, stars: number) => void;
};
```

## SiteFrame

Source: [`kit/src/templates/SiteFrame.tsx`](../../kit/src/templates/SiteFrame.tsx)

| Component | What it is |
| --- | --- |
| `SiteHead` | - |
| `SiteFrame` | The page of a website: its head, the content and its foot. |

```ts
export function SiteHead({ links, current, tone = 'page' }: { links: SiteLinks; current: SitePage; tone?: 'page' | 'backdrop' })

export function SiteFrame({ links, head, children }: { links: SiteLinks; /** Leave it out when a Hero carries the head. */ head?: ReactNode; children: ReactNode })
```

```ts
/** Where the pages of the website are. */
export type SiteLinks = { home: string; pricing: string; blog: string; login: string; register: string; article: (slug: string) => string };

export type SitePage = 'home' | 'pricing' | 'blog';
```

## StockCount

Source: [`kit/src/templates/StockCount.tsx`](../../kit/src/templates/StockCount.tsx)

| Component | What it is |
| --- | --- |
| `StockCount` | - |

```ts
type Bin = { id: string; items: { product: Product; expected: number; actual: number | null }[]; finished: boolean };

export type StockCountProps = PageStateProps & {
  bins: Bin[];
  onCount: (next: { bin: string; counts: Record<string, number> }) => Promise<void>;
};
```

## TastingEvent

Source: [`kit/src/templates/TastingEvent.tsx`](../../kit/src/templates/TastingEvent.tsx)

| Component | What it is |
| --- | --- |
| `TastingEvent` | A tasting: what is poured, how the session goes, and a seat to reserve. |

```ts
export type TastingEventProps = PageStateProps & {
  slots: { id: string; at: Date; /** Seats that are still free. */ left: number }[];
  teas: Product[];
  agenda: { id: string; time: string; title: string; note: string }[];
  place: string;
  /** Reserves one seat at a session; rejects when it could not. */
  onReserve: (id: string) => Promise<void>;
};
```

## TradeInquiry

Source: [`kit/src/templates/TradeInquiry.tsx`](../../kit/src/templates/TradeInquiry.tsx)

| Component | What it is |
| --- | --- |
| `TradeInquiry` | Wholesale: an estimate of an order of packs, and a request for trade terms. |

```ts
type Request = { email: string; volume: string; note: string };

export type TradeInquiryProps = PageStateProps & {
  points: string[];
  /** The price of one pack, in cents. */
  packs: { name: string; price: number }[];
  steps: { title: string; text: string }[];
  /** Bands of packs, written "10-24" or "100+". */
  volumes: string[];
  onSubmit: FormConfig<Request>['onSubmit'];
};
```

## Users

Source: [`kit/src/templates/Users.tsx`](../../kit/src/templates/Users.tsx)

| Component | What it is |
| --- | --- |
| `Users` | Who is in the workspace, what they may do, and how others get in. |

```ts
export type Role = 'owner' | 'admin' | 'member' | 'guest';

export type Member = { id: string; name: string; email: string; role: Role; state: 'active' | 'invited' | 'paused'; seen: Date | null };

export type InviteValues = { email: string; role: Role };

type UsersDataProps = {
  members: Member[];
  now?: Date;
  /** Sends the invitation and returns who is new, or what is wrong. */
  onInvite: (values: InviteValues) => Promise<{ member: Member } | { problem: SubmitProblem<InviteValues> }>;
  onChange: (id: string, change: Partial<Pick<Member, 'role' | 'state'>>) => Promise<unknown>;
  onRemove: (id: string) => Promise<unknown>;
};

export type UsersProps = PageStateProps & UsersDataProps;
```

## VoucherStudio

Source: [`kit/src/templates/VoucherStudio.tsx`](../../kit/src/templates/VoucherStudio.tsx)

| Component | What it is |
| --- | --- |
| `VoucherStudio` | Sets up one fixed discount and tries it on a basket. |

```ts
type Rule = { code: string; minimum: number; off: number };

export type VoucherStudioProps = PageStateProps & {
  /** The voucher being edited; `null` when there is none yet. */
  rule: Rule | null;
  /** The basket the voucher is tried on, in cents. */
  subtotal: number;
  /** What shipping costs below `freeAt`, in cents. */
  fee: number;
  /** From this subtotal on, shipping is free; in cents. */
  freeAt: number;
  onSave: (rule: Rule) => Promise<void>;
};
```
