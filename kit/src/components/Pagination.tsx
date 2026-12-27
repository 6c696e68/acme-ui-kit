import { cx } from '../lib/cx';
import { formatNumber } from '../lib/format';
import { Icon } from './Icon';
import './nav.css';

export const GAP = '…';

/** The page numbers to draw: the first, the last, and `siblings` on each side of the current one. A gap never stands for a single page. */
export function pageRange(page: number, count: number, siblings = 1): Array<number | typeof GAP> {
  if (count < 1) return [];
  const span = siblings * 2;
  const start = Math.max(1, Math.min(page - siblings, count - span));
  const end = Math.min(count, Math.max(page + siblings, 1 + span));
  const middle = Array.from({ length: end - start + 1 }, (_, index) => start + index);
  const before = start <= 1 ? [] : start === 2 ? [1] : start === 3 ? [1, 2] : [1, GAP as typeof GAP];
  const after = end >= count ? [] : end === count - 1 ? [count] : end === count - 2 ? [count - 1, count] : [GAP as typeof GAP, count];
  return [...before, ...middle, ...after];
}

export type PaginationProps = {
  /** From 1. */
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  siblings?: number;
  /** Only the arrows and "3 of 12", for a narrow place. */
  compact?: boolean;
  label?: string;
  className?: string;
};

/** Moves through the pages of a list. */
export function Pagination({ page, pageCount, onChange, siblings = 1, compact = false, label = 'Pages', className }: PaginationProps) {
  if (pageCount < 1) return null;
  const go = (next: number) => {
    if (next !== page && next >= 1 && next <= pageCount) onChange(next);
  };
  return (
    <nav className={cx('ui-pages', className)} aria-label={label}>
      <button type="button" className="ui-page" aria-label="Previous page" disabled={page <= 1} onClick={() => go(page - 1)}>
        <Icon name="chevron-left" />
      </button>
      {compact ? (
        <span className="ui-pages-note" aria-current="page">
          {formatNumber(page)} of {formatNumber(pageCount)}
        </span>
      ) : (
        pageRange(page, pageCount, siblings).map((entry, index) =>
          entry === GAP ? (
            <span key={`gap-${index}`} className="ui-pages-gap" aria-hidden="true">
              {GAP}
            </span>
          ) : (
            <button key={entry} type="button" className="ui-page" aria-label={`Page ${entry}`} aria-current={entry === page ? 'page' : undefined} onClick={() => go(entry)}>
              {formatNumber(entry)}
            </button>
          ),
        )
      )}
      <button type="button" className="ui-page" aria-label="Next page" disabled={page >= pageCount} onClick={() => go(page + 1)}>
        <Icon name="chevron" />
      </button>
    </nav>
  );
}
