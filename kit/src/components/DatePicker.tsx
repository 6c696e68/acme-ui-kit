import { forwardRef, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { MONTHS, addDays, inRange, parseISODate, startOfDay, startOfMonth, toISODate } from '../lib/dates';
import { useControllable } from '../lib/useControllable';
import { useMediaQuery } from '../lib/useMediaQuery';
import { Calendar, type CalendarProps, type DateRange } from './Calendar';
import { useFieldControl } from './Field';
import { Icon } from './Icon';
import { Input, type InputProps, type InputSize } from './Input';
import { FloatingPanel } from './Popover';
import './date.css';
import './select.css';

type CalendarRules = Pick<CalendarProps, 'min' | 'max' | 'isDisabled' | 'weekStartsOn' | 'today'>;

export type DatePickerProps = Omit<InputProps, 'value' | 'defaultValue' | 'onChange' | 'type' | 'end' | 'min' | 'max'> &
  CalendarRules & {
    value?: Date | null;
    defaultValue?: Date | null;
    onChange?: (value: Date | null) => void;
  };

/**
 * A date typed as YYYY-MM-DD or picked from a calendar. What was typed is read when the field is left or on
 * Enter; a date that does not exist or is not allowed puts the last date back.
 */
export const DatePicker = forwardRef<HTMLInputElement, DatePickerProps>(function DatePicker(
  { value, defaultValue, onChange, min, max, isDisabled, weekStartsOn, today, placeholder = 'YYYY-MM-DD', onBlur, onKeyDown, disabled: off, readOnly, ...rest },
  ref,
) {
  const { disabled } = useFieldControl({ disabled: off });
  const [date, setDate] = useControllable<Date | null>(value, defaultValue ?? null, onChange);
  const [draft, setDraft] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => input.current as HTMLInputElement);
  const frame = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    frame.current = input.current?.parentElement ?? null;
    // Input owns the frame and hands its other props to the control, so the open state is set here.
    frame.current?.toggleAttribute('data-open', open);
  });
  const panelId = useId();
  const locked = disabled || Boolean(readOnly);

  const commit = (raw: string) => {
    setDraft(null);
    if (raw.trim() === '') {
      if (date !== null) setDate(null);
      return;
    }
    const parsed = parseISODate(raw);
    if (!parsed || !inRange(parsed, min, max) || isDisabled?.(parsed)) return;
    if (!date || parsed.getTime() !== startOfDay(date).getTime()) setDate(parsed);
  };

  return (
    <>
      <Input
        {...rest}
        ref={input}
        className={cx('ui-date', rest.className)}
        inputMode="numeric"
        autoComplete="off"
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        value={draft ?? (date ? toISODate(date) : '')}
        onChange={setDraft}
        onBlur={(event) => {
          if (draft !== null) commit(draft);
          onBlur?.(event);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          if (event.key === 'Enter' && draft !== null) commit(draft);
          if (event.key === 'ArrowDown' && event.altKey && !locked) {
            event.preventDefault();
            setOpen(true);
          }
        }}
        end={
          <button type="button" className="ui-input-action" aria-label="Choose date" aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? panelId : undefined} disabled={locked} onClick={() => setOpen(!open)}>
            <Icon name="calendar" />
          </button>
        }
      />
      <FloatingPanel open={open} anchor={frame} onDismiss={() => setOpen(false)} trapFocus id={panelId} role="dialog" aria-label="Choose date" className="ui-date-panel">
        <Calendar
          value={date}
          min={min}
          max={max}
          isDisabled={isDisabled}
          weekStartsOn={weekStartsOn}
          today={today}
          onChange={(next) => {
            setDraft(null);
            setDate(next);
            setOpen(false);
          }}
        />
      </FloatingPanel>
    </>
  );
});

/** "14 Mar 2025". */
export const shortDate = (value: Date): string => `${value.getDate()} ${(MONTHS[value.getMonth()] as string).slice(0, 3)} ${value.getFullYear()}`;

export type RangePreset = { label: string; range: (today: Date) => [Date, Date] };

