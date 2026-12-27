import { forwardRef, useEffect, useId, useImperativeHandle, useRef, useState, type KeyboardEvent, type ReactNode, type SelectHTMLAttributes } from 'react';
import { cx } from '../lib/cx';
import { foldText } from '../lib/format';
import { edgeIndex, moveIndex } from '../lib/roving';
import { useControllable } from '../lib/useControllable';
import { useFieldControl } from './Field';
import { Icon, type IconName } from './Icon';
import type { InputSize } from './Input';
import { FloatingPanel } from './Popover';
import { Spinner } from './Primitives';
import './input.css';
import './select.css';

export type Option = {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
  icon?: IconName;
};

/* ===== Native select ===== */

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

/** The select of the platform in the frame of a field: the best choice on a phone and for long plain lists. */
export const NativeSelect = forwardRef<HTMLSelectElement, NativeSelectProps>(function NativeSelect(
  { options, value, defaultValue, onChange, placeholder, size = 'md', invalid, className, style, id, required, disabled, ...rest },
  ref,
) {
  const field = useFieldControl({ id, 'aria-describedby': rest['aria-describedby'], invalid, required, disabled });
  const [current, setCurrent] = useControllable(value, defaultValue ?? '', onChange);
  return (
    <div className={cx('ui-input', 'ui-native-select', className)} style={style} data-size={size} data-invalid={field.invalid ? '' : undefined} data-disabled={field.disabled ? '' : undefined}>
      <select
        {...rest}
        ref={ref}
        className="ui-input-control"
        id={field.id}
        value={current}
        required={field.required}
        disabled={field.disabled}
        aria-invalid={field.invalid || undefined}
        aria-describedby={field.describedBy}
        data-empty={current === '' ? '' : undefined}
        onChange={(event) => setCurrent(event.target.value)}
      >
        {placeholder !== undefined ? (
          <option value="" disabled>
            {placeholder}
          </option>
        ) : null}
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
      <Icon name="chevron-down" />
    </div>
  );
});

/* ===== Option list, shared by Select and Combobox ===== */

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

export const optionId = (listId: string, index: number): string => `${listId}-option-${index}`;

/** The options of a listbox. The focus stays on the control that owns it; `active` marks where the keyboard is. */
export function OptionList({ id, options, active, selected, multiple = false, emptyText, loading = false, labelledBy, onActive, onChoose }: OptionListProps) {
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (active < 0) return;
    const node = list.current?.querySelector<HTMLElement>(`#${CSS.escape(optionId(id, active))}`);
    node?.scrollIntoView?.({ block: 'nearest' });
  }, [id, active]);
  return (
    <div ref={list} id={id} role="listbox" className="ui-listbox" aria-labelledby={labelledBy} aria-multiselectable={multiple || undefined} aria-busy={loading || undefined}>
      {options.map((option, index) => {
        const chosen = selected.includes(option.value);
        return (
          <div
            key={option.value}
            id={optionId(id, index)}
            role="option"
            className="ui-option"
            aria-selected={chosen}
            aria-disabled={option.disabled || undefined}
            data-active={index === active ? '' : undefined}
            onPointerMove={() => {
              if (!option.disabled && index !== active) onActive(index);
            }}
            onClick={() => {
              if (!option.disabled) onChoose(option);
            }}
          >
            {option.icon ? <Icon name={option.icon} /> : null}
            <span className="ui-option-text">
              <span className="ui-option-label">{option.label}</span>
              {option.description ? <span className="ui-option-description">{option.description}</span> : null}
            </span>
            <Icon name="check" className="ui-option-check" />
          </div>
        );
      })}
      {loading ? (
        <div className="ui-listbox-note" role="presentation">
          <Spinner size="sm" /> Loading
        </div>
      ) : options.length === 0 ? (
        <div className="ui-listbox-note" role="presentation">
          {emptyText}
        </div>
      ) : null}
    </div>
  );
}

const isOff = (options: Option[]) => (index: number) => Boolean(options[index]?.disabled);

/** The index an arrow, Home or End leads to in a list of options; null when the key does not move. */
export function optionKey(key: string, options: Option[], active: number): number | null {
  const config = { count: options.length, isDisabled: isOff(options) };
  if (!options.length) return null;
  if (key === 'ArrowDown') return active < 0 ? edgeIndex('first', config) : moveIndex(active, 1, config);
  if (key === 'ArrowUp') return active < 0 ? edgeIndex('last', config) : moveIndex(active, -1, config);
  if (key === 'Home' || key === 'PageUp') return edgeIndex('first', config);
  if (key === 'End' || key === 'PageDown') return edgeIndex('last', config);
  return null;
}

/* ===== Select ===== */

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

const toList = (value: string | string[] | null | undefined): string[] | undefined => (value === undefined ? undefined : value === null ? [] : Array.isArray(value) ? value : [value]);

/**
 * A dropdown of options drawn by the kit. The focus stays on the button; arrows move through the open list,
 * Enter or Space chooses, Escape closes, and typing jumps to an option by the start of its label.
 */
