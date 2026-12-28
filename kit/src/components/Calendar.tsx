import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { cx } from '../lib/cx';
import { MONTHS, WEEKDAYS, addDays, addMonths, clampDate, compareDays, inRange, isSameDay, isSameMonth, monthGrid, orderRange, startOfDay, startOfMonth, toISODate } from '../lib/dates';
import { useControllable } from '../lib/useControllable';
import { Icon } from './Icon';
import './date.css';

export type DateRange = [Date | null, Date | null];

const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

/** "Friday, 14 March 2025": how a day is named to assistive technology. */
export const dayLabel = (value: Date): string => `${WEEKDAYS_LONG[value.getDay()]}, ${value.getDate()} ${MONTHS[value.getMonth()]} ${value.getFullYear()}`;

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

/**
 * A month of days. Arrows move by a day or a week, Home and End go to the ends of the week, PageUp and
 * PageDown move by a month (with Shift by a year); the view follows the focused day across months.
 */
export function Calendar({
  mode = 'single',
  value,
  defaultValue,
  onChange,
  range,
  defaultRange,
  onRangeChange,
  min,
  max,
  isDisabled,
  weekStartsOn = 1,
  months = 1,
  defaultMonth,
  today = new Date(),
  className,
  ...rest
}: CalendarProps) {
  const [picked, setPicked] = useControllable<Date | null>(value, defaultValue ?? null, onChange as ((next: Date | null) => void) | undefined);
  const [span, setSpan] = useControllable<DateRange>(range, defaultRange ?? [null, null], onRangeChange);
  const anchorDay = mode === 'single' ? picked : span[0];
  const [focus, setFocus] = useState(() => clampDate(anchorDay ?? defaultMonth ?? today, min, max));
  const [view, setView] = useState(() => startOfMonth(anchorDay ?? defaultMonth ?? today));
  const [hover, setHover] = useState<Date | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);
  const id = useId();

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    root.current?.querySelector<HTMLElement>(`[data-date="${toISODate(focus)}"]`)?.focus();
  }, [focus, view]);

  const off = (date: Date) => !inRange(date, min, max) || Boolean(isDisabled?.(date));
  const lastView = addMonths(view, months - 1);

  /** Puts the keyboard on `date` and brings its month into view. */
  const goTo = (date: Date, andFocus: boolean) => {
    const next = clampDate(date, min, max);
    moveFocus.current = andFocus;
    setFocus(next);
    if (compareDays(next, view) < 0) setView(startOfMonth(next));
    else if (compareDays(next, addDays(addMonths(lastView, 1), -1)) > 0) setView(addMonths(startOfMonth(next), -(months - 1)));
  };
  const turn = (count: number) => {
    setView(addMonths(view, count));
    setFocus(clampDate(addMonths(focus, count), min, max));
  };

  const pick = (date: Date) => {
    if (off(date)) return;
    setFocus(date);
    if (mode === 'single') {
      setPicked(date);
      return;
    }
    const [first, last] = span;
    setSpan(first && !last ? orderRange(first, date) : [date, null]);
    setHover(null);
  };

  const handleKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!(event.target as HTMLElement).hasAttribute('data-date')) return;
    const weekday = (focus.getDay() - weekStartsOn + 7) % 7;
    const moves: Record<string, Date> = {
      ArrowLeft: addDays(focus, -1),
      ArrowRight: addDays(focus, 1),
      ArrowUp: addDays(focus, -7),
      ArrowDown: addDays(focus, 7),
      Home: addDays(focus, -weekday),
      End: addDays(focus, 6 - weekday),
      PageUp: addMonths(focus, event.shiftKey ? -12 : -1),
      PageDown: addMonths(focus, event.shiftKey ? 12 : 1),
    };
    const next = moves[event.key];
    if (!next) return;
    event.preventDefault();
    goTo(next, true);
  };

  // While a range is half picked, the days up to the pointer preview it.
  const [first, last] = span;
  const previewEnd = mode === 'range' && first && !last ? hover : null;
  const [from, to] = mode === 'range' && first && (last ?? previewEnd) ? orderRange(first, (last ?? previewEnd) as Date) : [null, null];

  const atStart = min ? compareDays(addDays(view, -1), min) < 0 : false;
  const atEnd = max ? compareDays(addMonths(lastView, 1), max) > 0 : false;
  const names = Array.from({ length: 7 }, (_, index) => (index + weekStartsOn) % 7);

  return (
    <div ref={root} className={cx('ui-calendar', className)} role="group" aria-label={rest['aria-label'] ?? 'Calendar'} data-months={months} onKeyDown={handleKey} onPointerLeave={() => setHover(null)}>
      {Array.from({ length: months }, (_, offset) => {
        const month = addMonths(view, offset);
        const titleId = `${id}-title-${offset}`;
        return (
          <div className="ui-calendar-month" key={offset}>
            <div className="ui-calendar-head">
              {offset === 0 ? (
                <button type="button" className="ui-calendar-nav" aria-label="Previous month" disabled={atStart} onClick={() => turn(-1)}>
                  <Icon name="chevron-left" />
                </button>
              ) : (
                <span className="ui-calendar-nav" aria-hidden="true" />
              )}
              <span className="ui-calendar-title" id={titleId} aria-live="polite">
                {MONTHS[month.getMonth()]} {month.getFullYear()}
              </span>
              {offset === months - 1 ? (
                <button type="button" className="ui-calendar-nav" aria-label="Next month" disabled={atEnd} onClick={() => turn(1)}>
                  <Icon name="chevron" />
                </button>
              ) : (
                <span className="ui-calendar-nav" aria-hidden="true" />
              )}
            </div>
            <div className="ui-calendar-grid" role="grid" aria-labelledby={titleId}>
              <div className="ui-calendar-week" role="row">
                {names.map((weekday) => (
                  <span key={weekday} className="ui-calendar-weekday" role="columnheader" aria-label={WEEKDAYS_LONG[weekday]}>
                    {(WEEKDAYS[weekday] as string).slice(0, 2)}
                  </span>
                ))}
              </div>
              {/* Always six weeks, so the height stays; one without days of this month only holds its place. */}
              {monthGrid(month.getFullYear(), month.getMonth(), weekStartsOn).map((week, row) => (
                <div className="ui-calendar-week" role={week.some((date) => isSameMonth(date, month)) ? 'row' : undefined} key={row}>
                  {week.map((date) => {
                    if (!isSameMonth(date, month)) return <span key={date.getTime()} className="ui-calendar-blank" role="gridcell" aria-hidden="true" />;
                    const disabled = off(date);
                    const chosen = mode === 'single' ? isSameDay(date, picked) : isSameDay(date, first) || isSameDay(date, last);
                    const between = from && to ? compareDays(date, from) >= 0 && compareDays(date, to) <= 0 : false;
                    return (
                      <button
                        key={date.getTime()}
                        type="button"
                        role="gridcell"
                        className="ui-calendar-day"
                        data-date={toISODate(date)}
                        data-today={isSameDay(date, today) ? '' : undefined}
                        data-in-range={between ? '' : undefined}
                        data-range-start={between && from && isSameDay(date, from) ? '' : undefined}
                        data-range-end={between && to && isSameDay(date, to) ? '' : undefined}
                        data-autofocus={isSameDay(date, focus) ? '' : undefined}
                        aria-label={dayLabel(date)}
                        aria-selected={chosen}
                        aria-disabled={disabled || undefined}
                        aria-current={isSameDay(date, today) ? 'date' : undefined}
                        tabIndex={isSameDay(date, focus) ? 0 : -1}
                        onClick={() => pick(date)}
                        onPointerEnter={() => {
                          if (mode === 'range' && first && !last) setHover(startOfDay(date));
                        }}
                      >
                        {date.getDate()}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
