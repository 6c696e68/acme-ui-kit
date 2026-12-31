<!-- Written by tools/make-docs.mjs from the source. Do not edit by hand. -->

# Components

Everything here is imported from the kit's entry, `kit/src/index.ts`. Types are quoted from the source.

[Accordion](#accordion) · [Alert](#alert) · [AppearancePanel](#appearancepanel) · [Avatar](#avatar) · [Badge](#badge) · [Breadcrumb](#breadcrumb) · [Button](#button) · [Calendar](#calendar) · [CalendarMonth](#calendarmonth) · [Card](#card) · [Carousel](#carousel) · [Charts](#charts) · [Choice](#choice) · [Code](#code) · [ColorSwatches](#colorswatches) · [Combobox](#combobox) · [CommandPalette](#commandpalette) · [DataTable](#datatable) · [DatePicker](#datepicker) · [Dialog](#dialog) · [EmptyState](#emptystate) · [Field](#field) · [FileUpload](#fileupload) · [Form](#form) · [Gallery](#gallery) · [Highlight](#highlight) · [HoverCard](#hovercard) · [Icon](#icon) · [icons](#icons) · [InlineEdit](#inlineedit) · [Input](#input) · [Kanban](#kanban) · [List](#list) · [Marquee](#marquee) · [MaskedInput](#maskedinput) · [Media](#media) · [Menu](#menu) · [Meter](#meter) · [OtpInput](#otpinput) · [Pagination](#pagination) · [Popover](#popover) · [Portal](#portal) · [Primitives](#primitives) · [Progress](#progress) · [Prose](#prose) · [Rating](#rating) · [ReadMore](#readmore) · [ScrollArea](#scrollarea) · [Segmented](#segmented) · [Select](#select) · [Shell](#shell) · [Skeleton](#skeleton) · [Slider](#slider) · [SplitButton](#splitbutton) · [Splitter](#splitter) · [Steps](#steps) · [Table](#table) · [TableOfContents](#tableofcontents) · [Tabs](#tabs) · [Tag](#tag) · [Theme](#theme) · [Thread](#thread) · [Timeline](#timeline) · [Toast](#toast) · [Toggle](#toggle) · [Toolbar](#toolbar) · [Tooltip](#tooltip) · [Tour](#tour) · [Tree](#tree) · [WaveBars](#wavebars)

## Accordion

Source: [`kit/src/components/Accordion.tsx`](../../kit/src/components/Accordion.tsx)

| Component | What it is |
| --- | --- |
| `Accordion` | Titles that open to show their text: questions, settings, details most people skip. |

```ts
export type AccordionItem = { value: string; title: ReactNode; content: ReactNode; icon?: IconName; disabled?: boolean };

export type AccordionProps = {
  items: AccordionItem[];
  /** The values of the open items. */
  value?: string[];
  defaultValue?: string[];
  onChange?: (value: string[]) => void;
  /** Opening one closes the other. */
  single?: boolean;
  /** `plain` with lines between, `card` as separate boxes. */
  variant?: 'plain' | 'card';
  /** The level of the titles in the outline of the page. */
  level?: 2 | 3 | 4;
  className?: string;
};
```

## Alert

Source: [`kit/src/components/Alert.tsx`](../../kit/src/components/Alert.tsx)

| Component | What it is |
| --- | --- |
| `Alert` | A message inside a page about what is next to it. `danger` is read out at once, the others when there is a pause. |
| `Banner` | One line across the top of an app or a site: a trial that ends, maintenance, news. |

```ts
export type AlertTone = 'neutral' | 'accent' | 'positive' | 'warning' | 'danger';

type Shared = Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {
  tone?: AlertTone;
  icon?: IconName;
  /** A button or a link that deals with it. */
  action?: ReactNode;
  /** With it there is a close button. */
  onClose?: () => void;
};

export type AlertProps = Shared & { title?: ReactNode };

export type BannerProps = Shared;
```

## AppearancePanel

Source: [`kit/src/components/AppearancePanel.tsx`](../../kit/src/components/AppearancePanel.tsx)

| Component | What it is |
| --- | --- |
| `AppearancePanel` | The settings of the look in one small panel: theme, accent, size and TV display, with a button that puts all but the theme back, the hidden rows' settings too. Needs a ThemeProvider above. |

```ts
export type AppearancePanelProps = HTMLAttributes<HTMLDivElement> & {
  /** The rows to show, in this order. Without `accent`, `scale` and `screen` there is no reset button. */
  sections?: readonly ('theme' | 'accent' | 'scale' | 'screen')[];
};
```

## Avatar

Source: [`kit/src/components/Avatar.tsx`](../../kit/src/components/Avatar.tsx)

| Component | What it is |
| --- | --- |
| `Avatar` | A picture of a person or a team; without one, or when it does not load, their initials on a steady tint. |
| `AvatarGroup` | Avatars that overlap, with a count of those left out. |

```ts
export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export type Presence = 'online' | 'away' | 'busy' | 'offline';

export type AvatarProps = {
  /** Whose picture it is: the text alternative, the initials and the tint come from it. */
  name: string;
  src?: string;
  size?: AvatarSize;
  /** `square` for a team, a workspace or a product. */
  shape?: 'round' | 'square';
  presence?: Presence;
  /** The name is written next to it, so it need not be read twice. */
  decorative?: boolean;
  className?: string;
};

export type AvatarGroupProps = { children: ReactNode; /** The most avatars drawn; the rest is counted. */ max?: number; size?: AvatarSize; label?: string; className?: string };
```

## Badge

Source: [`kit/src/components/Badge.tsx`](../../kit/src/components/Badge.tsx)

| Component | What it is |
| --- | --- |
| `Badge` | The state of a thing in one or two words. It is not a control; for a value that can be removed use Tag. |
| `Counter` | A small round count. It shows nothing at zero. |

```ts
export type BadgeTone = 'neutral' | 'accent' | 'positive' | 'warning' | 'danger';

export type BadgeProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  children: ReactNode;
  tone?: BadgeTone;
  /** `soft` for a state in a row, `solid` for a count that asks for attention, `outline` for a quiet fact. */
  variant?: 'soft' | 'solid' | 'outline';
  /** A dot before the text: a state that is live. */
  dot?: boolean;
  icon?: IconName;
};

export type CounterProps = { value: number; /** Larger counts show as "99+". */ max?: number; tone?: BadgeTone; /** What is counted: "unread messages". */ label?: string; className?: string };
```

## Breadcrumb

Source: [`kit/src/components/Breadcrumb.tsx`](../../kit/src/components/Breadcrumb.tsx)

| Component | What it is |
| --- | --- |
| `Breadcrumb` | Where this page is. The last entry is the page itself and is not a link. |

```ts
export function Breadcrumb({ items, className }: { items: Crumb[]; className?: string })
```

```ts
export type Crumb = {
  label: string;
  href?: string;
  /** Runs when the entry is chosen; an entry without href is a button. */
  onClick?: () => void;
};
```

## Button

Source: [`kit/src/components/Button.tsx`](../../kit/src/components/Button.tsx)

| Component | What it is |
| --- | --- |
| `Button` | A button, or a link that looks like one when `href` is given. |
| `IconButton` | A button with only an icon. `label` is its accessible name. |
| `ButtonGroup` | Buttons that belong together. |

```ts
export type ButtonVariant = 'primary' | 'strong' | 'secondary' | 'outline' | 'ghost' | 'soft' | 'danger' | 'glass' | 'light';

export type ButtonSize = 'sm' | 'md' | 'lg';

type Shared = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Icon before the label. */
  icon?: IconName;
  /** Icon after the label. */
  iconEnd?: IconName;
  /** Shows a spinner in place of the content, sets aria-busy, keeps the width and ignores presses. */
  loading?: boolean;
  /** Takes the whole width of its container. */
  block?: boolean;
  disabled?: boolean;
  children?: ReactNode;
};

export type ButtonProps = Shared &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'disabled'> & {
    /** With an address the button is a link. */
    href?: string;
    target?: AnchorHTMLAttributes<HTMLAnchorElement>['target'];
    rel?: string;
    download?: AnchorHTMLAttributes<HTMLAnchorElement>['download'];
  };

export type IconButtonProps = Omit<ButtonProps, 'icon' | 'iconEnd' | 'children' | 'block'> & {
  icon: IconName;
  /** What the button does, for assistive technology and as the hover title. */
  label: string;
};

export type ButtonGroupProps = { children: ReactNode; /** Joins the buttons into one bar. */ attached?: boolean; label?: string; className?: string };
```

## Calendar

Source: [`kit/src/components/Calendar.tsx`](../../kit/src/components/Calendar.tsx)

| Component | What it is |
| --- | --- |
| `Calendar` | A month of days. Arrows move by a day or a week, Home and End go to the ends of the week, PageUp and PageDown move by a month (with Shift by a year); the view follows the focused day across months. |

```ts
export const dayLabel = (value: Date): string
```

"Friday, 14 March 2025": how a day is named to assistive technology.

```ts
export type DateRange = [Date | null, Date | null];

export type CalendarProps = {
  /** `single` picks one day, `range` picks a first and a last day. */
  mode?: 'single' | 'range';
  value?: Date | null;
  defaultValue?: Date | null;
  onChange?: (value: Date) => void;
  range?: DateRange;
  defaultRange?: DateRange;
  /** Called on every pick: [first, null] after the first day, [first, last] in order after the second. */
  onRangeChange?: (range: DateRange) => void;
  /** The first and the last day that can be picked. */
  min?: Date;
  max?: Date;
  /** More days that cannot be picked: weekends, holidays. */
  isDisabled?: (date: Date) => boolean;
  /** 0 for Sunday, 1 for Monday. */
  weekStartsOn?: 0 | 1;
  /** Months shown side by side. */
  months?: 1 | 2;
  /** The month shown first when no day is picked. */
  defaultMonth?: Date;
  /** What counts as today. */
  today?: Date;
  className?: string;
  'aria-label'?: string;
};
```

## CalendarMonth

Source: [`kit/src/components/CalendarMonth.tsx`](../../kit/src/components/CalendarMonth.tsx)

| Component | What it is |
| --- | --- |
| `CalendarMonth` | A month with what happens on each day. On a narrow screen the days show dots; choose a day to list its events. |

```ts
export type CalendarEvent = {
  id: string;
  title: string;
  date: Date;
  /** The start, already written out; without it the event takes the whole day. */
  time?: string;
  /** 1 to 6, one for each calendar. */
  color?: 1 | 2 | 3 | 4 | 5 | 6;
};

export type CalendarMonthProps = {
  /** Any day of the month to show. */
  month: Date;
  events: CalendarEvent[];
  today?: Date;
  selected?: Date | null;
  weekStartsOn?: 0 | 1;
  /** The most events written in a day; the rest is behind "+2 more". */
  max?: number;
  onSelectDay?: (day: Date) => void;
  onSelectEvent?: (event: CalendarEvent) => void;
  className?: string;
};
```

## Card

Source: [`kit/src/components/Card.tsx`](../../kit/src/components/Card.tsx)

| Component | What it is |
| --- | --- |
| `Card` | A bordered area with a head, content and a foot; each part is optional. |
| `Delta` | A change against an earlier period: an arrow, the size, and a colour for better or worse. |
| `StatTile` | One figure with its name and how it changed. |

```ts
export type CardProps = Omit<HTMLAttributes<HTMLElement>, 'title'> & {
  title?: ReactNode;
  description?: ReactNode;
  icon?: IconName;
  /** Controls at the end of the head: a button, a menu, a segmented control. */
  action?: ReactNode;
  footer?: ReactNode;
  /** The content touches the edges: a table, a list, a chart. */
  flush?: boolean;
  /** The level of the title in the outline of the page. */
  level?: 2 | 3 | 4;
};

export type DeltaProps = {
  /** The change as a ratio: 0.12 is 12% more. */
  value: number;
  /** Less is better: refunds, response time. */
  invert?: boolean;
  className?: string;
};

export type StatTileProps = {
  label: string;
  value: ReactNode;
  /** The change as a ratio; 0 shows as no change, leaving it out shows nothing. */
  delta?: number;
  /** Less is better. */
  invert?: boolean;
  /** What the change is measured against: "vs last week". */
  note?: ReactNode;
  icon?: IconName;
  /** A small chart under the figure. */
  children?: ReactNode;
  className?: string;
};
```

## Carousel

Source: [`kit/src/components/Carousel.tsx`](../../kit/src/components/Carousel.tsx)

| Component | What it is |
| --- | --- |
| `Carousel` | A row of slides that scrolls natively with scroll-snap. Buttons move one slide at a time and stop at the ends; the current position is read from the scroll offset and announced in a polite live region. |

```ts
export type CarouselProps = {
  /** Accessible name of the carousel. */
  label: string;
  /** One slide per child. */
  children: ReactNode;
  /** Width of one slide: a number grows with the text on very large screens, a string is CSS. */
  itemWidth?: number | string;
  /** The slide in view, when the parent owns it. */
  index?: number;
  /** The first slide when the carousel keeps its own position. */
  defaultIndex?: number;
  /** Called with the new slide index when a button or a scroll changes it. */
  onIndexChange?: (index: number) => void;
  className?: string;
};
```

## Charts

Source: [`kit/src/components/Charts.tsx`](../../kit/src/components/Charts.tsx)

| Component | What it is |
| --- | --- |
| `LineChart` | Change over time, for up to about four series. A missing value leaves a gap; a point on its own is a dot. |
| `BarChart` | Amounts side by side, or stacked where the parts add up to a whole. |
| `Sparkline` | The shape of a trend in a row or a tile. It stretches to the width it is given. |
| `DonutChart` | How a whole splits into a few parts. The list beside it names each part and its share. |
| `BarList` | A ranking: names with a bar behind each figure. For long names, where columns would not fit them. |

```ts
export const CHART_COLORS = 6
```

How many series have a colour of their own: --ui-chart-1 to --ui-chart-6. Those after them are grey.

```ts
export function foldParts(items: Part[], max = CHART_COLORS): Part[]
```

Parts of a whole with those that have no colour left added up as "Other".

```ts
export type ChartSeries = {
  label: string;
  /** One value for each category; `null` where there is none. */
  values: Array<number | null>;
  /** A fixed colour, 1 to 6, so a series keeps it when others are filtered out. Its place in the list by default. */
  color?: number;
  /** A broken line for the series to compare against, such as the period before. Line charts only. */
  dashed?: boolean;
};

export type ChartProps = {
  /** What the chart shows; it is its text alternative. */
  label: string;
  categories: string[];
  series: ChartSeries[];
  height?: number;
  format?: (value: number) => string;
  /** What stands in for the chart when it has no data. */
  empty?: ReactNode;
  className?: string;
};

export type SparklineProps = { label: string; values: number[]; width?: number; height?: number; tone?: 'accent' | 'positive' | 'danger' | 'neutral'; className?: string };

export type Part = { label: string; value: number; color?: number };

export type DonutChartProps = {
  label: string;
  items: Part[];
  size?: number;
  format?: (value: number) => string;
  /** In the middle: the total by default. */
  children?: ReactNode;
  empty?: ReactNode;
  className?: string;
};

export type BarListProps = { label: string; items: Array<{ label: string; value: number; href?: string }>; format?: (value: number) => string; className?: string };
```

## Choice

Source: [`kit/src/components/Choice.tsx`](../../kit/src/components/Choice.tsx)

| Component | What it is |
| --- | --- |
| `Checkbox` | A box to tick. Inside a CheckboxGroup it takes its state from the group, by `value`. |
| `CheckboxGroup` | Checkboxes that share one list of chosen values. Put it in a `<Field group>` to give it a label; it is disabled with the field. |
| `Radio` | One option of a RadioGroup. |
| `RadioGroup` | Options of which one is chosen. Arrow keys move to the next enabled option and choose it, wrapping at the ends. Inside a `<Field group>` it takes its label and its error from the field. |
| `Switch` | An on/off setting that takes effect at once. |
| `ChoiceCard` | A whole card as one option: a plan, a shipping method, a role. It is disabled and marked invalid by its group or its Field. |

```ts
type NativeInput = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange' | 'checked' | 'defaultChecked' | 'size'>;

export type CheckboxProps = NativeInput & {
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  /** Some, not all, of what this box stands for is chosen. Shown as a dash. */
  indeterminate?: boolean;
  label?: ReactNode;
  description?: ReactNode;
  invalid?: boolean;
};

export type ChoiceGroupLayout = { orientation?: 'vertical' | 'horizontal' };

export type CheckboxGroupProps = Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> &
  ChoiceGroupLayout & {
    value?: string[];
    defaultValue?: string[];
    onChange?: (value: string[]) => void;
    name?: string;
    disabled?: boolean;
  };

export type RadioProps = Omit<NativeInput, 'value'> & {
  value: string;
  label?: ReactNode;
  description?: ReactNode;
};

export type RadioGroupProps = Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> &
  ChoiceGroupLayout & {
    value?: string | null;
    defaultValue?: string | null;
    onChange?: (value: string) => void;
    name?: string;
    disabled?: boolean;
    invalid?: boolean;
  };

export type SwitchProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'role' | 'type' | 'children'> & {
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  label?: ReactNode;
  description?: ReactNode;
  /** Which side of the switch the text is on. `start` puts the switch at the far end of the row. */
  labelPosition?: 'start' | 'end';
  size?: 'sm' | 'md';
};

export type ChoiceCardProps = Omit<NativeInput, 'title'> & {
  /** `radio` cards live in a RadioGroup; `checkbox` cards stand alone or in a CheckboxGroup. */
  type?: 'radio' | 'checkbox';
  value: string;
  title: ReactNode;
  description?: ReactNode;
  icon?: IconName;
  /** Something at the far end: a price, a badge. */
  end?: ReactNode;
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
};
```

## Code

Source: [`kit/src/components/Code.tsx`](../../kit/src/components/Code.tsx)

| Component | What it is |
| --- | --- |
| `CopyButton` | Copies a text and says so for a moment. |
| `Code` | Code to read or to copy. Long lines scroll inside the block. |
| `Terminal` | A session in a terminal. It stays dark in both themes. |

```ts
export function CopyButton({ text, label }: { text: string; label: string })

export function Terminal({ lines, title = 'Terminal', className }: { lines: TerminalLine[]; title?: string; className?: string })
```

```ts
export type CodeProps = {
  code: string;
  /** The name of the file, or what the code does. */
  title?: string;
  /** Numbers beside the lines. */
  numbered?: boolean;
  /** Lines to point at, from 1. */
  marked?: number[];
  className?: string;
};

export type TerminalLine = { text: string; /** `input` is what was typed; it gets the prompt. */ kind?: 'input' | 'output' | 'success' | 'error' };
```

## ColorSwatches

Source: [`kit/src/components/ColorSwatches.tsx`](../../kit/src/components/ColorSwatches.tsx)

| Component | What it is |
| --- | --- |
| `ColorSwatches` | A row of colours of which one is chosen. It is a radio group: arrow keys move and choose. |

```ts
export type Swatch = {
  value: string;
  /** The accessible name and hover text: "Midnight blue". */
  label: string;
  disabled?: boolean;
} & (
  | {
      /** Any CSS colour. It is data (a product colour, a label colour), not part of the kit's own palette. */
      color: string;
      accent?: never;
    }
  | {
      /** A preset of the kit: the swatch takes its colour from the tokens of that accent. */
      accent: AccentName;
      color?: never;
    }
);

export type ColorSwatchesProps = Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> & {
  options: Swatch[];
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (value: string) => void;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
};
```

## Combobox

Source: [`kit/src/components/Combobox.tsx`](../../kit/src/components/Combobox.tsx)

| Component | What it is |
| --- | --- |
| `Combobox` | A text field that filters a list of options. ArrowDown opens the list, Enter takes the active option, Escape closes it and puts back the last choice. |
| `TagInput` | A field that collects short values as tags. Enter or a comma adds what was typed, Backspace in the empty field removes the last tag, and pasted text is split at commas, semicolons and line breaks. The remove button of a tag leaves with it and hands its focus to the field. |

```ts
export type ComboboxProps = Omit<InputProps, 'value' | 'defaultValue' | 'onChange' | 'type' | 'end' | 'role'> & {
  options: Option[];
  /** The value of the chosen option; `null` is none. */
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (value: string | null) => void;
  /**
   * Called with what was typed. With it the parent supplies the matching `options` (a search on a server);
   * without it the list is filtered here, ignoring case and accents.
   */
  onQuery?: (query: string) => void;
  /** Shown when nothing matches. */
  emptyText?: ReactNode;
  /** Options are on their way. */
  loading?: boolean;
};

export type TagInputProps = {
  value?: string[];
  defaultValue?: string[];
  onChange?: (value: string[]) => void;
  /** Returns true to accept a tag, or the reason it is refused. */
  validate?: (tag: string) => true | string;
  /** The most tags the field takes. */
  max?: number;
  placeholder?: string;
  /** Called with a refused tag and why. */
  onReject?: (tag: string, reason: string) => void;
  invalid?: boolean;
  disabled?: boolean;
  id?: string;
  className?: string;
  'aria-label'?: string;
  'aria-describedby'?: string;
};
```

## CommandPalette

Source: [`kit/src/components/CommandPalette.tsx`](../../kit/src/components/CommandPalette.tsx)

| Component | What it is |
| --- | --- |
| `CommandPalette` | A search over everything the app can do. Type to filter, arrows to move, Enter to run. |

```ts
export function filterCommands(commands: Command[], query: string): Command[]
```

The commands in which every word of the query appears, whatever its case and accents.

```ts
export type Command = {
  id: string;
  label: string;
  /** A smaller line at the end of the row. */
  note?: string;
  group?: string;
  icon?: IconName;
  /** More words that find it. */
  keywords?: string;
  /** The keys that do the same without the palette. */
  shortcut?: string[];
  onSelect: () => void;
};

export type CommandPaletteProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  commands: Command[];
  placeholder?: string;
  /** Cmd+K or Ctrl+K opens and closes it. */
  hotkey?: boolean;
};
```

## DataTable

Source: [`kit/src/components/DataTable.tsx`](../../kit/src/components/DataTable.tsx)

| Component | What it is |
| --- | --- |
| `DataTable` | A table with sorting, selection and pages. It sorts and pages the rows it is given; filter them before they come in. A new set of rows or a new order starts again at the first page. |

```ts
export function sortRows<Row>(rows: Row[], column: Column<Row> | undefined, direction: SortDirection): Row[]
```

The rows in the order of a column. Equal rows keep their order; missing values go last whatever the direction.

```ts
export type SortDirection = 'asc' | 'desc';

export type Sort = { key: string; direction: SortDirection } | null;

export type Column<Row> = {
  key: string;
  header: string;
  /** What the cell shows; the value of `key` by default. */
  render?: (row: Row) => ReactNode;
  /** What the column sorts by. With it the header is a button. An empty value sorts last both ways. */
  sortBy?: (row: Row) => string | number | Date | null | undefined;
  /** Figures and amounts stand at the end. */
  align?: 'start' | 'end';
  /** A number is px and grows with the text on very large screens and TVs; a string is CSS: "30%". */
  width?: number | string;
  /** Left out on a narrow screen. */
  optional?: boolean;
};

export type DataTableProps<Row> = {
  /** What the table lists, for assistive technology. */
  label: string;
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
  sort?: Sort;
  defaultSort?: Sort;
  onSortChange?: (sort: Sort) => void;
  /** With `onSelectedChange` or `defaultSelected` each row has a checkbox. */
  selected?: string[];
  defaultSelected?: string[];
  onSelectedChange?: (keys: string[]) => void;
  /** How a row is called in "Select …". */
  rowLabel?: (row: Row) => string;
  /** Shown over the table while rows are selected. */
  bulkActions?: (keys: string[], clear: () => void) => ReactNode;
  /** Rows on a page; leave it out to show them all. */
  pageSize?: number;
  pageSizes?: number[];
  /** Controls at the end of each row. */
  rowActions?: (row: Row) => ReactNode;
  loading?: boolean;
  /** The message when the rows could not be loaded. */
  error?: string | null;
  onRetry?: () => void;
  /** What stands in for the rows when there are none. */
  empty?: ReactNode;
  className?: string;
};
```

## DatePicker

Source: [`kit/src/components/DatePicker.tsx`](../../kit/src/components/DatePicker.tsx)

| Component | What it is |
| --- | --- |
| `DatePicker` | A date typed as YYYY-MM-DD or picked from a calendar. What was typed is read when the field is left or on Enter; a date that does not exist or is not allowed puts the last date back. |
| `DateRangePicker` | A first and a last day, picked in a calendar of two months. Picking the second day closes the panel. |
| `TimeInput` | A time of day. It is the time field of the platform in the frame of the kit: on a phone it opens the clock people know. |

```ts
export const shortDate = (value: Date): string
```

"14 Mar 2025".

```ts
export const RANGE_PRESETS: RangePreset[] = [ { label: 'Today', range: (today)
```

The usual shortcuts of a report.

```ts
type CalendarRules = Pick<CalendarProps, 'min' | 'max' | 'isDisabled' | 'weekStartsOn' | 'today'>;

export type DatePickerProps = Omit<InputProps, 'value' | 'defaultValue' | 'onChange' | 'type' | 'end' | 'min' | 'max'> &
  CalendarRules & {
    value?: Date | null;
    defaultValue?: Date | null;
    onChange?: (value: Date | null) => void;
  };

export type RangePreset = { label: string; range: (today: Date) => [Date, Date] };

export type DateRangePickerProps = CalendarRules & {
  value?: DateRange;
  defaultValue?: DateRange;
  /** Called with a whole range: both days, in order; or [null, null] when it is cleared. */
  onChange?: (value: DateRange) => void;
  /** Shortcuts beside the calendar; none by default. */
  presets?: RangePreset[];
  placeholder?: ReactNode;
  size?: InputSize;
  invalid?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  id?: string;
  className?: string;
  'aria-label'?: string;
};

export type TimeInputProps = Omit<InputProps, 'type' | 'end' | 'clearable' | 'iconStart'> & {
  /** "HH:MM", 24 hours. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
};
```

## Dialog

Source: [`kit/src/components/Dialog.tsx`](../../kit/src/components/Dialog.tsx)

| Component | What it is |
| --- | --- |
| `Modal` | The layer under dialogs, drawers, sheets and the command palette: a scrim over the page, the focus kept inside, the page behind it held still. It takes the theme of the place it is written in. |
| `Dialog` | A window over the page for one short task. |
| `Drawer` | A panel along the side of the window: the details of a row, filters, a cart. |
| `Sheet` | A panel that comes up from the bottom edge, for phones. |
| `ConfirmDialog` | Asks before something happens. If the action fails, the dialog stays open and says why. |

```ts
export type ModalKind = 'dialog' | 'drawer' | 'sheet' | 'palette';

export type ModalProps = {
  open: boolean;
  /** Escape, a press on the scrim, or the close button. */
  onClose: () => void;
  /** `false` for a question that needs an answer: Escape and the scrim do nothing. */
  dismissable?: boolean;
  kind: ModalKind;
  size?: 'sm' | 'md' | 'lg';
  side?: 'left' | 'right';
  role?: 'dialog' | 'alertdialog';
  labelId?: string;
  describedBy?: string;
  'aria-label'?: string;
  className?: string;
  children: ReactNode;
};

export type DialogProps = {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  icon?: IconName;
  /** The buttons at the bottom. */
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  dismissable?: boolean;
  className?: string;
  children?: ReactNode;
};

export type ConfirmDialogProps = {
  open: boolean;
  onClose: () => void;
  /** May return a promise: the button shows that it works, and the dialog closes when it is done. */
  onConfirm: () => void | Promise<unknown>;
  title: ReactNode;
  children?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** It cannot be undone: a red button, and the focus starts on Cancel. */
  danger?: boolean;
  icon?: IconName;
};
```

## EmptyState

Source: [`kit/src/components/EmptyState.tsx`](../../kit/src/components/EmptyState.tsx)

| Component | What it is |
| --- | --- |
| `EmptyState` | What an area says when there is nothing in it, or when it could not be loaded. |

```ts
export type EmptyStateProps = {
  title: ReactNode;
  children?: ReactNode;
  icon?: IconName;
  /** What to do about it: one or two buttons. */
  action?: ReactNode;
  tone?: 'soft' | 'danger';
  /** `sm` for a table or a panel, `md` for a page. */
  size?: 'sm' | 'md';
  className?: string;
};
```

## Field

Source: [`kit/src/components/Field.tsx`](../../kit/src/components/Field.tsx)

| Component | What it is |
| --- | --- |
| `Field` | A label, a control, a hint and an error, wired together for assistive technology. |
| `FormSection` | A titled group of fields: the title and its note on one side, the fields on the other. |
| `FormRow` | Fields side by side; they wrap when they would get narrower than `minWidth`. |
| `FormActions` | The buttons that end a form. |

```ts
export function useFieldControl(own: FieldControlProps = {})
```

What a control takes from the Field around it: its id, the texts that describe it and its state. A control's own props win over the Field.

```ts
export type FieldControlProps = {
  id?: string;
  'aria-describedby'?: string;
  'aria-labelledby'?: string;
  invalid?: boolean;
  required?: boolean;
  disabled?: boolean;
};

export type FieldProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  label: ReactNode;
  /** Help under the control. */
  hint?: ReactNode;
  /** What is wrong. Its presence marks the control invalid. */
  error?: ReactNode;
  required?: boolean;
  /** Says "Optional" next to the label. */
  optional?: boolean;
  disabled?: boolean;
  /** The id of the control, when the control was given one itself. */
  htmlFor?: string;
  /** Something at the end of the label line, a link for instance. */
  labelEnd?: ReactNode;
  /** The label names a group of controls (radios, checkboxes) instead of one control. */
  group?: boolean;
  /** Label beside the control instead of above it. */
  layout?: 'vertical' | 'horizontal';
  children: ReactNode;
};

export type FormSectionProps = Omit<HTMLAttributes<HTMLElement>, 'title'> & {
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
};

export type FormRowProps = HTMLAttributes<HTMLDivElement> & {
  /** The narrowest a field gets before the row wraps: a number is px and grows with the text on very large screens and TVs, a string is CSS. */
  minWidth?: number | string;
};

export type FormActionsProps = HTMLAttributes<HTMLDivElement> & {
  align?: 'start' | 'end' | 'between';
  /** Stays at the bottom of the scrolling area. */
  sticky?: boolean;
};
```

## FileUpload

Source: [`kit/src/components/FileUpload.tsx`](../../kit/src/components/FileUpload.tsx)

| Component | What it is |
| --- | --- |
| `FileUpload` | A drop area with a button, and the list of chosen files. A file that is too large or of the wrong kind is listed with the reason instead of being dropped silently. |

```ts
export function matchesAccept(file: Pick<File, 'name' | 'type'>, accept?: string): boolean
```

Whether a file fits an `accept` list: ".pdf", "image/*", "text/csv", separated by commas.

```ts
export type UploadItem = {
  id: string;
  file: File;
  /** Why the file was refused. A refused file stays in the list, so the reason can be read. */
  error?: string;
  /** How much was sent, 0 to 100. The kit only draws it; the app sets it while it uploads. */
  progress?: number;
};

export type FileUploadProps = Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'title'> & {
  value?: UploadItem[];
  defaultValue?: UploadItem[];
  onChange?: (items: UploadItem[]) => void;
  /** Called with the files that were accepted, so the app can start sending them. */
  onAdd?: (items: UploadItem[]) => void;
  /** Kinds of files taken: ".pdf,image/*". */
  accept?: string;
  /** The largest file taken, in bytes. */
  maxSize?: number;
  /** The most files in the list. */
  maxFiles?: number;
  multiple?: boolean;
  disabled?: boolean;
  /** The line in the drop area. */
  title?: ReactNode;
  /** The smaller line under it: which files, how large. */
  note?: ReactNode;
};
```

## Form

Source: [`kit/src/components/Form.tsx`](../../kit/src/components/Form.tsx)

| Component | What it is |
| --- | --- |
| `Form` | A form with the state of `useForm`. A refused submit moves the focus to the first problem, or shows above the fields what is wrong with the whole form. The checks of the browser are off: the fields show their own errors. |
| `Repeater` | A set of fields that can be added again and again: variants, phone numbers, guests. |

```ts
export type FormProps<Values extends object> = Omit<FormHTMLAttributes<HTMLFormElement>, 'onSubmit' | 'noValidate'> & {
  form: FormState<Values>;
  /** What a submit does instead of sending: the next step of a longer form. */
  onAdvance?: () => void;
  children: ReactNode;
};

export type RepeaterProps<Item> = {
  /** What one row is: "Variant". It names the rows and the buttons. */
  label: string;
  value: Item[];
  onChange: (items: Item[]) => void;
  /** A new, empty row. */
  create: () => Item;
  children: (item: Item, update: (item: Item) => void, index: number) => ReactNode;
  min?: number;
  max?: number;
};
```

## Gallery

Source: [`kit/src/components/Gallery.tsx`](../../kit/src/components/Gallery.tsx)

| Component | What it is |
| --- | --- |
| `Gallery` | A grid of picture buttons. A button opens the lightbox at its picture and gets the focus back when it closes. |
| `Lightbox` | A picture viewer over the page. ArrowLeft and ArrowRight move one picture and stop at the ends. |

```ts
export type GalleryItem = {
  id: string;
  /** Address of the picture. Leave it out when `art` draws the picture. */
  src?: string;
  /** Text alternative of the picture. */
  alt: string;
  /** Text under the picture in the gallery and the lightbox. */
  caption?: ReactNode;
  /** Art drawn in place of a picture. */
  art?: ReactNode;
};

export type GalleryProps = {
  /** Accessible name of the gallery. */
  label: string;
  /** The pictures in the grid, in order. */
  items: GalleryItem[];
  /** Smallest width of one tile: a number grows with the text on very large screens, a string is CSS. */
  min?: number | string;
  className?: string;
};

export type LightboxProps = {
  /** Whether the viewer is shown. */
  open: boolean;
  /** Escape, a press on the scrim, the close button, or a request to close. */
  onClose: () => void;
  /** The pictures shown, in order. */
  items: GalleryItem[];
  /** Index of the picture, when the parent owns it. */
  index?: number;
  /** First picture when the lightbox keeps its own index. */
  defaultIndex?: number;
  /** Called with the new index when an arrow key or a button moves to another picture. */
  onIndexChange?: (index: number) => void;
  className?: string;
};
```

## Highlight

Source: [`kit/src/components/Highlight.tsx`](../../kit/src/components/Highlight.tsx)

| Component | What it is |
| --- | --- |
| `Highlight` | Text with every match of a search marked, keeping the original spelling and accents. |

```ts
export type HighlightProps = {
  /** The text to show, unchanged. */
  text: string;
  /** One or more words to mark, without regard to case or accents. */
  query: string;
  className?: string;
};
```

## HoverCard

Source: [`kit/src/components/HoverCard.tsx`](../../kit/src/components/HoverCard.tsx)

| Component | What it is |
| --- | --- |
| `HoverCard` | A small rich panel that opens after the pointer rests on its trigger or on keyboard focus. It stays open while the pointer is inside it, so the pointer can cross the gap from the trigger. A touch tap leaves the trigger alone. |

```ts
type HoverTargetProps = {
  ref?: Ref<HTMLElement>;
  onPointerEnter?: (event: PointerEvent<HTMLElement>) => void;
  onPointerLeave?: (event: PointerEvent<HTMLElement>) => void;
  onPointerDown?: (event: PointerEvent<HTMLElement>) => void;
  onFocus?: (event: FocusEvent<HTMLElement>) => void;
  onBlur?: (event: FocusEvent<HTMLElement>) => void;
  'aria-haspopup'?: string;
  'aria-expanded'?: boolean;
  'aria-controls'?: string;
};

export type HoverCardProps = {
  /** The element whose hover or keyboard focus opens the card; it must pass its ref to a DOM element. */
  trigger: ReactElement<HoverTargetProps & Record<string, unknown>>;
  children: ReactNode;
  /** The accessible name of the card. */
  label: string;
  placement?: Placement;
  /** How long the mouse rests on the trigger before the card opens, in ms. Keyboard focus opens it at once. */
  delay?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
};
```

## Icon

Source: [`kit/src/components/Icon.tsx`](../../kit/src/components/Icon.tsx)

| Component | What it is |
| --- | --- |
| `Icon` | One drawing from icons.ts. An unknown name draws nothing. |

```ts
export type IconProps = Omit<SVGAttributes<SVGSVGElement>, 'name'> & {
  name: IconName;
  /** Width and height in px; the style sheet gives 18 when it is left out. */
  size?: number;
  /** Fills the shape with the text colour (a chosen star, a heart). */
  filled?: boolean;
  /** An accessible name. Without it the icon is decoration and hidden from assistive technology. */
  label?: string;
};
```

## icons

Source: [`kit/src/components/icons.ts`](../../kit/src/components/icons.ts)

```ts
export const icons
```

```ts
export const iconNames = Object.keys(icons) as IconName[]
```

```ts
export type IconName = keyof typeof icons;
```

## InlineEdit

Source: [`kit/src/components/InlineEdit.tsx`](../../kit/src/components/InlineEdit.tsx)

| Component | What it is |
| --- | --- |
| `InlineEdit` | Text that turns into a field in place. Enter saves, Escape puts the old text back, a message returned by `onSave` (or a rejected promise) shows as the error under the open field, and the focus returns to the text button once the field closes. A second Enter while saving is ignored. |

```ts
export type InlineEditProps = {
  /** The saved text, when the parent owns it. */
  value?: string;
  /** The starting text when the parent does not own it. */
  defaultValue?: string;
  /** Called with the next text. Return a message, or a promise of one, to keep the field open and show it as the error. */
  onSave?: (next: string) => void | string | Promise<void | string>;
  /** The accessible name of the field and its text button. */
  label: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
};
```

## Input

Source: [`kit/src/components/Input.tsx`](../../kit/src/components/Input.tsx)

| Component | What it is |
| --- | --- |
| `Input` | A one-line text field. |
| `PasswordInput` | A password field with a button that shows what was typed. |
| `SearchInput` | A search field: a magnifier, a clear button, Enter to search, Escape to empty. |
| `NumberInput` | A number field. Typing is free; on blur the text is read, clamped to `min`/`max` and reported, and text that is not a number goes back to the last value. ArrowUp and ArrowDown step, with Shift ten steps at a time. |
| `Textarea` | A text field of several lines. |

```ts
export const roundTo = (value: number, places: number): number
```

Rounds away the noise of binary fractions: 0.1 + 0.2 -> 0.3.

```ts
export const clampNumber = (value: number, min = -Infinity, max = Infinity): number
```

```ts
export type InputSize = 'sm' | 'md' | 'lg';

export type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'prefix' | 'onChange' | 'value' | 'defaultValue'> & {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  size?: InputSize;
  iconStart?: IconName;
  iconEnd?: IconName;
  /** Text fixed before the value: a currency sign, "https://". */
  prefix?: ReactNode;
  /** Text fixed after the value: a unit, a domain. */
  suffix?: ReactNode;
  /** Shows a button that empties the field while it holds something. */
  clearable?: boolean;
  invalid?: boolean;
  /** Controls at the end of the field: a button, a shortcut. */
  end?: ReactNode;
};

export type PasswordInputProps = Omit<InputProps, 'type' | 'end' | 'clearable'>;

export type SearchInputProps = Omit<InputProps, 'type' | 'iconStart' | 'end'> & {
  /** Called with the text when Enter is pressed. */
  onSearch?: (query: string) => void;
  /** A key hint at the end of the empty field, "/" for instance. */
  shortcut?: string;
  /** Shows that results are on their way. */
  loading?: boolean;
};

export type NumberInputProps = Omit<InputProps, 'value' | 'defaultValue' | 'onChange' | 'type' | 'end' | 'clearable' | 'min' | 'max' | 'step'> & {
  /** `null` is an empty field. */
  value?: number | null;
  defaultValue?: number | null;
  onChange?: (value: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Shows the minus and plus buttons. */
  controls?: boolean;
};

export type TextareaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange' | 'value' | 'defaultValue'> & {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Grows with its text instead of scrolling. */
  autoGrow?: boolean;
  /** Shows "12 / 80" under the text; needs `maxLength`, otherwise it shows the length alone. */
  showCount?: boolean;
  invalid?: boolean;
};
```

## Kanban

Source: [`kit/src/components/Kanban.tsx`](../../kit/src/components/Kanban.tsx)

| Component | What it is |
| --- | --- |
| `Kanban` | Work in columns. Cards are dragged with a mouse; with the keyboard Alt and an arrow key moves the focused card, and its menu moves it on a touch screen. |

```ts
export function moveCard<Card extends KanbanCard>(columns: KanbanColumn<Card>[], cardId: string, toColumn: string, index: number): KanbanColumn<Card>[]
```

The columns after a card moved; `index` is its place among the other cards of the column.

```ts
export type KanbanCard = { id: string; title: string; /** Under the title: tags, people, a date. */ content?: ReactNode };

export type KanbanColumn<Card extends KanbanCard = KanbanCard> = { id: string; title: string; cards: Card[]; /** More cards than this and the count warns. */ limit?: number };

export type KanbanProps<Card extends KanbanCard = KanbanCard> = {
  label: string;
  columns: KanbanColumn<Card>[];
  /** A card was put elsewhere: update `columns`, with `moveCard` for instance. */
  onMove: (cardId: string, toColumn: string, index: number) => void;
  onOpen?: (card: Card) => void;
  /** A button under the cards of each column. */
  onAdd?: (columnId: string) => void;
  className?: string;
};
```

## List

Source: [`kit/src/components/List.tsx`](../../kit/src/components/List.tsx)

| Component | What it is |
| --- | --- |
| `List` | Rows of things: people, files, settings. |
| `ListRow` | One row. With `href` or `onClick` the whole row can be pressed, and its title is the control's name. |
| `DescriptionList` | Facts about one thing: a term and its value. A value that is missing shows as a dash. |

```ts
export type ListProps = HTMLAttributes<HTMLUListElement> & {
  /** Lines between the rows. */
  divided?: boolean;
  /** Space at the sides of each row, for a list that fills a card. */
  inset?: boolean;
};

export type ListRowProps = Omit<HTMLAttributes<HTMLLIElement>, 'title' | 'onClick'> & {
  title: ReactNode;
  description?: ReactNode;
  /** An avatar, a tile, a checkbox. */
  leading?: ReactNode;
  /** A figure, a badge, a control. It stays usable when the row itself is a link or a button. */
  trailing?: ReactNode;
  href?: string;
  onClick?: () => void;
  selected?: boolean;
};

export type DescriptionListProps = {
  items: Array<{ term: string; value: ReactNode }>;
  /** `rows` puts the value beside its term, `stacked` under it. */
  layout?: 'rows' | 'stacked';
  className?: string;
};
```

## Marquee

Source: [`kit/src/components/Marquee.tsx`](../../kit/src/components/Marquee.tsx)

| Component | What it is |
| --- | --- |
| `Marquee` | A row that moves sideways without a jump. A second copy, aria-hidden and inert, keeps the loop full. It stops under the pointer, while focus is inside, and through the always visible pause button. With reduced motion it is a still wrapped row without a button. |

```ts
export type MarqueeProps = {
  /** Accessible name of the moving row. */
  label: string;
  children: ReactNode;
  /** How fast the row moves. */
  speed?: 'slow' | 'normal';
  /** Whether the row is paused, when the parent owns it. */
  paused?: boolean;
  /** Whether the row starts paused. */
  defaultPaused?: boolean;
  /** Called with the new paused state when the button toggles it. */
  onPausedChange?: (paused: boolean) => void;
  className?: string;
};
```

## MaskedInput

Source: [`kit/src/components/MaskedInput.tsx`](../../kit/src/components/MaskedInput.tsx)

| Component | What it is |
| --- | --- |
| `MaskedInput` | Digits written in groups while they are typed: a card number, a date, an account. The caret stays where it was. |
| `MoneyInput` | An amount of money. It is typed freely and written out in full when the field is left. |
| `PasswordStrength` | How strong a password is, while it is being chosen. Put it under the field. |

```ts
export function PasswordStrength({ value }: { value: string })
```

```ts
export type MaskedInputProps = Omit<InputProps, 'type' | 'maxLength'> & {
  /** "#### #### #### ####": each # is a digit. The value holds the digits only. */
  mask: string;
};

export type MoneyInputProps = Omit<InputProps, 'type' | 'value' | 'defaultValue' | 'onChange' | 'prefix' | 'inputMode'> & {
  /** Integer minor units (cents); `null` while there is no amount. */
  value?: number | null;
  defaultValue?: number | null;
  onChange?: (value: number | null) => void;
  /** The sign before the amount. */
  sign?: string;
  /** Takes amounts below zero. */
  negative?: boolean;
};
```

## Media

Source: [`kit/src/components/Media.tsx`](../../kit/src/components/Media.tsx)

| Component | What it is |
| --- | --- |
| `Media` | A picture in a frame that keeps its shape while it loads, with a skeleton until it arrives and an icon with the alt text when it is missing or fails. `children` draws your own art in the frame instead. |

```ts
export type MediaRatio = '1:1' | '4:3' | '3:2' | '16:9' | '3:4';

export type MediaFit = 'cover' | 'contain';

export type MediaProps = {
  /** Address of the picture. Leave it out to show `icon`, or pass `children` to draw your own art. */
  src?: string;
  /** Text alternative for the picture, and the visible label with the icon when there is no picture. */
  alt: string;
  /** Shape of the frame. */
  ratio?: MediaRatio;
  /** How the picture fills the frame. */
  fit?: MediaFit;
  /** Icon shown when the picture is missing or fails to load. */
  icon?: IconName;
  /** Text under the frame. A caption makes the root a figure. */
  caption?: ReactNode;
  /** Art drawn in place of a picture: a Backdrop, a Tile or an inline SVG. */
  children?: ReactNode;
  /** Draw the parts as spans, for a button or a link. */
  inline?: boolean;
  className?: string;
};
```

## Menu

Source: [`kit/src/components/Menu.tsx`](../../kit/src/components/Menu.tsx)

| Component | What it is |
| --- | --- |
| `Menu` | A list of actions behind a button. ArrowDown opens it on the first item, ArrowUp on the last. |
| `MenuItem` | One action of a menu. |
| `MenuSeparator` | A line between groups of items. |
| `MenuLabel` | A caption over a group of items. |
| `ContextMenu` | A menu that opens where the pointer is. |

```ts
export function MenuSeparator()

export function MenuLabel({ children }: { children: ReactNode })
```

```ts
export type MenuProps = {
  /** The element that opens the menu; it must pass its ref to a DOM element. */
  trigger: TriggerElement;
  /** MenuItem, MenuSeparator and MenuLabel elements. */
  children: ReactNode;
  /** The accessible name of the list; without it the trigger names it. */
  label?: string;
  placement?: Placement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
};

export type MenuItemProps = {
  icon?: IconName;
  /** A key hint at the end, "⌘K" for instance. */
  shortcut?: string;
  tone?: 'default' | 'danger';
  disabled?: boolean;
  /** Called when the item is chosen; the menu then closes. */
  onSelect?: () => void;
  /** The menu stays open after the item was chosen. */
  keepOpen?: boolean;
  /** With a boolean the item is a checkbox item that shows a tick. */
  checked?: boolean;
  /** With an address the item is a link. */
  href?: string;
  children: ReactNode;
};

export type ContextMenuProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** MenuItem, MenuSeparator and MenuLabel elements. */
  items: ReactNode;
  label?: string;
  disabled?: boolean;
  /** The area that answers to a right click, a long press or the menu key. */
  children: ReactNode;
};
```

## Meter

Source: [`kit/src/components/Meter.tsx`](../../kit/src/components/Meter.tsx)

| Component | What it is |
| --- | --- |
| `Meter` | How much of something is used: storage, seats, a budget. For work that moves on use Progress. |
| `ProgressRing` | Progress as a ring, for a tile or a row with little width. |

```ts
export type MeterProps = {
  label: string;
  value: number;
  max?: number;
  /** From this share of `max` on the bar turns to a warning, 0 to 1. */
  warnAt?: number;
  /** From this share of `max` on it turns red. */
  dangerAt?: number;
  /** The figure at the end: "18 of 20 seats". The percentage by default. */
  note?: ReactNode;
  className?: string;
};

export type ProgressRingProps = {
  /** What is measured; it is read out, not drawn. */
  label: string;
  value: number;
  max?: number;
  tone?: ProgressTone;
  /** The diameter in px at a root font size of 16px; it grows with the root font size. */
  size?: number;
  /** The width of the line in px at the same root size. */
  thickness?: number;
  /** In the middle; the percentage by default, `null` for nothing. */
  children?: ReactNode;
  className?: string;
};
```

## OtpInput

Source: [`kit/src/components/OtpInput.tsx`](../../kit/src/components/OtpInput.tsx)

| Component | What it is |
| --- | --- |
| `OtpInput` | A code typed one character per cell. Typing moves on to the next cell, Backspace in an empty cell moves back, and a pasted code fills the cells whatever spaces or dashes it came with. |

```ts
export type OtpInputProps = Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> & {
  /** How many characters the code has. */
  length?: number;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Called with the code once every cell is filled. */
  onComplete?: (code: string) => void;
  /** Which characters a cell takes. */
  pattern?: 'digits' | 'alphanumeric';
  /** Puts a gap after every `groupSize` cells: 3 gives "123 456". */
  groupSize?: number;
  invalid?: boolean;
  disabled?: boolean;
};
```

## Pagination

Source: [`kit/src/components/Pagination.tsx`](../../kit/src/components/Pagination.tsx)

| Component | What it is |
| --- | --- |
| `Pagination` | Moves through the pages of a list. |

```ts
export const GAP = '…'
```

```ts
export function pageRange(page: number, count: number, siblings = 1): Array<number | typeof GAP>
```

The page numbers to draw: the first, the last, and `siblings` on each side of the current one. A gap never stands for a single page.

```ts
export type PaginationProps = {
  /** From 1. */
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  siblings?: number;
  /** Only the arrows and "3 of 12", for a narrow place. */
  compact?: boolean;
  label?: string;
  className?: string;
};
```

## Popover

Source: [`kit/src/components/Popover.tsx`](../../kit/src/components/Popover.tsx)

| Component | What it is |
| --- | --- |
| `FloatingPanel` | The floating layer under popovers, menus, selects and pickers: portalled, placed next to an anchor, flipped and pushed to stay on screen, closed by Escape and by a press outside. |
| `Popover` | A small panel next to its trigger, for content that is richer than a menu: a form, details, a picker. |

```ts
export type FloatingPanelProps = HTMLAttributes<HTMLDivElement> & {
  open: boolean;
  /** The element the panel is placed next to; it also counts as "inside" for a press outside. */
  anchor: RefObject<HTMLElement | null>;
  /** Escape or a press outside. */
  onDismiss: () => void;
  placement?: Placement;
  offset?: number;
  /** As wide as the anchor. */
  matchWidth?: boolean;
  /** A point of the viewport to open at instead of the anchor (context menus). */
  point?: { x: number; y: number } | null;
  /** Moves the focus into the panel, keeps Tab inside it and returns the focus when it closes. */
  trapFocus?: boolean;
  /** Called once the panel has its place and can take the focus. */
  onReady?: () => void;
  panelRef?: Ref<HTMLDivElement>;
};

/** Props a trigger element may already carry and that the overlay adds to. */
type TriggerProps = {
  ref?: Ref<HTMLElement>;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  'aria-describedby'?: string;
};

export type TriggerElement = ReactElement<TriggerProps & Record<string, unknown>>;

export type PopoverProps = {
  /** The element that opens the popover; it must pass its ref to a DOM element. */
  trigger: TriggerElement;
  /** The content, or a function that gets `close`. */
  children: ReactNode | ((close: () => void) => ReactNode);
  /** The accessible name of the panel. */
  label?: string;
  placement?: Placement;
  offset?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** No padding: the content brings its own. */
  flush?: boolean;
  className?: string;
};
```

## Portal

Source: [`kit/src/components/Portal.tsx`](../../kit/src/components/Portal.tsx)

| Component | What it is |
| --- | --- |
| `Portal` | Renders its children at the end of the body, out of every clipping and stacking context. Content that left a `[data-theme]` or `[data-accent]` island this way would lose it, so the wrapper carries both over, with the colour of a custom accent. |

```ts
export type PortalProps = {
  /** The element this content belongs to. The content takes the theme and the accent around it. */
  anchor?: RefObject<Element | null>;
  children: ReactNode;
};
```

## Primitives

Source: [`kit/src/components/Primitives.tsx`](../../kit/src/components/Primitives.tsx)

| Component | What it is |
| --- | --- |
| `Text` | Text in one of the type styles of the kit. |
| `Stack` | A flex row or column with a gap. |
| `Grid` | A grid that fills each row with as many equal columns as fit. |
| `Divider` | A hairline; with a label, the label sits in the middle of the line. |
| `Surface` | A bordered area: a card, a grouped box, or frosted glass for coloured backdrops. |
| `Tile` | An icon on a rounded square. |
| `VisuallyHidden` | Text for assistive technology only. |
| `Kbd` | A key cap: &lt;Kbd>⌘&lt;/Kbd>&lt;Kbd>K&lt;/Kbd>. |
| `Spinner` | A turning ring. Give it a label when nothing else on screen says what is loading. |
| `Link` | A text link in the accent colour. |

```ts
export function VisuallyHidden({ children, as = 'span' }: { children: ReactNode; as?: ElementType })

export function Kbd({ children, className }: { children: ReactNode; className?: string })
```

```ts
type TextSize = 'display' | 'title' | 'heading' | 'subheading' | 'lead' | 'body' | 'small' | 'caption' | 'eyebrow';

type Tone = 'muted' | 'accent' | 'danger' | 'positive' | 'warning';

export type TextProps = HTMLAttributes<HTMLElement> & {
  ref?: Ref<HTMLElement>;
  as?: ElementType;
  size?: TextSize;
  tone?: Tone;
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
  /** One line, cut with an ellipsis; the full text goes into `title` when it is a string. */
  truncate?: boolean;
  /** Monospace with tabular figures: codes, amounts in a column. */
  mono?: boolean;
};

export type StackProps = HTMLAttributes<HTMLElement> & {
  as?: ElementType;
  direction?: 'row' | 'column';
  /** Space between children: a number is px and grows with the text on very large screens and TVs, a string is CSS. */
  gap?: number | string;
  align?: 'start' | 'center' | 'end' | 'baseline' | 'stretch';
  justify?: 'start' | 'center' | 'end' | 'between';
  wrap?: boolean;
  /** Children share the width equally. */
  grow?: boolean;
};

export type GridProps = HTMLAttributes<HTMLDivElement> & {
  /** The smallest width of a column; the grid fits as many as it can. A number is px and grows like `gap`. */
  min?: number | string;
  /** Space between the cells: a number is px and grows with the text on very large screens and TVs, a string is CSS. */
  gap?: number | string;
};

export type DividerProps = { orientation?: 'horizontal' | 'vertical'; label?: ReactNode; className?: string };

export type SurfaceProps = HTMLAttributes<HTMLElement> & {
  as?: ElementType;
  variant?: 'card' | 'box' | 'plain' | 'glass';
  /** Inner space: a number is px and grows with the text on very large screens and TVs, a string is CSS. */
  padding?: number | string;
};

export type TileProps = { icon: IconName; size?: 'sm' | 'md' | 'lg'; tone?: 'strong' | 'accent' | 'soft' | 'danger' | 'positive' | 'warning'; className?: string };

export type SpinnerProps = { size?: 'sm' | 'md' | 'lg'; label?: string; className?: string };

export type LinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'type'> &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'href' | 'type'> & {
    /** Always underlined, not only under the pointer: for a link inside a sentence, where the colour alone is easy to miss. */
    underline?: boolean;
    /** An address makes it a link. Without one, and with onClick, it is a button. */
    href?: string;
  };
```

## Progress

Source: [`kit/src/components/Progress.tsx`](../../kit/src/components/Progress.tsx)

| Component | What it is |
| --- | --- |
| `Progress` | How far a task has come. Without a value it shows that work is going on, not how much is left. |

```ts
export type ProgressTone = 'accent' | 'positive' | 'warning' | 'danger' | 'neutral';

export type ProgressProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** How far, from 0 to `max`. Leave it out while the length of the work is not known. */
  value?: number;
  max?: number;
  tone?: ProgressTone;
  size?: 'sm' | 'md' | 'lg';
  /** A caption over the bar. */
  label?: ReactNode;
  /** Shows the percentage beside the caption. */
  showValue?: boolean;
};
```

## Prose

Source: [`kit/src/components/Prose.tsx`](../../kit/src/components/Prose.tsx)

| Component | What it is |
| --- | --- |
| `Prose` | Text somebody wrote: headings, paragraphs, lists, quotes and links, with the type of a reading column. |
| `Quote` | A quotation in a figure, with its source underneath. |

```ts
export type ProseProps = {
  /** Paragraphs, headings, lists and quotes to set as reading text. */
  children: ReactNode;
  /** `md` for an article, `sm` for a note or a caption paragraph. */
  size?: 'md' | 'sm';
  /** The element that wraps the text. */
  as?: ElementType;
  className?: string;
};

export type QuoteProps = {
  /** The words being quoted. */
  children: ReactNode;
  /** The person who said it. */
  by?: ReactNode;
  /** What the person does, or where they said it. */
  role?: ReactNode;
  /** The place it was published. */
  source?: ReactNode;
  /** A link for `by` or `source`; it needs one of them to show. */
  href?: string;
  className?: string;
};
```

## Rating

Source: [`kit/src/components/Rating.tsx`](../../kit/src/components/Rating.tsx)

| Component | What it is |
| --- | --- |
| `Rating` | Stars to rate with, or to show a rating. As a control it is a radio group: arrow keys change the rating. |

```ts
export type RatingProps = Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> & {
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  /** How many stars. */
  max?: number;
  /** Pressing the chosen star again, or ArrowLeft from one star, takes the rating away. */
  clearable?: boolean;
  /** Only shows a rating; parts of a star are drawn (4.5). */
  readOnly?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
};
```

## ReadMore

Source: [`kit/src/components/ReadMore.tsx`](../../kit/src/components/ReadMore.tsx)

| Component | What it is |
| --- | --- |
| `ReadMore` | Long text that shows a few lines and opens in place when it is cut. |

```ts
export type ReadMoreProps = {
  /** How many lines show while closed. */
  lines: number;
  /** The text that may be cut. */
  children: ReactNode;
  /** The label of the button that opens the text. */
  moreLabel?: string;
  /** The label of the button that closes it again. */
  lessLabel?: string;
  /** Open on first render. */
  defaultOpen?: boolean;
  /** Whether it is open, when the parent owns it. */
  open?: boolean;
  /** Called with the new open state when the button is pressed. */
  onChange?: (open: boolean) => void;
  className?: string;
};
```

## ScrollArea

Source: [`kit/src/components/ScrollArea.tsx`](../../kit/src/components/ScrollArea.tsx)

| Component | What it is |
| --- | --- |
| `ScrollArea` | A scrolling box that fades the side where there is more content, and becomes a focusable labelled region only while it actually overflows. |

```ts
export type ScrollAreaProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** The accessible name of the region, used only while the content overflows. */
  label: string;
  /** The direction the content scrolls in. */
  axis?: 'x' | 'y';
  /** The greatest height before the content scrolls; a number grows with --ui-unit, a string is taken as written. */
  maxHeight?: number | string;
  children?: ReactNode;
};
```

## Segmented

Source: [`kit/src/components/Segmented.tsx`](../../kit/src/components/Segmented.tsx)

| Component | What it is |
| --- | --- |
| `Segmented` | A few options in one bar, one of them chosen; a thumb slides to the chosen one. It is a radio group: arrow keys move and choose, wrapping at the ends and skipping disabled options. Inside a `<Field>` it takes its label and its disabled state from the field. |

```ts
export type SegmentedOption<T extends string = string> = {
  value: T;
  /** Leave it out for an icon-only option, and give `title` instead. */
  label?: ReactNode;
  icon?: IconName;
  /** The accessible name and hover text of an icon-only option. */
  title?: string;
  disabled?: boolean;
};

export type SegmentedProps<T extends string = string> = Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> & {
  options: Array<SegmentedOption<T>>;
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
  size?: 'sm' | 'md' | 'lg';
  /** Takes the whole width, with options of equal width. */
  block?: boolean;
  disabled?: boolean;
};
```

## Select

Source: [`kit/src/components/Select.tsx`](../../kit/src/components/Select.tsx)

| Component | What it is |
| --- | --- |
| `NativeSelect` | The select of the platform in the frame of a field: the best choice on a phone and for long plain lists. |
| `OptionList` | The options of a listbox. The focus stays on the control that owns it; `active` marks where the keyboard is. |
| `Select` | A dropdown of options drawn by the kit. The focus stays on the button; arrows move through the open list, Enter or Space chooses, Escape closes, and typing jumps to an option by the start of its label. |

```ts
export const optionId = (listId: string, index: number): string
```

```ts
export function optionKey(key: string, options: Option[], active: number): number | null
```

The index an arrow, Home or End leads to in a list of options; null when the key does not move.

```ts
export type Option = {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
  icon?: IconName;
};

export type NativeSelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size' | 'onChange' | 'value' | 'defaultValue' | 'multiple'> & {
  options: Option[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** A first entry that cannot be chosen, shown while nothing is. */
  placeholder?: string;
  size?: InputSize;
  invalid?: boolean;
};

export type OptionListProps = {
  id: string;
  options: Option[];
  /** Index of the option the keyboard is on, -1 for none. */
  active: number;
  selected: string[];
  multiple?: boolean;
  emptyText: ReactNode;
  loading?: boolean;
  labelledBy?: string;
  onActive: (index: number) => void;
  onChoose: (option: Option) => void;
};

type SelectShared = {
  options: Option[];
  placeholder?: string;
  size?: InputSize;
  invalid?: boolean;
  disabled?: boolean;
  required?: boolean;
  id?: string;
  /** With a name the value is sent with a form, several values joined by commas. */
  name?: string;
  /** Shown when there are no options. */
  emptyText?: ReactNode;
  className?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
};

export type SelectProps = SelectShared &
  (
    | { multiple?: false; value?: string | null; defaultValue?: string | null; onChange?: (value: string) => void }
    | { multiple: true; value?: string[]; defaultValue?: string[]; onChange?: (value: string[]) => void }
  );
```

## Shell

Source: [`kit/src/components/Shell.tsx`](../../kit/src/components/Shell.tsx)

| Component | What it is |
| --- | --- |
| `AppShell` | The frame of an app: a sidebar, a top bar that stays in view, and the page. |
| `Sidebar` | The navigation of an app. A pill slides to the item marked `current`. |
| `SidebarGroup` | A titled set of sidebar items. |
| `SidebarItem` | One destination in the sidebar. Choosing it closes the sidebar on narrow screens. |
| `Topbar` | The bar above the page. On narrow screens it shows the button that opens the sidebar. |
| `PageHeader` | The title of a page, a line about it, and its main actions. `before` holds a breadcrumb. |

```ts
export const useShell = (): ShellContext
```

The state of the shell: whether the screen is narrow, and whether the sidebar is open over the page.

```ts
export const SHELL_COMPACT_QUERY = '(max-width: 56.1875em)'
```

Below this width the sidebar leaves the layout and slides in over the page.

```ts
export type AppShellProps = {
  sidebar: ReactNode;
  topbar?: ReactNode;
  children: ReactNode;
  /** The content touches the edges (a map, a board, a chat). */
  flush?: boolean;
  className?: string;
};

export type SidebarProps = { label: string; header?: ReactNode; footer?: ReactNode; children: ReactNode; className?: string };

export type SidebarGroupProps = { label?: string; children: ReactNode };

export type SidebarItemProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'children'> & {
  icon?: IconName;
  /** This item is the page on screen. */
  current?: boolean;
  /** A count or a short note at the end of the row. */
  end?: ReactNode;
  children: ReactNode;
};

export type TopbarProps = { title?: ReactNode; start?: ReactNode; end?: ReactNode; className?: string };

export type PageHeaderProps = { title: ReactNode; note?: ReactNode; before?: ReactNode; actions?: ReactNode; className?: string };
```

## Skeleton

Source: [`kit/src/components/Skeleton.tsx`](../../kit/src/components/Skeleton.tsx)

| Component | What it is |
| --- | --- |
| `Skeleton` | The outline of content that is still loading. Mark the area it fills with `aria-busy`. |

```ts
export type SkeletonProps = {
  variant?: 'text' | 'block' | 'circle';
  /** Lines of text; the last of several is shorter. */
  lines?: number;
  /** A number is px and grows with the text on very large screens and TVs; a string is CSS. A circle takes one side for both. */
  width?: number | string;
  /** As `width`. */
  height?: number | string;
  className?: string;
};
```

## Slider

Source: [`kit/src/components/Slider.tsx`](../../kit/src/components/Slider.tsx)

| Component | What it is |
| --- | --- |
| `Slider` | One value on a rail. Arrows step, PageUp and PageDown take ten steps, Home and End go to the ends. |
| `RangeSlider` | A range on a rail: two thumbs that cannot cross. |

```ts
export function snap(raw: number, min: number, max: number, step: number): number
```

The nearest step to `raw` inside the range.

```ts
type Shared = Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> & {
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  /** Labelled ticks under the rail. */
  marks?: Array<{ value: number; label?: ReactNode }>;
  /** Shows the value beside the rail. */
  showValue?: boolean;
  /** How a value is written, for the display and for assistive technology. */
  format?: (value: number) => string;
};

export type SliderProps = Shared & {
  value?: number;
  defaultValue?: number;
  /** Called while the thumb moves. */
  onChange?: (value: number) => void;
  /** Called when a drag ends or a key moved the thumb. */
  onCommit?: (value: number) => void;
};

export type RangeSliderProps = Shared & {
  value?: [number, number];
  defaultValue?: [number, number];
  onChange?: (value: [number, number]) => void;
  onCommit?: (value: [number, number]) => void;
  /** The least distance between the two thumbs. */
  minGap?: number;
  /** Accessible names of the two thumbs. */
  thumbLabels?: [string, string];
};
```

## SplitButton

Source: [`kit/src/components/SplitButton.tsx`](../../kit/src/components/SplitButton.tsx)

| Component | What it is |
| --- | --- |
| `SplitButton` | A main button joined to a chevron that opens a menu of related actions. |

```ts
export type SplitButtonProps = {
  /** The label of the main action. */
  children: ReactNode;
  onClick?: () => void;
  /** MenuItem, MenuSeparator and MenuLabel elements behind the chevron. */
  items: ReactNode;
  /** The accessible name of the menu trigger and of its list. */
  menuLabel: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
};
```

## Splitter

Source: [`kit/src/components/Splitter.tsx`](../../kit/src/components/Splitter.tsx)

| Component | What it is |
| --- | --- |
| `Splitter` | Two panes with a draggable separator between them. The separator takes arrows by two, Home and End for the limits, and a double click for the default. Below 40rem of its own width the panes stack and the separator hides. |

```ts
export type SplitterOrientation = 'horizontal' | 'vertical';

export type SplitterProps = {
  /** The accessible name of the splitter and its separator. */
  label: string;
  /** The first pane: on the start side when the panes sit side by side. */
  start: ReactNode;
  /** The second pane: on the end side when the panes sit side by side. */
  end: ReactNode;
  /** Which way the panes sit: horizontal side by side (default), vertical stacked. The separator takes the opposing ARIA orientation. */
  orientation?: SplitterOrientation;
  value?: number;
  defaultValue?: number;
  /** Called with the new percentage while dragging and when a key or double click changes it. */
  onChange?: (value: number) => void;
  min?: number;
  max?: number;
  className?: string;
};
```

## Steps

Source: [`kit/src/components/Steps.tsx`](../../kit/src/components/Steps.tsx)

| Component | What it is |
| --- | --- |
| `Steps` | The parts of a longer task, which are done and which comes next. |
| `Stepper` | The same in one line, for phones and narrow forms: "Step 2 of 4" over a bar in parts. |

```ts
export type StepItem = { label: string; description?: ReactNode };

export type StepsProps = {
  items: StepItem[];
  /** The step someone is at, from 0; the number of items when all are done. */
  current: number;
  orientation?: 'horizontal' | 'vertical';
  /** With it, steps that are done can be opened again. */
  onSelect?: (index: number) => void;
  label?: string;
  className?: string;
};

export type StepperProps = { /** From 1. */ step: number; count: number; /** The name of the step. */ label?: string; className?: string };
```

## Table

Source: [`kit/src/components/Table.tsx`](../../kit/src/components/Table.tsx)

| Component | What it is |
| --- | --- |
| `Table` | The look of a table around your own rows. For sorting, selection and pages take DataTable. |

```ts
export type TableProps = {
  /** The name of the table for screen readers. */
  label: string;
  /** `thead` and `tbody`, written by hand. A cell with `data-align="end"` lines its figures up at the end. */
  children: ReactNode;
  className?: string;
};
```

## TableOfContents

Source: [`kit/src/components/TableOfContents.tsx`](../../kit/src/components/TableOfContents.tsx)

| Component | What it is |
| --- | --- |
| `TableOfContents` | Links to the headings of the page, marking the one being read. |

```ts
export function pickCurrentId(ids: readonly string[], observations: readonly TocObservation[]): string | null
```

Which heading is being read, from the headings that exist and their last measurement.

```ts
export type TocItem = { id: string; text: string; level: number };

/** Whether one heading counted as reached when last measured. */
export type TocObservation = { id: string; intersecting: boolean };

export type TableOfContentsProps = {
  /** The headings of the page, in the order they appear. */
  items: TocItem[];
  /** The accessible name of the navigation. */
  label?: string;
  /** Called with the id of a pressed link, for an app that keeps its routes in the hash. */
  onNavigate?: (id: string) => void;
  className?: string;
};
```

## Tabs

Source: [`kit/src/components/Tabs.tsx`](../../kit/src/components/Tabs.tsx)

| Component | What it is |
| --- | --- |
| `Tabs` | Views of the same thing, one at a time. Arrows move between the tabs and select, a disabled one is skipped. |

```ts
export type TabItem<T extends string = string> = {
  value: T;
  label: string;
  icon?: IconName;
  /** A figure after the label: how many rows are behind the tab. */
  count?: number;
  disabled?: boolean;
  /** What the tab shows. Leave it out to render the content yourself. */
  content?: ReactNode;
};

export type TabsProps<T extends string = string> = {
  items: TabItem<T>[];
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
  /** What the tabs switch between, for assistive technology. */
  label: string;
  /** `line` over a page, `pill` on its own, `box` inside a card. */
  variant?: 'line' | 'pill' | 'box';
  /** Keeps every view in the page and hides the others: what was typed in one is still there on return. */
  keepMounted?: boolean;
  className?: string;
};
```

## Tag

Source: [`kit/src/components/Tag.tsx`](../../kit/src/components/Tag.tsx)

| Component | What it is |
| --- | --- |
| `Tag` | A small label for a value someone picked or typed: a filter, a recipient, a keyword. |

```ts
export type TagTone = 'neutral' | 'accent' | 'positive' | 'warning' | 'danger';

export type TagProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  children: ReactNode;
  tone?: TagTone;
  size?: 'sm' | 'md';
  icon?: IconName;
  /** With it the tag has a remove button. */
  onRemove?: () => void;
  /** The accessible name of the remove button; "Remove" plus the text by default. */
  removeLabel?: string;
  disabled?: boolean;
};
```

## Theme

Source: [`kit/src/components/Theme.tsx`](../../kit/src/components/Theme.tsx)

| Component | What it is |
| --- | --- |
| `ThemeProvider` | Owns the theme, the accent, the size and the screen of the page: writes data-theme, data-accent, data-scale and data-screen on &lt;html> and remembers the choice. A custom accent is data-accent="custom" with its colour in --ui-accent-seed. The medium size is the page without data-scale, and the auto screen the page without data-screen; the tv screen is for reading from across a room. A part of the page that needs its own theme sets data-theme on an element instead. |

```ts
export function useTheme(): ThemeContext
```

The theme of the page and the functions that change it. Needs a ThemeProvider above.

```ts
export type ThemeProviderProps = { children: ReactNode; defaultTheme?: ThemeName; defaultAccent?: Accent; defaultScale?: ScaleName; defaultScreen?: ScreenName };
```

## Thread

Source: [`kit/src/components/Thread.tsx`](../../kit/src/components/Thread.tsx)

| Component | What it is |
| --- | --- |
| `ChatThread` | A conversation. Messages of one person in a row stand together, with one picture. |
| `Composer` | Where a message is written. Enter sends, Shift and Enter starts a line. |
| `CommentThread` | What people said about a thing, one level of answers deep. |

```ts
export function ChatThread({ label, messages, className }: { label: string; messages: ChatMessage[]; className?: string })
```

```ts
export type ChatMessage = {
  id: string;
  /** Who wrote it; without a name it is one's own. */
  author?: string;
  text: ReactNode;
  time?: string;
  /** Of one's own messages. */
  status?: 'sending' | 'sent' | 'read' | 'failed';
};

export type ComposerProps = { label: string; placeholder?: string; onSend: (text: string) => void; /** Controls before the text: attach, emoji. */ start?: ReactNode; className?: string };

export type Comment = { id: string; author: string; time: string; text: ReactNode; replies?: Comment[] };

export type CommentThreadProps = {
  label: string;
  comments: Comment[];
  /** With it each comment can be answered. */
  onReply?: (commentId: string, text: string) => void;
  className?: string;
};
```

## Timeline

Source: [`kit/src/components/Timeline.tsx`](../../kit/src/components/Timeline.tsx)

| Component | What it is |
| --- | --- |
| `Timeline` | What happened to one thing, in order. |

```ts
export function Timeline({ items, label, className }: { items: TimelineItem[]; label: string; className?: string })
```

```ts
export type TimelineItem = {
  id: string;
  title: ReactNode;
  /** When it happened, already written out. */
  time?: string;
  icon?: IconName;
  tone?: 'neutral' | 'accent' | 'positive' | 'warning' | 'danger';
  /** Has not happened yet. */
  pending?: boolean;
  children?: ReactNode;
};
```

## Toast

Source: [`kit/src/components/Toast.tsx`](../../kit/src/components/Toast.tsx)

| Component | What it is |
| --- | --- |
| `ToastProvider` | Holds the short messages that confirm what someone just did. Put it once, around the app. |

```ts
export function useToast(): ToastContext
```

```ts
export type ToastTone = 'neutral' | 'positive' | 'warning' | 'danger';

export type ToastOptions = {
  title: ReactNode;
  description?: ReactNode;
  tone?: ToastTone;
  icon?: IconName;
  /** One thing to do about it: undo, view. It closes the toast. */
  action?: { label: string; onClick: () => void };
  /** How long it stays, in ms; 0 keeps it until it is closed. */
  duration?: number;
};

export type ToastProviderProps = { children: ReactNode; /** The most toasts at once; the oldest makes way, but not while the pointer or the focus is on the toasts. */ max?: number };
```

## Toggle

Source: [`kit/src/components/Toggle.tsx`](../../kit/src/components/Toggle.tsx)

| Component | What it is |
| --- | --- |
| `Toggle` | A button that stays pressed or lifts again. It wears `aria-pressed`, takes its pressed fill from the soft Button, and works controlled or on its own. |
| `ToggleGroup` | A set of toggles where any number can be pressed. It is a group, with one Tab stop and Left, Right, Home and End moving between the enabled toggles; disabled ones are skipped. |

```ts
export type ToggleProps = {
  /** Whether the toggle is pressed, when the parent owns it. */
  pressed?: boolean;
  defaultPressed?: boolean;
  onChange?: (pressed: boolean) => void;
  icon?: IconName;
  /** The visible label. Leave it out with `icon` for an icon-only toggle and give `label` instead. */
  children?: ReactNode;
  /** The accessible name and hover title of an icon-only toggle. */
  label?: string;
  size?: ButtonSize;
  disabled?: boolean;
  /** Tab stop of the toggle inside a roving group; usually left to the group. */
  tabIndex?: number;
  className?: string;
};

export type ToggleGroupItem<T extends string = string> = {
  value: T;
  label: string;
  icon?: IconName;
  /** Shows only the icon; `label` stays its accessible name. */
  iconOnly?: boolean;
  disabled?: boolean;
};

export type ToggleGroupProps<T extends string = string> = {
  /** The accessible name of the group. */
  label: string;
  items: Array<ToggleGroupItem<T>>;
  value?: T[];
  defaultValue?: T[];
  onChange?: (value: T[]) => void;
  size?: ButtonSize;
  className?: string;
};
```

## Toolbar

Source: [`kit/src/components/Toolbar.tsx`](../../kit/src/components/Toolbar.tsx)

| Component | What it is |
| --- | --- |
| `Toolbar` | A bar of actions with one roving Tab stop over its controls; a text field inside keeps its own Tab stop and its keys. Left, Right, Home and End move over the enabled controls, found in the DOM when a key is pressed so any kit control can sit in the bar, including the items of a nested roving group. |
| `ToolbarSeparator` | A vertical hairline between groups of toolbar controls. |

```ts
export function ToolbarSeparator({ className }: { className?: string })
```

```ts
export type ToolbarProps = {
  /** The accessible name of the toolbar. */
  label: string;
  children: ReactNode;
  className?: string;
};
```

## Tooltip

Source: [`kit/src/components/Tooltip.tsx`](../../kit/src/components/Tooltip.tsx)

| Component | What it is |
| --- | --- |
| `Tooltip` | A short text that explains a control, shown on hover and on keyboard focus. |

```ts
type TargetProps = {
  ref?: Ref<HTMLElement>;
  onPointerEnter?: (event: PointerEvent<HTMLElement>) => void;
  onPointerLeave?: (event: PointerEvent<HTMLElement>) => void;
  onPointerDown?: (event: PointerEvent<HTMLElement>) => void;
  onFocus?: (event: FocusEvent<HTMLElement>) => void;
  onBlur?: (event: FocusEvent<HTMLElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void;
  'aria-describedby'?: string;
};

export type TooltipProps = {
  /** The text of the tooltip. Nothing is shown for an empty label. */
  label: ReactNode;
  placement?: Placement;
  /** How long the pointer rests before the tooltip shows, in ms. Focus shows it at once. */
  delay?: number;
  /** The element the tooltip describes; it must pass its ref to a DOM element. */
  children: ReactElement<TargetProps & Record<string, unknown>>;
};
```

## Tour

Source: [`kit/src/components/Tour.tsx`](../../kit/src/components/Tour.tsx)

| Component | What it is |
| --- | --- |
| `Tour` | A short guided tour: a floating panel beside the target of the current step, with the rest of the page dimmed around a lit opening over that target. Missing targets are passed over; an empty tour closes at once. |

```ts
export type TourTarget = string | RefObject<HTMLElement | null>;

export type TourStep = {
  /** A selector or a ref to the element this step points at. A step whose target is not on the page is passed over. */
  target: TourTarget;
  title: string;
  text: string;
  placement?: Placement;
};

export type TourCloseReason = 'done' | 'skip';

export type TourProps = {
  steps: TourStep[];
  /** Whether the tour is showing. */
  open: boolean;
  /** Called with `done` after the last step, or with `skip` from Skip, Escape or a press outside. */
  onClose: (reason: TourCloseReason) => void;
  /** The current step, for controlled use. */
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  className?: string;
};
```

## Tree

Source: [`kit/src/components/Tree.tsx`](../../kit/src/components/Tree.tsx)

| Component | What it is |
| --- | --- |
| `Tree` | Things inside things. Right opens and goes in, Left closes and goes out, Up and Down walk the open rows. |

```ts
export type TreeNode = {
  id: string;
  label: string;
  icon?: IconName;
  end?: ReactNode;
  /** With a list, empty or not, the node can be opened. */
  children?: TreeNode[];
};

export type TreeProps = {
  label: string;
  nodes: TreeNode[];
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (ids: string[]) => void;
  selected?: string | null;
  defaultSelected?: string | null;
  onSelect?: (id: string | null) => void;
  className?: string;
};
```

## WaveBars

Source: [`kit/src/components/WaveBars.tsx`](../../kit/src/components/WaveBars.tsx)

| Component | What it is |
| --- | --- |
| `WaveBars` | The shape of a recording. The part that was played is in the accent colour. |

```ts
export type WaveBarsProps = {
  label: string;
  /** Loudness over time, 0 to 1. */
  levels: number[];
  /** How much was played, 0 to 1. */
  progress?: number;
  /** With it a press or the arrow keys choose the place to play from. */
  onSeek?: (progress: number) => void;
  className?: string;
};
```
