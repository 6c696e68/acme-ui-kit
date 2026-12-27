import { useEffect, useRef, type FormHTMLAttributes, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import type { FormState } from '../lib/useForm';
import { focusables } from '../lib/useFocusTrap';
import { Alert } from './Alert';
import { useFieldControl } from './Field';
import { IconButton, Button } from './Button';
import './form.css';

export type FormProps<Values extends object> = Omit<FormHTMLAttributes<HTMLFormElement>, 'onSubmit' | 'noValidate'> & {
  form: FormState<Values>;
  /** What a submit does instead of sending: the next step of a longer form. */
  onAdvance?: () => void;
  children: ReactNode;
};

/** The first control that is marked as wrong, in the order of the page. */
function firstProblem(root: HTMLElement): HTMLElement | undefined {
  const marked = root.querySelector<HTMLElement>('.ui-field[data-invalid] .ui-field-body, [aria-invalid="true"]');
  if (!marked) return undefined;
  return marked.matches('input, select, textarea, button') ? marked : focusables(marked)[0];
}

/**
 * A form with the state of `useForm`. A refused submit moves the focus to the first problem, or shows above the
 * fields what is wrong with the whole form. The checks of the browser are off: the fields show their own errors.
 */
export function Form<Values extends object>({ form, onAdvance, children, className, ...rest }: FormProps<Values>) {
  const root = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (form.refusals > 0 && root.current) firstProblem(root.current)?.focus();
  }, [form.refusals]);
  return (
    <form
      {...rest}
      ref={root}
      className={cx('ui-form', className)}
      noValidate
      aria-busy={form.submitting || undefined}
      onSubmit={(event) => {
        event.preventDefault();
        // A dialog with a form can be drawn inside another form; its submit is not ours.
        event.stopPropagation();
        if (onAdvance) onAdvance();
        else void form.submit();
      }}
    >
      {form.message ? <Alert tone="danger">{form.message}</Alert> : null}
      {children}
    </form>
  );
}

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

/** A set of fields that can be added again and again: variants, phone numbers, guests. */
export function Repeater<Item>({ label, value: items, onChange, create, children, min = 0, max = Infinity }: RepeaterProps<Item>) {
  const { disabled } = useFieldControl();
  const root = useRef<HTMLDivElement>(null);
  const goTo = useRef<number | 'add' | null>(null);
  useEffect(() => {
    if (goTo.current === null || !root.current) return;
    const row = goTo.current === 'add' ? undefined : root.current.querySelectorAll<HTMLElement>('.ui-repeater-row')[goTo.current];
    goTo.current = null;
    (row ? focusables(row)[0] : root.current.querySelector<HTMLElement>('.ui-repeater-add'))?.focus();
  }, [items.length]);
  return (
    <div className="ui-repeater" ref={root}>
      {items.map((item, index) => (
        <div key={index} className="ui-repeater-row" role="group" aria-label={`${label} ${index + 1}`}>
          <div className="ui-repeater-fields">{children(item, (next) => onChange(items.map((entry, at) => (at === index ? next : entry))), index)}</div>
          <IconButton
            icon="trash"
            label={`Remove ${label.toLowerCase()} ${index + 1}`}
            disabled={disabled || items.length <= min}
            onClick={() => {
              goTo.current = items.length > 1 ? Math.max(0, index - 1) : 'add';
              onChange(items.filter((_, at) => at !== index));
            }}
          />
        </div>
      ))}
      <Button
        className="ui-repeater-add"
        icon="plus"
        size="sm"
        disabled={disabled || items.length >= max}
        onClick={() => {
          goTo.current = items.length;
          onChange([...items, create()]);
        }}
      >
        Add {label.toLowerCase()}
      </Button>
    </div>
  );
}
