import { Fragment, useRef, type ClipboardEvent, type HTMLAttributes, type KeyboardEvent } from 'react';
import { cx } from '../lib/cx';
import { useControllable } from '../lib/useControllable';
import { useFieldControl } from './Field';
import './slider.css';

export type OtpInputProps = Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> & {
  /** How many characters the code has. */
  length?: number;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Called with the code once every cell is filled. */
  onComplete?: (code: string) => void;
  /** Which characters a cell takes. */
  pattern?: 'digits' | 'alphanumeric';
  /** Puts a gap after every `groupSize` cells: 3 gives "123 456". */
  groupSize?: number;
  invalid?: boolean;
  disabled?: boolean;
};

const keep = (text: string, pattern: 'digits' | 'alphanumeric'): string => text.replace(pattern === 'digits' ? /\D/g : /[^0-9a-z]/gi, '');

/**
 * A code typed one character per cell. Typing moves on to the next cell, Backspace in an empty cell moves
 * back, and a pasted code fills the cells whatever spaces or dashes it came with.
 */
export function OtpInput({ length = 6, value, defaultValue, onChange, onComplete, pattern = 'digits', groupSize, invalid, disabled, className, ...rest }: OtpInputProps) {
  const field = useFieldControl({ invalid, disabled, 'aria-describedby': rest['aria-describedby'] });
  const [code, setCode] = useControllable(value, defaultValue ?? '', onChange);
  const root = useRef<HTMLDivElement>(null);
  const cells = Array.from({ length }, (_, index) => code[index] ?? '');
  const focus = (index: number) => {
    const node = root.current?.querySelectorAll<HTMLInputElement>('input')[Math.min(Math.max(index, 0), length - 1)];
    node?.focus();
    node?.select();
  };
  /** `ended`: the last cell was written. Typing over a full code is done there, not at the first character. */
  const commit = (next: string, ended = false) => {
    const clean = keep(next, pattern).slice(0, length);
    if (clean !== code) setCode(clean);
    if (clean.length === length && (ended || code.length < length)) onComplete?.(clean);
    return clean;
  };

  /** Writes `text` into the cells from `index` on. */
  const write = (index: number, text: string) => {
    const typed = keep(text, pattern);
    if (!typed) return;
    const at = Math.min(index, code.length);
    const clean = commit(code.slice(0, at) + typed + code.slice(at + typed.length), at + typed.length >= length);
    focus(Math.min(at + typed.length, clean.length === length ? length - 1 : clean.length));
  };

  const handleKey = (index: number) => (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace') {
      event.preventDefault();
      if (cells[index]) commit(code.slice(0, index) + code.slice(index + 1));
      else if (index > 0) {
        commit(code.slice(0, index - 1) + code.slice(index));
        focus(index - 1);
      }
    } else if (event.key === 'Delete') {
      event.preventDefault();
      commit(code.slice(0, index) + code.slice(index + 1));
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focus(index - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      focus(Math.min(index + 1, code.length));
    } else if (event.key === 'Home') {
      event.preventDefault();
      focus(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      focus(code.length);
    }
  };
  const handlePaste = (index: number) => (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = keep(event.clipboardData.getData('text'), pattern);
    // A whole code replaces what is there; a shorter text is written from the cell it was pasted in.
    if (pasted.length >= length) {
      commit(pasted, true);
      focus(length - 1);
    } else write(index, pasted);
  };

  return (
    <div
      {...rest}
      ref={root}
      className={cx('ui-otp', className)}
      role="group"
      aria-label={rest['aria-label']}
      aria-labelledby={rest['aria-labelledby'] ?? (rest['aria-label'] ? undefined : field.labelId)}
      data-invalid={field.invalid ? '' : undefined}
      data-disabled={field.disabled ? '' : undefined}
    >
      {cells.map((cell, index) => (
        <Fragment key={index}>
          {groupSize && index > 0 && index % groupSize === 0 ? <span className="ui-otp-gap" aria-hidden="true" /> : null}
          <span className="ui-otp-cell">
            <input
              className="ui-otp-input"
              type="text"
              inputMode={pattern === 'digits' ? 'numeric' : 'text'}
              autoComplete={index === 0 ? 'one-time-code' : 'off'}
              autoCapitalize="characters"
              maxLength={length}
              value={cell}
              aria-label={`Character ${index + 1} of ${length}`}
              aria-invalid={field.invalid || undefined}
              aria-describedby={index === 0 ? field.describedBy : undefined}
              disabled={field.disabled}
              // Not onChange: React keeps it back when the same character is typed over itself.
              onInput={(event) => write(index, event.currentTarget.value.replace(cell, '') || event.currentTarget.value)}
              onKeyDown={handleKey(index)}
              onPaste={handlePaste(index)}
              onFocus={(event) => event.target.select()}
            />
          </span>
        </Fragment>
      ))}
    </div>
  );
}
