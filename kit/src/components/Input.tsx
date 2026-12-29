import {
  forwardRef,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';
import { cx } from '../lib/cx';
import { useControllable } from '../lib/useControllable';
import { useRootSize } from '../lib/useRootSize';
import { useFieldControl } from './Field';
import { Icon, type IconName } from './Icon';
import { Kbd, Spinner } from './Primitives';
import './input.css';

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

/** Sends a press on the padding or an affix of the field to its control. */
function focusControl(event: PointerEvent<HTMLElement>, control: HTMLElement | null) {
  const target = event.target as HTMLElement;
  if (!control || target === control || target.closest('button, a, input, textarea, select')) return;
  event.preventDefault();
  control.focus();
}

/** A one-line text field. */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { value, defaultValue, onChange, size = 'md', iconStart, iconEnd, prefix, suffix, clearable = false, invalid, end, className, style, id, required, disabled, readOnly, type = 'text', ...rest },
  ref,
) {
  const field = useFieldControl({ id, 'aria-describedby': rest['aria-describedby'], invalid, required, disabled });
  const [current, setCurrent] = useControllable(value, defaultValue ?? '', onChange);
  const control = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => control.current as HTMLInputElement);
  const canClear = clearable && current !== '' && !field.disabled && !readOnly;
  return (
    <div
      className={cx('ui-input', className)}
      style={style}
      data-size={size}
      data-invalid={field.invalid ? '' : undefined}
      data-disabled={field.disabled ? '' : undefined}
      data-readonly={readOnly ? '' : undefined}
      onPointerDown={(event) => focusControl(event, control.current)}
    >
      {iconStart ? <Icon name={iconStart} /> : null}
      {prefix ? <span className="ui-input-affix">{prefix}</span> : null}
      <input
        {...rest}
        ref={control}
        className="ui-input-control"
        id={field.id}
        type={type}
        value={current}
        required={field.required}
        disabled={field.disabled}
        readOnly={readOnly}
        aria-invalid={field.invalid || undefined}
        aria-describedby={field.describedBy}
        onChange={(event) => setCurrent(event.target.value)}
      />
      {canClear ? (
        <button
          type="button"
          className="ui-input-clear"
          aria-label="Clear"
          onClick={() => {
            setCurrent('');
            control.current?.focus();
          }}
        >
          <Icon name="close-circle" />
        </button>
      ) : null}
      {suffix ? <span className="ui-input-affix">{suffix}</span> : null}
      {iconEnd ? <Icon name={iconEnd} /> : null}
      {end}
    </div>
  );
});

export type PasswordInputProps = Omit<InputProps, 'type' | 'end' | 'clearable'>;

/** A password field with a button that shows what was typed. */
export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(function PasswordInput({ autoComplete = 'current-password', ...rest }, ref) {
  const { disabled } = useFieldControl({ disabled: rest.disabled });
  const [shown, setShown] = useState(false);
  return (
    <Input
      {...rest}
      ref={ref}
      type={shown ? 'text' : 'password'}
      autoComplete={autoComplete}
      spellCheck={false}
      end={
        <button type="button" className="ui-input-action" aria-label={shown ? 'Hide password' : 'Show password'} aria-pressed={shown} disabled={disabled} onClick={() => setShown(!shown)}>
          <Icon name={shown ? 'eye-off' : 'eye'} />
        </button>
      }
    />
  );
});

export type SearchInputProps = Omit<InputProps, 'type' | 'iconStart' | 'end'> & {
  /** Called with the text when Enter is pressed. */
  onSearch?: (query: string) => void;
  /** A key hint at the end of the empty field, "/" for instance. */
  shortcut?: string;
  /** Shows that results are on their way. */
  loading?: boolean;
};

/** A search field: a magnifier, a clear button, Enter to search, Escape to empty. */
export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(function SearchInput(
  { onSearch, shortcut, loading = false, value, defaultValue, onChange, placeholder = 'Search', onKeyDown, 'aria-label': label, ...rest },
  ref,
) {
  const [current, setCurrent] = useControllable(value, defaultValue ?? '', onChange);
  const handleKey = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.key === 'Enter') onSearch?.(current);
    if (event.key === 'Escape' && current !== '') {
      event.stopPropagation();
      setCurrent('');
    }
  };
  return (
    <Input
      {...rest}
      ref={ref}
      type="search"
      role="searchbox"
      value={current}
      onChange={setCurrent}
      placeholder={placeholder}
      aria-label={label ?? (rest.id || rest['aria-labelledby'] ? undefined : placeholder)}
      iconStart="search"
      clearable
      enterKeyHint="search"
      autoComplete="off"
      onKeyDown={handleKey}
      end={loading ? <Spinner size="sm" label="Searching" /> : shortcut && current === '' ? <span className="ui-input-shortcut" aria-hidden="true"><Kbd>{shortcut}</Kbd></span> : null}
    />
  );
});

/** How many decimals a step has: 0.25 -> 2. */
const decimals = (step: number): number => {
  const text = String(step);
  if (text.includes('e-')) return Number(text.split('e-')[1]);
  return text.includes('.') ? (text.split('.')[1]?.length ?? 0) : 0;
};

/** Rounds away the noise of binary fractions: 0.1 + 0.2 -> 0.3. */
export const roundTo = (value: number, places: number): number => Number(`${Math.round(Number(`${value}e${places}`))}e-${places}`);

