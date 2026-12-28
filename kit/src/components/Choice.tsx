import {
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { cx } from '../lib/cx';
import { rovingKey } from '../lib/roving';
import { useControllable } from '../lib/useControllable';
import { useFieldControl } from './Field';
import { Icon, type IconName } from './Icon';
import './choice.css';

type NativeInput = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange' | 'checked' | 'defaultChecked' | 'size'>;

/** The tick, the dash of "some of them", or the dot of a radio. */
function Mark({ shape }: { shape: 'square' | 'round' }) {
  return (
    <span className="ui-check-box" data-shape={shape} aria-hidden="true">
      {shape === 'round' ? (
        <span className="ui-check-dot" />
      ) : (
        <svg viewBox="0 0 20 20" focusable="false">
          <path className="ui-check-mark" d="M4.5 10.4 8.4 14.2 15.5 5.8" />
          <path className="ui-check-dash" d="M5 10h10" />
        </svg>
      )}
    </span>
  );
}

function ChoiceText({ label, description, labelId, descriptionId }: { label?: ReactNode; description?: ReactNode; labelId?: string; descriptionId?: string }) {
  if (label === undefined && description === undefined) return null;
  return (
    <span className="ui-check-text">
      {label !== undefined ? (
        <span className="ui-check-label" id={labelId}>
          {label}
        </span>
      ) : null}
      {description !== undefined ? (
        <span className="ui-check-description" id={descriptionId}>
          {description}
        </span>
      ) : null}
    </span>
  );
}

/* ===== Checkbox ===== */

type CheckboxGroupContextValue = { value: string[]; toggle: (value: string) => void; name?: string; disabled: boolean };
const CheckboxGroupContext = createContext<CheckboxGroupContextValue | null>(null);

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

/** A box to tick. Inside a CheckboxGroup it takes its state from the group, by `value`. */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { checked, defaultChecked, onChange, indeterminate = false, label, description, invalid, className, style, disabled, value, name, ...rest },
  ref,
) {
  const group = useContext(CheckboxGroupContext);
  const field = useFieldControl({ invalid, disabled, 'aria-describedby': rest['aria-describedby'] });
  const inGroup = group !== null && typeof value === 'string';
  const [own, setOwn] = useControllable(inGroup ? group.value.includes(value) : checked, defaultChecked ?? false, inGroup ? () => group.toggle(value) : onChange);
  const control = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => control.current as HTMLInputElement);
  useEffect(() => {
    if (control.current) control.current.indeterminate = indeterminate;
  }, [indeterminate]);
  const off = Boolean(disabled ?? (inGroup ? group.disabled : field.disabled));
  return (
    <label className={cx('ui-check', className)} style={style} data-disabled={off ? '' : undefined} data-invalid={field.invalid ? '' : undefined}>
      <span className="ui-check-control">
        <input
          {...rest}
          ref={control}
          className="ui-check-input"
          type="checkbox"
          name={name ?? (inGroup ? group.name : undefined)}
          value={value}
          checked={own}
          disabled={off}
          aria-checked={indeterminate ? 'mixed' : undefined}
          aria-invalid={field.invalid || undefined}
          aria-describedby={inGroup ? rest['aria-describedby'] : field.describedBy}
          onChange={(event) => setOwn(event.target.checked)}
        />
        <Mark shape="square" />
      </span>
      <ChoiceText label={label} description={description} />
    </label>
  );
});

export type ChoiceGroupLayout = { orientation?: 'vertical' | 'horizontal' };

export type CheckboxGroupProps = Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> &
  ChoiceGroupLayout & {
    value?: string[];
    defaultValue?: string[];
    onChange?: (value: string[]) => void;
    name?: string;
    disabled?: boolean;
  };