/** The usual shortcuts of a report. */
export const RANGE_PRESETS: RangePreset[] = [
  { label: 'Today', range: (today) => [today, today] },
  { label: 'Last 7 days', range: (today) => [addDays(today, -6), today] },
  { label: 'Last 30 days', range: (today) => [addDays(today, -29), today] },
  { label: 'This month', range: (today) => [startOfMonth(today), today] },
];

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

/** A first and a last day, picked in a calendar of two months. Picking the second day closes the panel. */
export function DateRangePicker({ value, defaultValue, onChange, presets, placeholder = 'Choose dates', size = 'md', invalid, disabled, clearable = false, id, className, min, max, isDisabled, weekStartsOn, today = new Date(), ...rest }: DateRangePickerProps) {
  const field = useFieldControl({ id, invalid, disabled });
  const [range, setRange] = useControllable<DateRange>(value, defaultValue ?? [null, null], onChange);
  // The range being picked: it only becomes the value once it has both days.
  const [draft, setDraft] = useState<DateRange | null>(null);
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const narrow = useMediaQuery('(max-width: 640px)');
  const panelId = useId();
  const valueId = `${panelId}-value`;
  const [first, last] = range;
  const close = () => {
    setOpen(false);
    setDraft(null);
  };
  const apply = (next: DateRange) => {
    setRange(next);
    close();
    button.current?.focus({ preventScroll: true });
  };

  return (
    <>
      <button
        ref={button}
        type="button"
        id={field.id}
        className={cx('ui-input', 'ui-select', 'ui-date-range', className)}
        data-size={size}
        data-invalid={field.invalid ? '' : undefined}
        data-disabled={field.disabled ? '' : undefined}
        data-open={open ? '' : undefined}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={rest['aria-label']}
        aria-labelledby={rest['aria-label'] ? undefined : field.labelId ? `${field.labelId} ${valueId}` : undefined}
        aria-describedby={field.describedBy}
        aria-invalid={field.invalid || undefined}
        disabled={field.disabled}
        onClick={() => (open ? close() : setOpen(true))}
      >
        <Icon name="calendar" />
        {first && last ? (
          <span className="ui-select-value" id={valueId}>
            {shortDate(first)} – {shortDate(last)}
          </span>
        ) : (
          <span className="ui-select-placeholder" id={valueId}>
            {placeholder}
          </span>
        )}
      </button>
      <FloatingPanel open={open} anchor={button} onDismiss={close} trapFocus id={panelId} role="dialog" aria-label="Choose dates" className="ui-date-panel" data-presets={presets?.length ? '' : undefined}>
        {presets?.length ? (
          <div className="ui-date-presets" role="group" aria-label="Shortcuts">
            {presets.map((preset) => (
              <button key={preset.label} type="button" className="ui-date-preset" onClick={() => apply(preset.range(startOfDay(today)))}>
                {preset.label}
              </button>
            ))}
            {clearable && first ? (
              <button type="button" className="ui-date-preset" data-tone="muted" onClick={() => apply([null, null])}>
                Clear
              </button>
            ) : null}
          </div>
        ) : null}
        <Calendar
          mode="range"
          months={narrow ? 1 : 2}
          range={draft ?? range}
          min={min}
          max={max}
          isDisabled={isDisabled}
          weekStartsOn={weekStartsOn}
          today={today}
          onRangeChange={(next) => {
            if (next[0] && next[1]) apply(next);
            else setDraft(next);
          }}
        />
      </FloatingPanel>
    </>
  );
}

export type TimeInputProps = Omit<InputProps, 'type' | 'end' | 'clearable' | 'iconStart'> & {
  /** "HH:MM", 24 hours. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
};

/** A time of day. It is the time field of the platform in the frame of the kit: on a phone it opens the clock people know. */
export const TimeInput = forwardRef<HTMLInputElement, TimeInputProps>(function TimeInput(props, ref) {
  return <Input {...props} ref={ref} type="time" className={cx('ui-time', props.className)} iconStart="clock" />;
});
