import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { cx } from '../lib/cx';
import { useControllable } from '../lib/useControllable';
import { Button } from './Button';
import { Input } from './Input';
import './actions.css';

function errorText(reason: unknown): string {
  if (reason instanceof Error && reason.message) return reason.message;
  if (typeof reason === 'string' && reason) return reason;
  return 'Could not save.';
}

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

/**
 * Text that turns into a field in place. Enter saves, Escape puts the old text back, a message returned by
 * `onSave` (or a rejected promise) shows as the error under the open field, and the focus returns to the text
 * button once the field closes. A second Enter while saving is ignored.
 */
export function InlineEdit({ value, defaultValue, onSave, label, placeholder, disabled = false, className }: InlineEditProps) {
  const [saved, setSaved] = useControllable(value, defaultValue ?? '', undefined);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  const returnFocus = useRef(false);
  const alive = useRef(true);
  const view = useRef<HTMLButtonElement | HTMLAnchorElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const errorId = useId();

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (editing) {
      field.current?.focus({ preventScroll: true });
      field.current?.select();
    } else if (returnFocus.current) {
      returnFocus.current = false;
      view.current?.focus({ preventScroll: true });
    }
  }, [editing]);

  const start = () => {
    if (disabled) return;
    setDraft(saved);
    setError(null);
    setEditing(true);
  };

  const close = () => {
    const active = document.activeElement;
    returnFocus.current = field.current !== null && (field.current === active || field.current.contains(active));
    setEditing(false);
    setError(null);
  };

  const save = () => {
    if (busy.current || disabled) return;
    const next = draft;
    setError(null);
    let result: void | string | Promise<void | string>;
    try {
      result = onSave?.(next);
    } catch (reason) {
      setError(errorText(reason));
      return;
    }
    if (typeof result === 'string') {
      setError(result);
      return;
    }
    if (result && typeof (result as Promise<void | string>).then === 'function') {
      busy.current = true;
      setSaving(true);
      void Promise.resolve(result)
        .then((message) => {
          if (!alive.current) return;
          if (typeof message === 'string') setError(message);
          else {
            setSaved(next);
            close();
          }
        })
        .catch((reason: unknown) => {
          if (!alive.current) return;
          setError(errorText(reason));
        })
        .finally(() => {
          busy.current = false;
          if (alive.current) setSaving(false);
        });
      return;
    }
    setSaved(next);
    close();
  };

  const handleKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      save();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (!busy.current) close();
    }
  };

  const shown = saved === '' ? (placeholder ?? '') : saved;
  const viewLabel = shown === '' ? `Edit ${label}` : `Edit ${label}: ${shown}`;

  return (
    <div className={cx('ui-inline-edit', className)}>
      {editing ? (
        <div className="ui-inline-edit-field">
          <Input
            ref={field}
            aria-label={label}
            value={draft}
            onChange={(next) => {
              if (!saving) setDraft(next);
            }}
            onKeyDown={handleKey}
            placeholder={placeholder}
            readOnly={saving}
            invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            aria-busy={saving || undefined}
            autoComplete="off"
          />
          {error ? (
            <p className="ui-inline-edit-error" id={errorId} role="alert">
              {error}
            </p>
          ) : null}
        </div>
      ) : (
        <Button
          ref={view}
          className="ui-inline-edit-text"
          variant="ghost"
          icon="edit"
          disabled={disabled}
          aria-label={viewLabel}
          data-empty={saved === '' ? '' : undefined}
          onClick={start}
        >
          {shown}
        </Button>
      )}
    </div>
  );
}