/** Checkboxes that share one list of chosen values. Put it in a `<Field group>` to give it a label; it is disabled with the field. */
export function CheckboxGroup({ value, defaultValue, onChange, name, disabled, orientation = 'vertical', className, children, ...rest }: CheckboxGroupProps) {
  const field = useFieldControl({ disabled });
  const [current, setCurrent] = useControllable(value, defaultValue ?? [], onChange);
  const context = useMemo(
    () => ({
      value: current,
      name,
      disabled: field.disabled,
      toggle: (item: string) => setCurrent(current.includes(item) ? current.filter((entry) => entry !== item) : [...current, item]),
    }),
    [current, name, field.disabled, setCurrent],
  );
  return (
    <CheckboxGroupContext.Provider value={context}>
      <div {...rest} className={cx('ui-choice-group', className)} data-orientation={orientation}>
        {children}
      </div>
    </CheckboxGroupContext.Provider>
  );
}

/* ===== Radio ===== */

type RadioGroupContextValue = { value: string | null; select: (value: string) => void; name: string; disabled: boolean; invalid: boolean };
const RadioGroupContext = createContext<RadioGroupContextValue | null>(null);

export type RadioProps = Omit<NativeInput, 'value'> & {
  value: string;
  label?: ReactNode;
  description?: ReactNode;
};

/** One option of a RadioGroup. */
export const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio({ value, label, description, className, style, disabled, ...rest }, ref) {
  const group = useContext(RadioGroupContext);
  const off = Boolean(disabled ?? group?.disabled);
  return (
    <label className={cx('ui-check', className)} style={style} data-disabled={off ? '' : undefined} data-invalid={group?.invalid ? '' : undefined}>
      <span className="ui-check-control">
        <input
          {...rest}
          ref={ref}
          className="ui-check-input"
          type="radio"
          name={group?.name}
          value={value}
          checked={group ? group.value === value : undefined}
          disabled={off}
          onChange={() => group?.select(value)}
        />
        <Mark shape="round" />
      </span>
      <ChoiceText label={label} description={description} />
    </label>
  );
});

export type RadioGroupProps = Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> &
  ChoiceGroupLayout & {
    value?: string | null;
    defaultValue?: string | null;
    onChange?: (value: string) => void;
    name?: string;
    disabled?: boolean;
    invalid?: boolean;
  };

/**
 * Options of which one is chosen. Arrow keys move to the next enabled option and choose it, wrapping at the
 * ends. Inside a `<Field group>` it takes its label and its error from the field.
 */
export function RadioGroup({ value, defaultValue, onChange, name, disabled, invalid, orientation = 'vertical', className, children, onKeyDown, ...rest }: RadioGroupProps) {
  const auto = useId();
  const field = useFieldControl({ invalid, disabled });
  const [current, setCurrent] = useControllable<string | null>(value, defaultValue ?? null, onChange as ((next: string | null) => void) | undefined);
  const context = useMemo(
    () => ({ value: current, select: (next: string) => setCurrent(next), name: name ?? auto, disabled: field.disabled, invalid: field.invalid }),
    [current, setCurrent, name, auto, field.disabled, field.invalid],
  );
  const handleKey = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const inputs = Array.from(event.currentTarget.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
    const index = inputs.indexOf(event.target as HTMLInputElement);
    if (index < 0) return;
    const next = rovingKey(event.key, { count: inputs.length, index, orientation: 'both', isDisabled: (at) => Boolean(inputs[at]?.disabled) });
    if (next === null || next < 0) return;
    event.preventDefault();
    const target = inputs[next];
    if (!target) return;
    target.focus();
    setCurrent(target.value);
  };
  return (
    <RadioGroupContext.Provider value={context}>
      <div
        {...rest}
        className={cx('ui-choice-group', className)}
        role="radiogroup"
        aria-labelledby={rest['aria-labelledby'] ?? (rest['aria-label'] ? undefined : field.labelId)}
        aria-invalid={field.invalid || undefined}
        aria-orientation={orientation}
        data-orientation={orientation}
        onKeyDown={handleKey}
      >
        {children}
      </div>
    </RadioGroupContext.Provider>
  );
}

