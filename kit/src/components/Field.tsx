import { createContext, useContext, useId, useMemo, type HTMLAttributes, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { length } from '../lib/length';
import { Icon } from './Icon';
import './input.css';

type FieldContextValue = {
  /** Nothing for a group: its controls each keep an id of their own. */
  id?: string;
  labelId: string;
  describedBy?: string;
  invalid: boolean;
  required: boolean;
  disabled: boolean;
};

const FieldContext = createContext<FieldContextValue | null>(null);

export type FieldControlProps = {
  id?: string;
  'aria-describedby'?: string;
  'aria-labelledby'?: string;
  invalid?: boolean;
  required?: boolean;
  disabled?: boolean;
};

/**
 * What a control takes from the Field around it: its id, the texts that describe it and its state.
 * A control's own props win over the Field.
 */
export function useFieldControl(own: FieldControlProps = {}) {
  const field = useContext(FieldContext);
  const invalid = own.invalid ?? field?.invalid ?? false;
  const describedBy = [own['aria-describedby'], field?.describedBy].filter(Boolean).join(' ') || undefined;
  return {
    id: own.id ?? field?.id,
    labelId: field?.labelId,
    describedBy,
    invalid,
    required: own.required ?? field?.required ?? false,
    disabled: own.disabled ?? field?.disabled ?? false,
  };
}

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

/** A label, a control, a hint and an error, wired together for assistive technology. */
export function Field({ label, hint, error, required = false, optional = false, disabled = false, htmlFor, labelEnd, group = false, layout = 'vertical', className, children, ...rest }: FieldProps) {
  const auto = useId();
  const id = htmlFor ?? `${auto}-control`;
  const labelId = `${auto}-label`;
  const hintId = hint ? `${auto}-hint` : undefined;
  const errorId = error ? `${auto}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;
  const value = useMemo(
    () => ({ id: group ? undefined : id, labelId, describedBy, invalid: Boolean(error), required, disabled }),
    [id, group, labelId, describedBy, error, required, disabled],
  );
  // A label reaches a form element by itself. A control of several buttons has the id on its box instead,
  // and the click goes on to the button that holds its Tab stop.
  const focusInside = () => document.getElementById(id)?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
  const marks = (
    <>
      {required ? (
        <span className="ui-field-required" aria-hidden="true">
          *
        </span>
      ) : null}
      {optional ? <span className="ui-field-optional">Optional</span> : null}
    </>
  );
  return (
    <FieldContext.Provider value={value}>
      <div
        {...rest}
        className={cx('ui-field', className)}
        data-layout={layout}
        data-invalid={error ? '' : undefined}
        data-disabled={disabled ? '' : undefined}
        role={group ? 'group' : undefined}
        aria-labelledby={group ? labelId : undefined}
        aria-describedby={group ? describedBy : undefined}
      >
        <div className="ui-field-head">
          {group ? (
            <span className="ui-field-label" id={labelId}>
              {label}
              {marks}
            </span>
          ) : (
            <label className="ui-field-label" id={labelId} htmlFor={id} onClick={focusInside}>
              {label}
              {marks}
            </label>
          )}
          {labelEnd ? <span className="ui-field-label-end">{labelEnd}</span> : null}
        </div>
        <div className="ui-field-body">
          {children}
          {error ? (
            <p className="ui-field-error" id={errorId}>
              <Icon name="alert" />
              <span>{error}</span>
            </p>
          ) : null}
          {hint ? (
            <p className="ui-field-hint" id={hintId}>
              {hint}
            </p>
          ) : null}
        </div>
      </div>
    </FieldContext.Provider>
  );
}

export type FormSectionProps = Omit<HTMLAttributes<HTMLElement>, 'title'> & {
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
};

/** A titled group of fields: the title and its note on one side, the fields on the other. */
export function FormSection({ title, description, className, children, ...rest }: FormSectionProps) {
  const id = useId();
  return (
    <section {...rest} className={cx('ui-form-section', className)} aria-labelledby={id}>
      <div className="ui-form-section-head">
        <h3 className="ui-form-section-title" id={id}>
          {title}
        </h3>
        {description ? <p className="ui-form-section-note">{description}</p> : null}
      </div>
      <div className="ui-form-section-body">{children}</div>
    </section>
  );
}

export type FormRowProps = HTMLAttributes<HTMLDivElement> & {
  /** The narrowest a field gets before the row wraps: a number is px and grows with the text on very large screens and TVs, a string is CSS. */
  minWidth?: number | string;
};

/** Fields side by side; they wrap when they would get narrower than `minWidth`. */
export function FormRow({ minWidth = 200, className, style, children, ...rest }: FormRowProps) {
  return (
    <div {...rest} className={cx('ui-form-row', className)} style={{ ...style, ['--_min' as string]: length(minWidth) }}>
      {children}
    </div>
  );
}

export type FormActionsProps = HTMLAttributes<HTMLDivElement> & {
  align?: 'start' | 'end' | 'between';
  /** Stays at the bottom of the scrolling area. */
  sticky?: boolean;
};

/** The buttons that end a form. */
export function FormActions({ align = 'end', sticky = false, className, children, ...rest }: FormActionsProps) {
  return (
    <div {...rest} className={cx('ui-form-actions', className)} data-align={align} data-sticky={sticky ? '' : undefined}>
      {children}
    </div>
  );
}
