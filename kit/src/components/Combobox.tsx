import { forwardRef, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { foldText } from '../lib/format';
import { useControllable } from '../lib/useControllable';
import { useFieldControl } from './Field';
import { Icon } from './Icon';
import { Input, type InputProps } from './Input';
import { FloatingPanel } from './Popover';
import { VisuallyHidden } from './Primitives';
import { OptionList, optionId, optionKey, type Option } from './Select';
import { Tag } from './Tag';
import './select.css';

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

/**
 * A text field that filters a list of options. ArrowDown opens the list, Enter takes the active option,
 * Escape closes it and puts back the last choice.
 */
export const Combobox = forwardRef<HTMLInputElement, ComboboxProps>(function Combobox(
  { options, value, defaultValue, onChange, onQuery, emptyText = 'No results', loading = false, clearable = false, placeholder = 'Search', onKeyDown, onFocus, onBlur, disabled, readOnly, ...rest },
  ref,
) {
  const [selected, setSelected] = useControllable<string | null>(value, defaultValue ?? null, onChange);
  // What is being typed; null while the field just shows the choice.
  const [query, setQuery] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => input.current as HTMLInputElement);
  const frame = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    frame.current = input.current?.parentElement ?? null;
  });
  const listId = useId();
  const field = useFieldControl({ disabled });
  const locked = field.disabled || Boolean(readOnly);

  const chosen = options.find((option) => option.value === selected);
  const needle = foldText(query ?? '').trim();
  const visible = onQuery || query === null || needle === '' ? options : options.filter((option) => foldText(option.label).includes(needle));
  const firstEnabled = (list: Option[]) => list.findIndex((option) => !option.disabled);

  const close = () => {
    setOpen(false);
    setQuery(null);
    setActive(-1);
  };
  const choose = (option: Option) => {
    if (option.value !== selected) setSelected(option.value);
    close();
  };
  const type = (text: string) => {
    setQuery(text);
    onQuery?.(text);
    const next = onQuery || foldText(text).trim() === '' ? options : options.filter((option) => foldText(option.label).includes(foldText(text).trim()));
    setActive(firstEnabled(next));
    setOpen(true);
    if (text === '' && selected !== null && clearable) setSelected(null);
  };

  const handleKey = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || locked) return;
    const { key } = event;
    if (!open) {
      if (key === 'ArrowDown' || key === 'ArrowUp') {
        event.preventDefault();
        setActive(Math.max(visible.findIndex((option) => option.value === selected), firstEnabled(visible)));
        setOpen(true);
      }
      return;
    }
    const next = key === 'Home' || key === 'End' ? null : optionKey(key, visible, active);
    if (next !== null) {
      event.preventDefault();
      setActive(next);
    } else if (key === 'Enter') {
      event.preventDefault();
      const option = visible[active];
      if (option && !option.disabled) choose(option);
    } else if (key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (key === 'Tab') close();
  };

  return (
    <>
      <Input
        {...rest}
        ref={input}
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && active >= 0 ? optionId(listId, active) : undefined}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        value={query ?? chosen?.label ?? ''}
        onChange={type}
        onKeyDown={handleKey}
        onFocus={onFocus}
        onBlur={(event) => {
          close();
          onBlur?.(event);
        }}
        onClick={() => {
          if (!locked && !open) {
            setActive(Math.max(visible.findIndex((option) => option.value === selected), firstEnabled(visible)));
            setOpen(true);
          }
        }}
        end={
          clearable && selected !== null && !locked ? (
            <button
              type="button"
              className="ui-input-clear"
              aria-label="Clear"
              onClick={() => {
                setSelected(null);
                close();
                input.current?.focus();
              }}
            >
              <Icon name="close-circle" />
            </button>
          ) : (
            <Icon name="chevron-down" className="ui-select-arrow" />
          )
        }
      />
      <FloatingPanel open={open} anchor={frame} onDismiss={close} matchWidth offset={4} className="ui-listbox-panel" onMouseDown={(event) => event.preventDefault()}>
        <OptionList id={listId} options={visible} active={active} selected={selected === null ? [] : [selected]} emptyText={emptyText} loading={loading} onActive={setActive} onChoose={choose} />
      </FloatingPanel>
    </>
  );
});

