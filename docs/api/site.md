<!-- Written by tools/make-docs.mjs from the source. Do not edit by hand. -->

# Website blocks

Everything here is imported from the kit's entry, `kit/src/index.ts`. Types are quoted from the source.

[Backdrop](#backdrop) · [Band](#band) · [Bars](#bars) · [Bento](#bento) · [Blog](#blog) · [Closing](#closing) · [Comparison](#comparison) · [Contact](#contact) · [Countdown](#countdown) · [DeviceFrame](#deviceframe) · [Features](#features) · [Hero](#hero) · [Price](#price) · [Pricing](#pricing) · [ProductCard](#productcard) · [Proof](#proof) · [SiteFooter](#sitefooter) · [SiteHeader](#siteheader) · [Team](#team)

## Backdrop

Source: [`kit/src/components/site/Backdrop.tsx`](../../kit/src/components/site/Backdrop.tsx)

| Component | What it is |
| --- | --- |
| `Backdrop` | A coloured area with white text. Glass buttons and surfaces are made for it. |

```ts
export type BackdropTint = 1 | 2 | 3 | 4 | 5 | 6 | 'night';

export type BackdropProps = HTMLAttributes<HTMLElement> & {
  as?: ElementType;
  /** One of the six chapter backdrops of the landing page, or the dark page of the Relay story. */
  tint?: BackdropTint;
  /** Rounded corners, for a backdrop used as a card inside a page. */
  rounded?: boolean;
};
```

## Band

Source: [`kit/src/components/site/Band.tsx`](../../kit/src/components/site/Band.tsx)

| Component | What it is |
| --- | --- |
| `SectionHead` | The title of a band, with a word above it and a line below. |
| `Band` | One part of a website: full width, with its content in the middle column. |

```ts
export type SectionHeadProps = { eyebrow?: string; title: ReactNode; note?: ReactNode; align?: 'start' | 'center'; className?: string };

export type BandProps = Partial<SectionHeadProps> & {
  /** `box` sets the band apart from its neighbours. */
  tone?: 'page' | 'box';
  children?: ReactNode;
};
```

## Bars

Source: [`kit/src/components/site/Bars.tsx`](../../kit/src/components/site/Bars.tsx)

| Component | What it is |
| --- | --- |
| `AnnouncementBar` | One line of news over the head of the site. |
| `CookieBar` | Asks before anything is stored. Saying no is as easy as saying yes. |

```ts
export function AnnouncementBar({ children, href, onClose, className }: { children: ReactNode; href?: string; onClose?: () => void; className?: string })
```

```ts
export type CookieBarProps = { onAccept: () => void; onReject: () => void; children?: ReactNode; /** Where it is drawn: over the page, or in place. */ fixed?: boolean; className?: string };
```

## Bento

Source: [`kit/src/components/site/Bento.tsx`](../../kit/src/components/site/Bento.tsx)

| Component | What it is |
| --- | --- |
| `BentoTile` | One tile of a BentoGrid, sized by columns and rows. |
| `BentoGrid` | A mosaic of tiles in three columns, folding to two and then one as its own width narrows. |

```ts
export type BentoTileProps = {
  title: ReactNode;
  text?: ReactNode;
  icon?: IconName;
  /** A picture or another block that sits above the title. */
  media?: ReactNode;
  /** Columns taken on a wide block: 1, 2 or 3. A narrower block shrinks it to fit. */
  span?: 1 | 2 | 3;
  /** Takes two rows on a block wide enough for more than one column. */
  tall?: boolean;
  /** Puts the tile on a chapter backdrop instead of a surface. */
  tint?: BackdropTint;
  /** Makes the whole tile a link. */
  href?: string;
  /** Heading level of the title. */
  level?: 2 | 3 | 4;
  className?: string;
};

export type BentoGridProps = { children: ReactNode; className?: string };
```

## Blog

Source: [`kit/src/components/site/Blog.tsx`](../../kit/src/components/site/Blog.tsx)

| Component | What it is |
| --- | --- |
| `BlogCard` | One article in a list. The whole card can be pressed. |

```ts
export function BlogCard({ post, href, wide = false, level = 3, className }: { post: Post; href: string; /** The newest one, across the whole row. */ wide?: boolean; level?: 2 | 3; className?: string })
```

```ts
export type Post = { slug: string; title: string; excerpt: string; topic: string; date: Date; minutes: number; author: string; tint: BackdropTint; icon: IconName };
```

## Closing

Source: [`kit/src/components/site/Closing.tsx`](../../kit/src/components/site/Closing.tsx)

| Component | What it is |
| --- | --- |
| `Faq` | Questions people ask before they start. |
| `CtaBand` | The last word of a page: the promise again, and the button. |
| `Newsletter` | One field and one button. The thanks take the place of the form. |

```ts
export function Faq({ items, className }: { items: Array<{ question: string; answer: ReactNode }>; className?: string })

export function CtaBand({ title, note, actions, tint = 2, className }: { title: ReactNode; note?: ReactNode; actions: ReactNode; tint?: BackdropTint; className?: string })
```

```ts
export type NewsletterProps = { onSubmit: FormConfig<{ email: string }>['onSubmit']; label?: string; note?: ReactNode; className?: string };
```

## Comparison

Source: [`kit/src/components/site/Comparison.tsx`](../../kit/src/components/site/Comparison.tsx)

| Component | What it is |
| --- | --- |
| `ComparisonTable` | Plans side by side, with the first column held in view while the table scrolls sideways. |

```ts
export type ComparisonPlan = {
  name: string;
  note?: ReactNode;
  /** The button or link under the plan name. */
  action?: ReactNode;
  /** The column recommended: it takes the soft accent fill. */
  featured?: boolean;
};

export type ComparisonRow = {
  /** What the row compares, shown as the row header. */
  what: string;
  /** A line under `what` that says what it means. */
  hint?: ReactNode;
  /** One value per plan, in the order of the plans. A missing entry shows a dash. */
  values: Array<string | boolean | null | undefined>;
};

export type ComparisonGroup = {
  title?: string;
  rows: ComparisonRow[];
};

export type ComparisonTableProps = {
  /** The name of the table for screen readers. */
  label: string;
  plans: ComparisonPlan[];
  groups: ComparisonGroup[];
  className?: string;
};
```

## Contact

Source: [`kit/src/components/site/Contact.tsx`](../../kit/src/components/site/Contact.tsx)

| Component | What it is |
| --- | --- |
| `ContactBlock` | Ways to reach the team, beside a form when one is given. |

```ts
export type ContactWay = {
  icon: IconName;
  title: string;
  text?: ReactNode;
  /** Makes the way a link, such as mailto: or tel:. */
  href?: string;
};

export type ContactBlockProps = {
  title: ReactNode;
  note?: ReactNode;
  ways: ContactWay[];
  /** The form; when given it sits beside the ways on a wide block and below them on a narrow one. */
  children?: ReactNode;
  className?: string;
};
```

## Countdown

Source: [`kit/src/components/site/Countdown.tsx`](../../kit/src/components/site/Countdown.tsx)

| Component | What it is |
| --- | --- |
| `Countdown` | A countdown to an instant, worked out from the clock at each tick. |

```ts
export type CountdownUnit = 'days' | 'hours' | 'minutes' | 'seconds';

export type CountdownProps = {
  /** When the countdown ends. A Date, a date string or a timestamp in ms; an invalid date shows doneText. */
  until: Date | string | number;
  /** A label in words for the timer. */
  label: string;
  /** What to show at zero or for an invalid date. */
  doneText?: ReactNode;
  /** Called once when the countdown reaches zero. Not called for an invalid date. */
  onDone?: () => void;
  /** Which parts to show, in order. Defaults to days, hours, minutes and seconds. */
  units?: CountdownUnit[];
  className?: string;
};
```

## DeviceFrame

Source: [`kit/src/components/site/DeviceFrame.tsx`](../../kit/src/components/site/DeviceFrame.tsx)

| Component | What it is |
| --- | --- |
| `DeviceFrame` | A screen held in the frame of a phone, a tablet or a browser window; the frame itself is decoration. |

```ts
export type DeviceFrameProps = {
  /** The shape of the frame and the ratio of the screen inside it. */
  kind: 'phone' | 'tablet' | 'browser';
  /** What the browser bar shows; a phone or tablet has no bar. */
  address?: string;
  /** Names the framed screen for assistive technology. */
  label?: string;
  /** The screen shown inside the frame. */
  children: ReactNode;
  className?: string;
};
```

## Features

Source: [`kit/src/components/site/Features.tsx`](../../kit/src/components/site/Features.tsx)

| Component | What it is |
| --- | --- |
| `FeatureGrid` | Short reasons side by side, as many in a row as fit. |
| `FeatureSplit` | One feature told in full: the text on one side, the thing itself on the other. |
| `StepsBlock` | What happens first, second and third. |

```ts
export function FeatureGrid({ items, className }: { items: Feature[]; className?: string })

export function StepsBlock({ items, className }: { items: Array<{ title: string; text: ReactNode }>; className?: string })
```

```ts
export type Feature = { icon: IconName; title: string; text: ReactNode };

export type FeatureSplitProps = Pick<SectionHeadProps, 'eyebrow' | 'title' | 'note'> & {
  points?: string[];
  action?: ReactNode;
  media: ReactNode;
  /** The picture comes first on a wide screen. On a narrow one the text always does. */
  flip?: boolean;
  className?: string;
};
```

## Hero

Source: [`kit/src/components/site/Hero.tsx`](../../kit/src/components/site/Hero.tsx)

| Component | What it is |
| --- | --- |
| `Hero` | The first thing a visitor sees: one promise, one main button, the product. |

```ts
export type HeroProps = {
  eyebrow?: string;
  title: ReactNode;
  note?: ReactNode;
  /** Buttons: `light` for the main one, `glass` for the other. */
  actions?: ReactNode;
  /** A line under the buttons: "No card needed". */
  small?: ReactNode;
  /** The product itself, in a window or a card. */
  media?: ReactNode;
  /** `split` puts the media beside the text on a wide screen. */
  layout?: 'center' | 'split';
  tint?: BackdropTint;
  /** Lies over the top of the backdrop: a SiteHeader. */
  header?: ReactNode;
  level?: 1 | 2;
  className?: string;
};
```

## Price

Source: [`kit/src/components/site/Price.tsx`](../../kit/src/components/site/Price.tsx)

| Component | What it is |
| --- | --- |
| `Price` | A price in integer minor units, with an optional old price, unit and "From" mark. |

```ts
export type PriceProps = Omit<HTMLAttributes<HTMLSpanElement>, 'unknown'> & {
  /** The price in integer minor units (cents). */
  amount: number;
  /** The earlier price in integer minor units; shown struck through only when it is higher than `amount`. */
  was?: number;
  /** The unit after the amount: "per month", "each". */
  per?: ReactNode;
  /** Shows the word "From" before the amount. */
  from?: boolean;
  /** The currency code passed to formatCurrency. */
  currency?: string;
  /** The size of the amount. */
  size?: 'sm' | 'md' | 'lg';
  /** What to show when the amount is not a safe whole number or is negative. */
  unknown?: ReactNode;
  /** Shown instead of $0.00 when the amount is zero. Leave it out to show the formatted zero. */
  freeLabel?: ReactNode;
};
```

## Pricing

Source: [`kit/src/components/site/Pricing.tsx`](../../kit/src/components/site/Pricing.tsx)

| Component | What it is |
| --- | --- |
| `PricingTable` | The plans side by side, with a switch between paying by the month and by the year. |

```ts
export const bestSaving = (plans: Array<Pick<PricePlan, 'monthly' | 'yearly'>>): number
```

The most a year saves over twelve single months, in whole percent.

```ts
export function PricingTable({ plans, defaultBilling = 'yearly', className }: { plans: PricePlan[]; defaultBilling?: Billing; className?: string })
```

```ts
export type PricePlan = {
  name: string;
  note: string;
  /** In cents, for a month: paid monthly, and paid for a year. */
  monthly: number;
  yearly: number;
  /** "per person". */
  unit?: string;
  features: string[];
  /** The one most people take. */
  featured?: boolean;
  action: (billing: Billing) => ReactNode;
};

export type Billing = 'monthly' | 'yearly';
```

## ProductCard

Source: [`kit/src/components/site/ProductCard.tsx`](../../kit/src/components/site/ProductCard.tsx)

| Component | What it is |
| --- | --- |
| `ProductCard` | One product in a grid: art, name, rating, note and price row. |

```ts
export type ProductCardProps = {
  /** The product name; it is the link that covers the card. */
  name: string;
  /** Where the name links to. */
  href: string;
  /** The picture at the top of the card, in a 4:3 frame. */
  art: ReactNode;
  /** The price row, usually a Price block. */
  price: ReactNode;
  /** A short label above the name, such as the category. */
  badge?: ReactNode;
  /** The rating to show, with the number of reviews. */
  rating?: { value: number; count: number };
  /** A short line under the name. */
  note?: ReactNode;
  /** The control at the foot of the card: add to basket, choose options. */
  action?: ReactNode;
  /** Marks the product sold out and mutes the art. */
  soldOut?: boolean;
  /** The level of the name in the outline of the page. */
  level?: 2 | 3;
  className?: string;
};
```

## Proof

Source: [`kit/src/components/site/Proof.tsx`](../../kit/src/components/site/Proof.tsx)

| Component | What it is |
| --- | --- |
| `LogoCloud` | Who uses it already. |
| `StatsBand` | Three or four figures that say how big or how good it is. |
| `Testimonials` | What people say about it, in their own words. |

```ts
export function LogoCloud({ label, items, className }: { label: string; items: Array<{ name: string; icon: IconName }>; className?: string })

export function StatsBand({ items, className }: { items: Array<{ value: string; label: string }>; className?: string })

export function Testimonials({ items, className }: { items: Testimonial[]; className?: string })
```

```ts
export type Testimonial = { quote: string; name: string; role: string };
```

## SiteFooter

Source: [`kit/src/components/site/SiteFooter.tsx`](../../kit/src/components/site/SiteFooter.tsx)

| Component | What it is |
| --- | --- |
| `SiteFooter` | - |

```ts
export type SiteFooterProps = {
  brand: ReactNode;
  note?: ReactNode;
  groups: Array<{ title: string; links: SiteLink[] }>;
  /** The line at the very end. */
  legal: ReactNode;
  className?: string;
};
```

## SiteHeader

Source: [`kit/src/components/site/SiteHeader.tsx`](../../kit/src/components/site/SiteHeader.tsx)

| Component | What it is |
| --- | --- |
| `SiteHeader` | The head of a website. On a narrow screen the links are behind a menu button. |

```ts
export const SITE_WIDE_QUERY = '(min-width: 56.25em)'
```

Below this width SiteHeader swaps its inline links for the mobile menu.

```ts
/** One link inside a menu panel or its disclosure. */
export type SiteMenuLink = {
  label: string;
  href: string;
  /** A short line under the label. */
  note?: string;
  icon?: IconName;
  current?: boolean;
};

/** A column of links in a menu panel, with an optional title above them. */
export type SiteMenuGroup = {
  title?: string;
  links: SiteMenuLink[];
};

export type SiteLink = {
  label: string;
  href: string;
  current?: boolean;
  /** Groups of links shown in a panel on a wide screen and below the item in the mobile menu. An empty menu leaves a plain link. */
  menu?: SiteMenuGroup[];
  /** A link at the foot of the panel. */
  foot?: SiteMenuLink;
};

export type SiteHeaderProps = {
  brand: ReactNode;
  links: SiteLink[];
  /** Buttons at the end. On a narrow screen they move into the menu. */
  actions?: ReactNode;
  /** `page` stays in view while the page scrolls; `backdrop` lies over a Hero, in white. */
  tone?: 'page' | 'backdrop';
  className?: string;
};
```

## Team

Source: [`kit/src/components/site/Team.tsx`](../../kit/src/components/site/Team.tsx)

| Component | What it is |
| --- | --- |
| `TeamGrid` | The people of a team as a list of cards, as many in a row as fit. |

```ts
export type TeamPerson = {
  name: string;
  role?: string;
  text?: ReactNode;
  /** Their picture; without one the avatar shows their initials. */
  src?: string;
  /** Turns the name into a link to their page. */
  href?: string;
};

export type TeamGridProps = {
  people: TeamPerson[];
  /** Smallest width of a card before the grid drops a column: a number is px that grows with the text. */
  min?: number | string;
  className?: string;
};
```
