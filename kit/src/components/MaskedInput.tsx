import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { applyMask, caretAfter, digitsOf, maskLength, parseMoney, passwordScore, writeMoney } from '../lib/mask';
import { useControllable } from '../lib/useControllable';
import { cx } from '../lib/cx';
import { Input, type InputProps } from './Input';
import './form.css';

export type MaskedInputProps = Omit<InputProps, 'type' | 'maxLength'> & {
  /** "#### #### #### ####": each # is a digit. The value holds the digits only. */
  mask: string;
};

/** Digits written in groups while they are typed: a card number, a date, an account. The caret stays where it was. */
export const MaskedInput = forwardRef<HTMLInputElement, MaskedInputProps>(function MaskedInput({ mask, value, defaultValue, onChange, inputMode = 'numeric', ...rest }, ref) {
  const [digits, setDigits] = useControllable(value, defaultValue ?? '', onChange);
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => input.current as HTMLInputElement);
  const caret = useRef<number | null>(null);
  const [, redraw] = useState(0);
  const shown = applyMask(digits, mask);
  useLayoutEffect(() => {
    if (caret.current === null || !input.current) return;
    const at = caretAfter(shown, caret.current);
    caret.current = null;
    if (document.activeElement === input.current) input.current.setSelectionRange(at, at);
  });
  return (
    <Input
      {...rest}
      ref={input}
      inputMode={inputMode}
      value={shown}
      onChange={(text) => {
        let next = digitsOf(text);
        let before = digitsOf(text.slice(0, input.current?.selectionStart ?? text.length)).length;
        // Only a space was deleted: take the digit before it, or the key would seem to do nothing.
        if (next === digits && text.length < shown.length && before > 0) {
          next = next.slice(0, before - 1) + next.slice(before);
          before--;
        }
        caret.current = before;
        setDigits(next.slice(0, maskLength(mask)));
        redraw((count) => count + 1);
      }}
    />
  );
});

export type MoneyInputProps = Omit<InputProps, 'type' | 'value' | 'defaultValue' | 'onChange' | 'prefix' | 'inputMode'> & {
  /** Integer minor units (cents); `null` while there is no amount. */
  value?: number | null;
  defaultValue?: number | null;
  onChange?: (value: number | null) => void;
  /** The sign before the amount. */
  sign?: string;
  /** Takes amounts below zero. */
  negative?: boolean;
};

/** An amount of money. It is typed freely and written out in full when the field is left. */
export const MoneyInput = forwardRef<HTMLInputElement, MoneyInputProps>(function MoneyInput({ value, defaultValue, onChange, sign = '$', negative = false, onBlur, className, ...rest }, ref) {
  const [amount, setAmount] = useControllable<number | null>(value, defaultValue ?? null, onChange);
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <Input
      placeholder="0.00"
      {...rest}
      ref={ref}
      className={cx('ui-money', className)}
      inputMode="decimal"
      prefix={sign}
      value={draft ?? (amount === null ? '' : writeMoney(amount))}
      onChange={(text) => {
        // What cannot become an amount is not taken: letters, a second point, a third decimal.
        if (!(negative ? /^-?[\d,\s]*\.?\d{0,2}$/ : /^[\d,\s]*\.?\d{0,2}$/).test(text)) return;
        const next = parseMoney(text);
        if (next === null && digitsOf(text) !== '') return;
        setDraft(text);
        setAmount(next);
      }}
      onBlur={(event) => {
        setDraft(null);
        onBlur?.(event);
      }}
    />
  );
});

const WORDS = ['', 'Easy to guess', 'Fair', 'Good', 'Strong'];

/** How strong a password is, while it is being chosen. Put it under the field. */
export function PasswordStrength({ value }: { value: string }) {
  const score = passwordScore(value);
  return (
    <div className="ui-strength" data-score={score}>
      <span className="ui-strength-bars" aria-hidden="true">
        {[1, 2, 3, 4].map((step) => (
          <i key={step} data-on={step <= score ? '' : undefined} />
        ))}
      </span>
      <span className="ui-strength-word" role="status">
        {WORDS[score]}
      </span>
    </div>
  );
}
