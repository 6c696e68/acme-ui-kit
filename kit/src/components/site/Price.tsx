import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../../lib/cx';
import { formatCurrency } from '../../lib/format';
import { VisuallyHidden } from '../Primitives';
import './shop.css';

export type PriceProps = Omit<HTMLAttributes<HTMLSpanElement>, 'unknown'> & {
  /** The price in integer minor units (cents). */
  amount: number;
  /** The earlier price in integer minor units; shown struck through only when it is higher than `amount`. */
  was?: number;
  /** The unit after the amount: "per month", "each". */
  per?: ReactNode;
  /** Shows the word "From" before the amount. */
  from?: boolean;
  /** The currency code passed to formatCurrency. */
  currency?: string;
  /** The size of the amount. */
  size?: 'sm' | 'md' | 'lg';
  /** What to show when the amount is not a safe whole number or is negative. */
  unknown?: ReactNode;
  /** Shown instead of $0.00 when the amount is zero. Leave it out to show the formatted zero. */
  freeLabel?: ReactNode;
};

const isPrice = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

/** A price in integer minor units, with an optional old price, unit and "From" mark. */
export function Price({ amount, was, per, from = false, currency = 'USD', size = 'md', unknown, freeLabel, className, ...rest }: PriceProps) {
  if (!isPrice(amount)) {
    return (
      <span {...rest} className={cx('ui-price', className)} data-size={size}>
        <span className="ui-price-unknown">{unknown ?? 'Price on request'}</span>
      </span>
    );
  }
  const showWas = isPrice(was) && was > amount;
  const amountText = amount === 0 && freeLabel ? freeLabel : formatCurrency(amount === 0 ? 0 : amount, currency);
  const wasText = showWas ? formatCurrency(was, currency) : '';
  return (
    <span {...rest} className={cx('ui-price', className)} data-size={size}>
      {from ? (
        <>
          <span className="ui-price-from">From</span>{' '}
        </>
      ) : null}
      <span className="ui-price-amount">{amountText}</span>
      {showWas ? (
        <>
          {' '}
          <s className="ui-price-was">
            <VisuallyHidden>Was </VisuallyHidden>
            {wasText}
          </s>
        </>
      ) : null}
      {per ? (
        <>
          {' '}
          <span className="ui-price-per">{per}</span>
        </>
      ) : null}
    </span>
  );
}