export const clampNumber = (value: number, min = -Infinity, max = Infinity): number => Math.min(max, Math.max(min, value));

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

/**
 * A number field. Typing is free; on blur the text is read, clamped to `min`/`max` and reported, and text that
 * is not a number goes back to the last value. ArrowUp and ArrowDown step, with Shift ten steps at a time.
 */
export const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(function NumberInput(
  { value, defaultValue, onChange, min, max, step = 1, controls = true, onBlur, onKeyDown, disabled: off, readOnly, ...rest },
  ref,
) {
  const { disabled } = useFieldControl({ disabled: off });
  const [current, setCurrent] = useControllable<number | null>(value, defaultValue ?? null, onChange);
  const [draft, setDraft] = useState<string | null>(null);
  const places = Math.max(decimals(step), min === undefined ? 0 : decimals(min));
  const text = draft ?? (current === null ? '' : String(current));

  const commit = (raw: string) => {
    setDraft(null);
    const trimmed = raw.trim().replace(',', '.');
    if (trimmed === '') {
      if (current !== null) setCurrent(null);
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) return;
    const next = clampNumber(parsed, min, max);
    if (next !== current) setCurrent(next);
  };

  const stepBy = (steps: number) => {
    const from = draft !== null && Number.isFinite(Number(draft.replace(',', '.'))) && draft.trim() !== '' ? Number(draft.replace(',', '.')) : (current ?? (steps > 0 ? (min ?? 0) - step : (max ?? 0) + step));
    const next = clampNumber(roundTo(from + steps * step, places), min, max);
    setDraft(null);
    if (next !== current) setCurrent(next);
  };

  const locked = disabled || Boolean(readOnly);
  const atMin = current !== null && min !== undefined && current <= min;
  const atMax = current !== null && max !== undefined && current >= max;

  return (
    <Input
      {...rest}
      ref={ref}
      className={cx('ui-number', rest.className)}
      type="text"
      inputMode={places > 0 ? 'decimal' : 'numeric'}
      role="spinbutton"
      aria-valuenow={current ?? undefined}
      aria-valuemin={min}
      aria-valuemax={max}
      autoComplete="off"
      disabled={disabled}
      readOnly={readOnly}
      value={text}
      onChange={setDraft}
      onBlur={(event) => {
        if (draft !== null) commit(draft);
        onBlur?.(event);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || locked) return;
        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
          event.preventDefault();
          stepBy((event.key === 'ArrowUp' ? 1 : -1) * (event.shiftKey ? 10 : 1));
        } else if (event.key === 'Enter' && draft !== null) {
          commit(draft);
        }
      }}
      end={
        controls ? (
          <span className="ui-number-steps">
            <button type="button" className="ui-input-action" aria-label="Decrease" tabIndex={-1} disabled={locked || atMin} onClick={() => stepBy(-1)}>
              <Icon name="minus" />
            </button>
            <button type="button" className="ui-input-action" aria-label="Increase" tabIndex={-1} disabled={locked || atMax} onClick={() => stepBy(1)}>
              <Icon name="plus" />
            </button>
          </span>
        ) : null
      }
    />
  );
});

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

/** A text field of several lines. */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { value, defaultValue, onChange, autoGrow = false, showCount = false, invalid, maxLength, rows = 3, className, style, id, required, disabled, readOnly, ...rest },
  ref,
) {
  const field = useFieldControl({ id, 'aria-describedby': rest['aria-describedby'], invalid, required, disabled });
  const [current, setCurrent] = useControllable(value, defaultValue ?? '', onChange);
  const control = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => control.current as HTMLTextAreaElement);
  // Text in rem takes another height at another root size.
  const rootSize = useRootSize(autoGrow);
  useLayoutEffect(() => {
    const node = control.current;
    if (!autoGrow || !node) return undefined;
    const grow = () => {
      node.style.height = 'auto';
      node.style.height = `${node.scrollHeight}px`;
    };
    grow();
    // Its own text can reach the new size after the root has: the reduced motion rule gives it a short transition.
    // Every property gets that transition, so a change of theme would otherwise measure once for each.
    const settled = (event: TransitionEvent) => {
      if (event.propertyName === 'font-size') grow();
    };
    node.addEventListener('transitionend', settled);
    return () => node.removeEventListener('transitionend', settled);
  }, [autoGrow, current, rootSize]);
  return (
    <div
      className={cx('ui-textarea', className)}
      style={style}
      data-invalid={field.invalid ? '' : undefined}
      data-disabled={field.disabled ? '' : undefined}
      data-readonly={readOnly ? '' : undefined}
      data-grow={autoGrow ? '' : undefined}
      onPointerDown={(event) => focusControl(event, control.current)}
    >
      <textarea
        {...rest}
        ref={control}
        className="ui-textarea-control"
        id={field.id}
        rows={rows}
        maxLength={maxLength}
        value={current}
        required={field.required}
        disabled={field.disabled}
        readOnly={readOnly}
        aria-invalid={field.invalid || undefined}
        aria-describedby={field.describedBy}
        onChange={(event) => setCurrent(event.target.value)}
      />
      {showCount ? (
        <span className="ui-textarea-count" data-full={maxLength !== undefined && current.length >= maxLength ? '' : undefined} aria-hidden="true">
          {maxLength !== undefined ? `${current.length} / ${maxLength}` : current.length}
        </span>
      ) : null}
    </div>
  );
});
