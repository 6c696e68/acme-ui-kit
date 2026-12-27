// Calendar maths on local dates (no time zone conversion): every Date here is a day at 00:00 local time.

export const day = (year: number, month: number, date: number): Date => new Date(year, month, date);

export const startOfDay = (value: Date): Date => day(value.getFullYear(), value.getMonth(), value.getDate());

export const startOfMonth = (value: Date): Date => day(value.getFullYear(), value.getMonth(), 1);

export const daysInMonth = (year: number, month: number): number => new Date(year, month + 1, 0).getDate();

export const addDays = (value: Date, count: number): Date => day(value.getFullYear(), value.getMonth(), value.getDate() + count);

/** Moves by whole months; a day the target month does not have becomes its last day (Jan 31 + 1 = Feb 29 or 28). */
export function addMonths(value: Date, count: number): Date {
  const first = day(value.getFullYear(), value.getMonth() + count, 1);
  return day(first.getFullYear(), first.getMonth(), Math.min(value.getDate(), daysInMonth(first.getFullYear(), first.getMonth())));
}

export const isSameDay = (a: Date | null | undefined, b: Date | null | undefined): boolean =>
  !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const isSameMonth = (a: Date, b: Date): boolean => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();

export const compareDays = (a: Date, b: Date): number => startOfDay(a).getTime() - startOfDay(b).getTime();

/** Whether a day lies inside [min, max]; a missing bound is open. */
export const inRange = (value: Date, min?: Date | null, max?: Date | null): boolean =>
  (!min || compareDays(value, min) >= 0) && (!max || compareDays(value, max) <= 0);

/** The nearest day inside [min, max]. */
export function clampDate(value: Date, min?: Date | null, max?: Date | null): Date {
  if (min && compareDays(value, min) < 0) return startOfDay(min);
  if (max && compareDays(value, max) > 0) return startOfDay(max);
  return startOfDay(value);
}

/**
 * The six weeks a month view shows, each a row of seven days, starting on `weekStartsOn` (0 Sunday, 1 Monday).
 * Always six rows, so the calendar keeps its height from month to month.
 */
export function monthGrid(year: number, month: number, weekStartsOn = 1): Date[][] {
  const first = day(year, month, 1);
  const lead = (first.getDay() - weekStartsOn + 7) % 7;
  const start = addDays(first, -lead);
  return Array.from({ length: 6 }, (_, week) => Array.from({ length: 7 }, (_, weekday) => addDays(start, week * 7 + weekday)));
}

const two = (value: number) => String(value).padStart(2, '0');

/** YYYY-MM-DD in local time. */
export const toISODate = (value: Date): string => `${value.getFullYear()}-${two(value.getMonth() + 1)}-${two(value.getDate())}`;

/** Reads YYYY-MM-DD; null for anything else, including days that do not exist (2024-02-30). */
export function parseISODate(text: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
  if (!match) return null;
  const [year, month, date] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
  const value = day(year, month, date);
  return value.getFullYear() === year && value.getMonth() === month && value.getDate() === date ? value : null;
}

/** Two days in order, whichever was picked first. */
export const orderRange = (a: Date, b: Date): [Date, Date] => (compareDays(a, b) <= 0 ? [a, b] : [b, a]);

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;

/** Weekday names in the order the grid shows them. */
export const weekdayNames = (weekStartsOn = 1): string[] => Array.from({ length: 7 }, (_, i) => WEEKDAYS[(i + weekStartsOn) % 7] as string);