/* ===== Tag input ===== */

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

const SEPARATORS = /[,;\n\t]+/;

/**
 * A field that collects short values as tags. Enter or a comma adds what was typed, Backspace in the empty
 * field removes the last tag, and pasted text is split at commas, semicolons and line breaks. The remove button
 * of a tag leaves with it and hands its focus to the field.
 */
export const TagInput = forwardRef<HTMLInputElement, TagInputProps>(function TagInput(
  { value, defaultValue, onChange, validate, max, placeholder = 'Add a tag', onReject, invalid, disabled, id, className, ...rest },
  ref,
) {
  const field = useFieldControl({ id, invalid, disabled, 'aria-describedby': rest['aria-describedby'] });
  const [tags, setTags] = useControllable(value, defaultValue ?? [], onChange);
  const [text, setText] = useState('');
  const [problem, setProblem] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => input.current as HTMLInputElement);
  const full = max !== undefined && tags.length >= max;

  /** Adds what it can from `raw` and reports the first refusal. Returns whether anything was added. */
  const add = (raw: string[]): boolean => {
    const next = [...tags];
    let refused = '';
    for (const part of raw) {
      const tag = part.trim();
      if (!tag) continue;
      let reason = '';
      if (max !== undefined && next.length >= max) reason = `no more than ${max} allowed`;
      else if (next.some((entry) => foldText(entry) === foldText(tag))) reason = 'already in the list';
      else {
        const verdict = validate ? validate(tag) : true;
        if (verdict !== true) reason = verdict;
      }
      if (reason) {
        onReject?.(tag, reason);
        if (!refused) refused = `“${tag}” was not added: ${reason}.`;
      } else next.push(tag);
    }
    setProblem(refused);
    if (next.length === tags.length) return false;
    setTags(next);
    return true;
  };

  const remove = (tag: string) => {
    // Only a focus that is here moves: a tap that leaves it elsewhere must not open the keyboard of a phone.
    if (input.current?.parentElement?.contains(document.activeElement)) input.current.focus();
    setTags(tags.filter((entry) => entry !== tag));
    setProblem('');
  };

  const handleKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      if (text.trim() === '') {
        if (event.key === ',') event.preventDefault();
        return;
      }
      event.preventDefault();
      if (add([text]) || text.trim() === '') setText('');
    } else if (event.key === 'Backspace' && text === '' && tags.length > 0) {
      event.preventDefault();
      setTags(tags.slice(0, -1));
      setProblem('');
    }
  };
  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData('text');
    if (!SEPARATORS.test(pasted)) return;
    event.preventDefault();
    add(pasted.split(SEPARATORS));
    setText('');
  };

  return (
    <div
      className={cx('ui-input', 'ui-tags', className)}
      data-invalid={field.invalid ? '' : undefined}
      data-disabled={field.disabled ? '' : undefined}
      data-refused={problem ? '' : undefined}
      onPointerDown={(event) => {
        if ((event.target as HTMLElement).closest('button, input')) return;
        event.preventDefault();
        input.current?.focus();
      }}
    >
      {tags.map((tag) => (
        <Tag key={tag} disabled={field.disabled} onRemove={() => remove(tag)}>
          {tag}
        </Tag>
      ))}
      <input
        ref={input}
        className="ui-input-control"
        id={field.id}
        type="text"
        value={text}
        placeholder={tags.length === 0 ? placeholder : full ? '' : undefined}
        aria-label={rest['aria-label']}
        aria-describedby={field.describedBy}
        aria-invalid={field.invalid || undefined}
        disabled={field.disabled}
        readOnly={full}
        autoComplete="off"
        enterKeyHint="done"
        onChange={(event) => {
          setText(event.target.value);
          if (problem) setProblem('');
        }}
        onKeyDown={handleKey}
        onPaste={handlePaste}
        onBlur={() => {
          if (text.trim() !== '' && add([text])) setText('');
        }}
      />
      <VisuallyHidden>
        <span role="status">{problem}</span>
      </VisuallyHidden>
    </div>
  );
});