/* ===== Switch ===== */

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

/** An on/off setting that takes effect at once. */
export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(function Switch(
  { checked, defaultChecked, onChange, label, description, labelPosition = 'end', size = 'md', className, disabled, id, ...rest },
  ref,
) {
  const auto = useId();
  const labelId = label !== undefined ? `${auto}-label` : undefined;
  const descriptionId = description !== undefined ? `${auto}-description` : undefined;
  const field = useFieldControl({ id, disabled, 'aria-describedby': [rest['aria-describedby'], descriptionId].filter(Boolean).join(' ') || undefined });
  const [on, setOn] = useControllable(checked, defaultChecked ?? false, onChange);
  const control = (
    <button
      {...rest}
      ref={ref}
      id={field.id}
      type="button"
      role="switch"
      className={cx('ui-switch', label === undefined && description === undefined ? className : undefined)}
      data-size={size}
      aria-checked={on}
      aria-labelledby={rest['aria-labelledby'] ?? (rest['aria-label'] ? undefined : labelId)}
      aria-describedby={field.describedBy}
      disabled={field.disabled}
      onClick={(event) => {
        rest.onClick?.(event);
        if (!event.defaultPrevented) setOn(!on);
      }}
    >
      <span className="ui-switch-knob" />
    </button>
  );
  if (label === undefined && description === undefined) return control;
  return (
    <label className={cx('ui-check', 'ui-switch-row', className)} data-label={labelPosition} data-disabled={field.disabled ? '' : undefined}>
      {control}
      <ChoiceText label={label} description={description} labelId={labelId} descriptionId={descriptionId} />
    </label>
  );
});

/* ===== Choice card ===== */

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

/** A whole card as one option: a plan, a shipping method, a role. It is disabled and marked invalid by its group or its Field. */
export function ChoiceCard({ type = 'radio', value, title, description, icon, end, checked, defaultChecked, onChange, className, style, disabled, ...rest }: ChoiceCardProps) {
  const radios = useContext(RadioGroupContext);
  const boxes = useContext(CheckboxGroupContext);
  const fromGroup = type === 'radio' ? (radios ? radios.value === value : undefined) : boxes ? boxes.value.includes(value) : undefined;
  const [on, setOn] = useControllable(fromGroup ?? checked, defaultChecked ?? false, (next: boolean) => {
    if (type === 'radio' && radios) {
      if (next) radios.select(value);
    } else if (type === 'checkbox' && boxes) boxes.toggle(value);
    else onChange?.(next);
  });
  const field = useFieldControl({ 'aria-describedby': rest['aria-describedby'] });
  const group = type === 'radio' ? radios : boxes;
  const off = disabled ?? (group ?? field).disabled;
  const invalid = type === 'radio' && radios ? radios.invalid : field.invalid;
  return (
    <label className={cx('ui-choice-card', className)} style={style} data-checked={on ? '' : undefined} data-disabled={off ? '' : undefined} data-invalid={invalid ? '' : undefined}>
      <input
        {...rest}
        className="ui-check-input"
        type={type}
        name={type === 'radio' ? radios?.name : boxes?.name}
        value={value}
        checked={on}
        disabled={off}
        aria-invalid={rest['aria-invalid'] ?? (invalid || undefined)}
        aria-describedby={group ? rest['aria-describedby'] : field.describedBy}
        onChange={(event) => setOn(event.target.checked)}
      />
      {icon ? (
        <span className="ui-choice-card-icon" aria-hidden="true">
          <Icon name={icon} />
        </span>
      ) : null}
      <span className="ui-choice-card-text">
        <span className="ui-choice-card-title">{title}</span>
        {description ? <span className="ui-choice-card-description">{description}</span> : null}
      </span>
      {end ? <span className="ui-choice-card-end">{end}</span> : null}
      <Mark shape={type === 'radio' ? 'round' : 'square'} />
    </label>
  );
}
