<!-- Written by tools/make-docs.mjs from the source. Do not edit by hand. -->

# Website blocks

Everything here is imported from the kit's entry, `kit/src/index.ts`. Types are quoted from the source.

[Backdrop](#backdrop) · [Band](#band) · [Bars](#bars) · [Blog](#blog) · [Closing](#closing) · [Features](#features) · [Hero](#hero) · [Pricing](#pricing) · [Proof](#proof) · [SiteFooter](#sitefooter) · [SiteHeader](#siteheader)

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
export type SiteLink = { label: string; href: string; current?: boolean };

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