export const Select = forwardRef<HTMLButtonElement, SelectProps>(function Select(props, ref) {
  const { options, placeholder = 'Select', size = 'md', invalid, disabled, required, id, name, emptyText = 'No options', className } = props;
  const field = useFieldControl({ id, invalid, disabled, required, 'aria-describedby': props['aria-describedby'] });
  const report = (next: string[]) => {
    if (props.multiple) props.onChange?.(next);
    else if (next[0] !== undefined) props.onChange?.(next[0]);
  };
  const [selected, setSelected] = useControllable<string[]>(toList(props.value), toList(props.defaultValue) ?? [], report);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const button = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => button.current as HTMLButtonElement);
  const listId = useId();
  const valueId = `${listId}-value`;
  const typed = useRef({ text: '', at: 0 });
  const chosen = options.filter((option) => selected.includes(option.value));

  const show = () => {
    if (field.disabled) return;
    const first = options.findIndex((option) => selected.includes(option.value) && !option.disabled);
    setActive(first >= 0 ? first : edgeIndex('first', { count: options.length, isDisabled: isOff(options) }));
    setOpen(true);
  };
  const choose = (option: Option) => {
    if (props.multiple) {
      setSelected(selected.includes(option.value) ? selected.filter((value) => value !== option.value) : [...selected, option.value]);
    } else {
      if (selected[0] !== option.value) setSelected([option.value]);
      setOpen(false);
    }
  };

  const handleKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (field.disabled) return;
    const { key } = event;
    if (!open) {
      if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter' || key === ' ') {
        event.preventDefault();
        show();
        return;
      }
    } else {
      const next = optionKey(key, options, active);
      if (next !== null) {
        event.preventDefault();
        setActive(next);
        return;
      }
      if (key === 'Enter' || key === ' ') {
        event.preventDefault();
        const option = options[active];
        if (option && !option.disabled) choose(option);
        return;
      }
      if (key === 'Tab') {
        setOpen(false);
        return;
      }
    }
    if (key.length === 1 && key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      // Typing: letters pressed within half a second spell the start of a label.
      const now = Date.now();
      typed.current = { text: now - typed.current.at > 500 ? key : typed.current.text + key, at: now };
      const needle = foldText(typed.current.text);
      const from = open ? active : options.findIndex((option) => option.value === selected[0]);
      const start = typed.current.text.length === 1 ? from + 1 : Math.max(from, 0);
      const order = options.map((_, index) => (start + index) % options.length);
      const match = order.find((index) => !options[index]?.disabled && foldText(options[index]?.label ?? '').startsWith(needle));
      if (match === undefined) return;
      event.preventDefault();
      const option = options[match];
      if (open || props.multiple) {
        setActive(match);
        if (!open) setOpen(true);
      } else if (option && selected[0] !== option.value) setSelected([option.value]);
    }
  };

  let shown: ReactNode = (
    <span className="ui-select-placeholder" id={valueId}>
      {placeholder}
    </span>
  );
  if (chosen.length === 1 || (chosen.length > 1 && !props.multiple)) {
    const [only] = chosen;
    shown = (
      <>
        {only?.icon ? <Icon name={only.icon} /> : null}
        <span className="ui-select-value" id={valueId}>
          {only?.label}
        </span>
      </>
    );
  } else if (chosen.length > 1) {
    shown = (
      <>
        <span className="ui-select-value" id={valueId}>
          {chosen.map((option) => option.label).join(', ')}
        </span>
        <span className="ui-select-count">{chosen.length}</span>
      </>
    );
  }

  return (
    <>
      <button
        ref={button}
        type="button"
        id={field.id}
        role="combobox"
        className={cx('ui-input', 'ui-select', className)}
        data-size={size}
        data-invalid={field.invalid ? '' : undefined}
        data-disabled={field.disabled ? '' : undefined}
        data-open={open ? '' : undefined}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && active >= 0 ? optionId(listId, active) : undefined}
        aria-label={props['aria-label']}
        aria-labelledby={props['aria-labelledby'] ?? (props['aria-label'] ? undefined : field.labelId ? `${field.labelId} ${valueId}` : valueId)}
        aria-describedby={field.describedBy}
        aria-invalid={field.invalid || undefined}
        aria-required={field.required || undefined}
        disabled={field.disabled}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={handleKey}
      >
        {shown}
        <Icon name="chevron-down" className="ui-select-arrow" />
      </button>
      {name ? <input type="hidden" name={name} value={selected.join(',')} /> : null}
      <FloatingPanel open={open} anchor={button} onDismiss={() => setOpen(false)} matchWidth offset={4} className="ui-listbox-panel" onMouseDown={(event) => event.preventDefault()}>
        <OptionList id={listId} options={options} active={active} selected={selected} multiple={props.multiple} emptyText={emptyText} labelledBy={field.labelId} onActive={setActive} onChoose={choose} />
      </FloatingPanel>
    </>
  );
});
