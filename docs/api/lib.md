<!-- Written by tools/make-docs.mjs from the source. Do not edit by hand. -->

# Hooks and helpers

Everything here is imported from the kit's entry, `kit/src/index.ts`. Types are quoted from the source.

[settings](#settings) · [csv](#csv) · [cx](#cx) · [dates](#dates) · [format](#format) · [mask](#mask) · [mergeRefs](#mergerefs) · [roving](#roving) · [rules](#rules) · [scale](#scale) · [useControllable](#usecontrollable) · [useDismiss](#usedismiss) · [useFocusTrap](#usefocustrap) · [useForm](#useform) · [useMediaQuery](#usemediaquery) · [usePill](#usepill) · [usePosition](#useposition) · [useRootSize](#userootsize) · [useScrollLock](#usescrolllock) · [useWidth](#usewidth)

## settings

Source: [`kit/src/lib/settings.ts`](../../kit/src/lib/settings.ts)

```ts
export const ACCENTS = ['blue', 'violet', 'green', 'orange', 'pink', 'graphite', 'teal', 'indigo', 'red', 'amber'] as const
```

The accent sets declared in tokens.kit.css (section K2).

```ts
export const SCALES = ['small', 'medium', 'large'] as const
```

The sizes of the whole interface: data-scale on <html>. Medium is the page without the attribute.

```ts
export const SCREENS = ['auto', 'tv'] as const
```

The kind of screen the interface is read on: data-screen on <html>. Auto is the page without the attribute.

```ts
export type ThemeName = 'light' | 'dark';

export type AccentName = (typeof ACCENTS)[number];

/** A preset, or any colour written as # and six hex digits. */
export type Accent = AccentName | `#${string}`;

export type ScaleName = (typeof SCALES)[number];

export type ScreenName = (typeof SCREENS)[number];
```

## csv

Source: [`kit/src/lib/csv.ts`](../../kit/src/lib/csv.ts)

```ts
export const toCsv = (rows: Array<Array<string | number>>): string
```

Rows as a CSV file, the first one with the names of the columns.

```ts
export function saveText(name: string, text: string, type = 'text/csv'): void
```

Offers a text as a file.

## cx

Source: [`kit/src/lib/cx.ts`](../../kit/src/lib/cx.ts)

```ts
export function cx(...parts: Array<string | false | null | undefined>): string
```

Joins class names, leaving out the empty ones.

## dates

Source: [`kit/src/lib/dates.ts`](../../kit/src/lib/dates.ts)

```ts
export const day = (year: number, month: number, date: number): Date
```

```ts
export const startOfDay = (value: Date): Date
```

```ts
export const startOfMonth = (value: Date): Date
```

```ts
export const daysInMonth = (year: number, month: number): number
```

```ts
export const addDays = (value: Date, count: number): Date
```

```ts
export function addMonths(value: Date, count: number): Date
```

Moves by whole months; a day the target month does not have becomes its last day (Jan 31 + 1 = Feb 29 or 28).

```ts
export const isSameDay = (a: Date | null | undefined, b: Date | null | undefined): boolean
```

```ts
export const isSameMonth = (a: Date, b: Date): boolean
```

```ts
export const compareDays = (a: Date, b: Date): number
```

```ts
export const inRange = (value: Date, min?: Date | null, max?: Date | null): boolean
```

Whether a day lies inside [min, max]; a missing bound is open.

```ts
export function clampDate(value: Date, min?: Date | null, max?: Date | null): Date
```

The nearest day inside [min, max].

```ts
export function monthGrid(year: number, month: number, weekStartsOn = 1): Date[][]
```

The six weeks a month view shows, each a row of seven days, starting on `weekStartsOn` (0 Sunday, 1 Monday). Always six rows, so the calendar keeps its height from month to month.

```ts
export const toISODate = (value: Date): string
```

YYYY-MM-DD in local time.

```ts
export function parseISODate(text: string): Date | null
```

Reads YYYY-MM-DD; null for anything else, including days that do not exist (2024-02-30).

```ts
export const orderRange = (a: Date, b: Date): [Date, Date]
```

Two days in order, whichever was picked first.

```ts
export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
```

```ts
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const
```

```ts
export const weekdayNames = (weekStartsOn = 1): string[]
```

Weekday names in the order the grid shows them.

## format

Source: [`kit/src/lib/format.ts`](../../kit/src/lib/format.ts)

```ts
export const formatNumber = (value: number, digits = 0): string
```

1284500 -> "1,284,500".

```ts
export const formatCompact = (value: number): string
```

1284500 -> "1.3M".

```ts
export const formatCurrency = (minorUnits: number, currency = 'USD'): string
```

Money is kept in integer minor units (cents); only the display divides.

```ts
export const formatPercent = (ratio: number, digits = 1): string
```

0.1234 -> "12.3%".

```ts
export function formatDate(value: Date, long = false): string
```

"Mar 4, 2026"; with `long` "March 4, 2026".

```ts
export function formatTime(value: Date): string
```

"9:05 AM".

```ts
export function formatRelative(value: Date, now: Date = new Date()): string
```

"just now", "5 min ago", "2 h ago", "yesterday", "3 d ago", then the date.

```ts
export function formatBytes(bytes: number): string
```

1536 -> "1.5 KB".

```ts
export function initials(name: string): string
```

The letters an avatar shows: the first letters of the first two words; "?" for an empty name.

```ts
export const foldText = (text: string): string
```

Lower case without accents, for matching what people type ("nguyen" finds "Nguyễn", "osterg" finds "Østergård").

```ts
export function hashIndex(text: string, count: number): number
```

A stable index into a palette of `count` entries for a name.

## mask

Source: [`kit/src/lib/mask.ts`](../../kit/src/lib/mask.ts)

```ts
export function applyMask(raw: string, pattern: string): string
```

Puts characters into a pattern: "#" takes a digit, everything else is written between them.

```ts
export const maskLength = (pattern: string): number
```

```ts
export const digitsOf = (text: string): string
```

```ts
export function caretAfter(text: string, count: number): number
```

Where the caret goes so that `count` digits are before it.

```ts
export function isCardNumber(digits: string): boolean
```

Whether the digits of a card number add up (Luhn): catches most typing mistakes.

```ts
export function isExpiry(digits: string, today: Date = new Date()): boolean
```

Whether "MMYY" is a month that has not ended.

```ts
export const isEmail = (text: string): boolean
```

```ts
export function parseMoney(text: string): number | null
```

Reads an amount as integer minor units without going through a fraction: "1,234.5" is 123450. `null` when it is not an amount.

```ts
export const writeMoney = (minorUnits: number): string
```

123450 -> "1,234.50".

```ts
export function passwordScore(text: string): 0 | 1 | 2 | 3 | 4
```

How hard a password is to guess, 0 to 4. Length counts most; one kind of character or a repeated one does not go far.

## mergeRefs

Source: [`kit/src/lib/mergeRefs.ts`](../../kit/src/lib/mergeRefs.ts)

```ts
export function mergeRefs<T>(...refs: Array<Ref<T> | undefined | null>): RefCallback<T>
```

One ref that feeds several: the component's own and the one its parent passed.

```ts
export function chain<E extends
```

Runs the handlers in order; a later one is skipped once the event's default was prevented.

## roving

Source: [`kit/src/lib/roving.ts`](../../kit/src/lib/roving.ts)

```ts
export function moveIndex(from: number, step: 1 | -1, options: Pick<RovingOptions, 'count' | 'loop' | 'isDisabled'>): number
```

The next enabled index from `from` in the direction of `step`, or `from` when there is none.

```ts
export function edgeIndex(edge: 'first' | 'last', options: Pick<RovingOptions, 'count' | 'isDisabled'>): number
```

The first or last enabled index.

```ts
export function rovingKey(key: string, options: RovingOptions): number | null
```

Arrow-key movement inside a group (tabs, radios, menus, options). Returns the index the key leads to, or null when the key does not move within the group.

```ts
export type Orientation = 'horizontal' | 'vertical' | 'both';

export type RovingOptions = {
  count: number;
  index: number;
  orientation?: Orientation;
  loop?: boolean;
  isDisabled?: (index: number) => boolean;
};
```

## rules

Source: [`kit/src/lib/rules.ts`](../../kit/src/lib/rules.ts)

```ts
export const needed = (text: string, what: string): string
```

```ts
export const emailProblem = (email: string, what = 'an email'): string
```

```ts
export const newPasswordProblem = (password: string): string
```

```ts
export const repeatProblem = (repeat: string, password: string): string
```

```ts
export const cardProblem = (digits: string): string
```

```ts
export const expiryProblem = (digits: string): string
```

```ts
export const cardCodeProblem = (digits: string): string
```

## scale

Source: [`kit/src/lib/scale.ts`](../../kit/src/lib/scale.ts)

```ts
export function niceTicks(min: number, max: number, count = 4): number[]
```

About `count` round steps that cover `min` to `max`.

```ts
export const scaleLinear = (from: number, to: number, start: number, end: number)
```

Maps a value of the domain to the range; an empty domain maps to the start.

## useControllable

Source: [`kit/src/lib/useControllable.ts`](../../kit/src/lib/useControllable.ts)

```ts
export function useControllable<T>(value: T | undefined, defaultValue: T, onChange?: (next: T) => void): [T, (next: T) => void]
```

State that the parent may own. With `value` given the component is controlled and only reports changes; without it the component keeps the value itself, starting from `defaultValue`.

## useDismiss

Source: [`kit/src/lib/useDismiss.ts`](../../kit/src/lib/useDismiss.ts)

```ts
export function useDismiss( open: boolean, onDismiss: () => void, refs: Array<RefObject<HTMLElement | null>>, options: { escape?: boolean; outside?: boolean } = {}, ): void
```

Closes an open layer on Escape and on a press outside `refs` (its panel and its trigger).

## useFocusTrap

Source: [`kit/src/lib/useFocusTrap.ts`](../../kit/src/lib/useFocusTrap.ts)

```ts
export function focusables(root: HTMLElement): HTMLElement[]
```

The elements of `root` that Tab can reach, in order.

```ts
export function useFocusTrap(ref: RefObject<HTMLElement | null>, active: boolean): void
```

While active, Tab stays inside `ref`. Focus goes to the element marked `data-autofocus`, else to the first focusable one, else to the container; when the trap ends, focus returns to where it was.

## useForm

Source: [`kit/src/lib/useForm.ts`](../../kit/src/lib/useForm.ts)

```ts
export function useForm<Values extends object>({ initial, validate, onSubmit }: FormConfig<Values>): FormState<Values>
```

The state of a form. Nobody is told off while still typing: the first check is on submit, and from then on a field that was marked is checked again with every change.

```ts
export type FormErrors<Values> = Partial<Record<keyof Values, string>>;

/** What a server can answer with: a problem with single fields, or with the whole form. */
export type SubmitProblem<Values> = { errors?: FormErrors<Values>; message?: string };

export type FormConfig<Values extends object> = {
  initial: Values;
  /** The problems of the values, by field; an empty object when there are none. */
  validate?: (values: Values) => FormErrors<Values>;
  /** Sends the values. What it returns is shown as errors; nothing means it worked. */
  onSubmit: (values: Values) => Promise<SubmitProblem<Values> | void> | SubmitProblem<Values> | void;
};

export type FormState<Values extends object> = {
  values: Values;
  errors: FormErrors<Values>;
  /** A problem that belongs to no single field. */
  message: string | null;
  /** Something differs from what was last saved. */
  dirty: boolean;
  submitting: boolean;
  /** The last submit worked, and nothing was changed since. */
  saved: boolean;
  /** Grows each time a submit was refused, so the form can move the focus to the first problem. */
  refusals: number;
  set: <Key extends keyof Values>(name: Key, value: Values[Key]) => void;
  /** `value` and `onChange` for a control of the kit. */
  bind: <Key extends keyof Values>(name: Key) => { value: Values[Key]; onChange: (value: Values[Key]) => void };
  /** Checks some fields without sending: a step of a longer form. Returns whether they are fine. */
  check: (names: Array<keyof Values>) => boolean;
  /** Back to the saved values, or to new ones. With new ones, the answer to a submit still on its way is left out. */
  reset: (values?: Values) => void;
  submit: () => Promise<void>;
};
```

## useMediaQuery

Source: [`kit/src/lib/useMediaQuery.ts`](../../kit/src/lib/useMediaQuery.ts)

```ts
export function useMediaQuery(query: string): boolean
```

Whether a media query matches now; follows changes.

## usePill

Source: [`kit/src/lib/usePill.ts`](../../kit/src/lib/usePill.ts)

```ts
export function reveal(host: HTMLElement | null | undefined, current: HTMLElement | null | undefined, instant = false): void
```

Scrolls only `host`, sideways, so `current` is whole with a little of its neighbour in view.

```ts
export function usePill(root: RefObject<HTMLElement | null>, selector: string): { rect: PillRect | null; ready: boolean }
```

Where a sliding selection pill belongs: the box of the first element in `root` that matches `selector`, measured from `root` (which must be positioned). It follows size changes and attribute changes inside the root. `ready` turns true one frame after the first measure, so the pill appears in place and only slides from its second position on. When the chosen element changes, a host that scrolls sideways scrolls just enough to show the item whole; never the page. It does so again when the host's own width changes, and leaves a scroll by hand alone otherwise.

```ts
export type PillRect = { left: number; top: number; width: number; height: number };
```

## usePosition

Source: [`kit/src/lib/usePosition.ts`](../../kit/src/lib/usePosition.ts)

```ts
export function computePosition( anchor: Box, floating: Size, viewport: Size, placement: Placement, offset = 6, margin = 8, kept?: Side, safe: { inline: number; block: number } = { inline: 0, block: 0 }, ): { left: number; top: number; placement: Placement }
```

Where a floating panel goes next to its anchor, in viewport coordinates. The panel flips to the other side when it does not fit and the other side has more room, and it is pushed back inside the viewport margin. A `kept` side on the axis of the placement wins for as long as the panel fits there, if need be at the plain margin. `safe` is a wider margin, at the left and right (`inline`) and at the top and bottom (`block`), that holds on an axis only while the panel fits inside it.

```ts
export function usePosition( anchor: RefObject<HTMLElement | null>, floating: RefObject<HTMLElement | null>, options: { open: boolean; placement?: Placement; offset?: number; matchWidth?: boolean; point?: { x: number; y: number } | null }, ): { style: CSSProperties; placement: Placement; ready: boolean }
```

Keeps a floating panel next to its anchor while it is open: on open, on scroll, on resize of the window, when the anchor or the panel changes size, when the root font size changes and when TV mode is turned on or off. While it stays open it keeps to the side it is on for as long as it fits there; a `point` that moves chooses the side anew. `offset` and the margin to the window edge are px that grow with --ui-unit, and in TV mode the safe area stays free when the panel fits.

```ts
export type Side = 'top' | 'bottom' | 'left' | 'right';

export type Placement = Side | `${Side}-start` | `${Side}-end`;
```

## useRootSize

Source: [`kit/src/lib/useRootSize.ts`](../../kit/src/lib/useRootSize.ts)

```ts
export function useRootSize(enabled = true): number
```

The font size of <html> in px, that is, what 1rem is. It renders again when that changes: with the size of the interface (data-scale, data-screen), with a style or class of <html>, and on a resize of the window. Use it where a drawing is laid out in px and has to follow text that is sized in rem. With `enabled` false it neither listens nor measures, and gives 16.

```ts
export function useUnit(enabled = true): number
```

What --ui-unit of <html> is in px: 1, and on very large screens and TVs what grows with the text. It follows the same changes as useRootSize. Use it for the lengths of a drawing that are given in px. With `enabled` false it neither listens nor measures, and gives 1.

```ts
export function useScreenMode(enabled = true): string | null
```

data-screen of <html>. The TV screen moves things even where the root size and the unit stay as they were: its safe area pushes them away from the edges.

## useScrollLock

Source: [`kit/src/lib/useScrollLock.ts`](../../kit/src/lib/useScrollLock.ts)

```ts
export function useScrollLock(active: boolean): void
```

While active the page behind an overlay does not scroll. Overlays may nest: the last one to close gives the scroll back.

## useWidth

Source: [`kit/src/lib/useWidth.ts`](../../kit/src/lib/useWidth.ts)

```ts
export function useWidth(ref: RefObject<HTMLElement | null>, fallback: number): number
```

The inner width of an element in px, kept up to date. `fallback` stands in until it is known.
