import { useMemo, useState, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { length } from '../lib/length';
import { formatNumber } from '../lib/format';
import { useControllable } from '../lib/useControllable';
import { Button } from './Button';
import { Checkbox } from './Choice';
import { EmptyState } from './EmptyState';
import { Icon } from './Icon';
import { NativeSelect } from './Select';
import { Pagination } from './Pagination';
import { Skeleton } from './Skeleton';
import './table.css';

export type SortDirection = 'asc' | 'desc';
export type Sort = { key: string; direction: SortDirection } | null;

export type Column<Row> = {
  key: string;
  header: string;
  /** What the cell shows; the value of `key` by default. */
  render?: (row: Row) => ReactNode;
  /** What the column sorts by. With it the header is a button. An empty value sorts last both ways. */
  sortBy?: (row: Row) => string | number | Date | null | undefined;
  /** Figures and amounts stand at the end. */
  align?: 'start' | 'end';
  /** A number is px and grows with the text on very large screens and TVs; a string is CSS: "30%". */
  width?: number | string;
  /** Left out on a narrow screen. */
  optional?: boolean;
};

const blank = (value: unknown) => value === null || value === undefined || value === '' || (typeof value === 'number' && Number.isNaN(value));

/** The rows in the order of a column. Equal rows keep their order; missing values go last whatever the direction. */
export function sortRows<Row>(rows: Row[], column: Column<Row> | undefined, direction: SortDirection): Row[] {
  const by = column?.sortBy;
  if (!by) return rows;
  const sign = direction === 'asc' ? 1 : -1;
  return [...rows].sort((left, right) => {
    const a = by(left);
    const b = by(right);
    if (blank(a) || blank(b)) return Number(blank(a)) - Number(blank(b));
    if (typeof a === 'string' && typeof b === 'string') return sign * a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
    return sign * (Number(a) - Number(b));
  });
}

export type DataTableProps<Row> = {
  /** What the table lists, for assistive technology. */
  label: string;
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
  sort?: Sort;
  defaultSort?: Sort;
  onSortChange?: (sort: Sort) => void;
  /** With `onSelectedChange` or `defaultSelected` each row has a checkbox. */
  selected?: string[];
  defaultSelected?: string[];
  onSelectedChange?: (keys: string[]) => void;
  /** How a row is called in "Select …". */
  rowLabel?: (row: Row) => string;
  /** Shown over the table while rows are selected. */
  bulkActions?: (keys: string[], clear: () => void) => ReactNode;
  /** Rows on a page; leave it out to show them all. */
  pageSize?: number;
  pageSizes?: number[];
  /** Controls at the end of each row. */
  rowActions?: (row: Row) => ReactNode;
  loading?: boolean;
  /** The message when the rows could not be loaded. */
  error?: string | null;
  onRetry?: () => void;
  /** What stands in for the rows when there are none. */
  empty?: ReactNode;
  className?: string;
};

/**
 * A table with sorting, selection and pages. It sorts and pages the rows it is given; filter them before they
 * come in. A new set of rows or a new order starts again at the first page.
 */
export function DataTable<Row>({
  label,
  columns,
  rows,
  rowKey,
  sort,
  defaultSort,
  onSortChange,
  selected,
  defaultSelected,
  onSelectedChange,
  rowLabel,
  bulkActions,
  pageSize,
  pageSizes,
  rowActions,
  loading = false,
  error,
  onRetry,
  empty,
  className,
}: DataTableProps<Row>) {
  const [order, setOrder] = useControllable<Sort>(sort, defaultSort ?? null, onSortChange);
  const [picked, setPicked] = useControllable<string[]>(selected, defaultSelected ?? [], onSelectedChange);
  const [size, setSize] = useState(pageSize ?? 0);
  const [page, setPage] = useState(1);
  const selectable = Boolean(selected ?? defaultSelected ?? onSelectedChange ?? bulkActions);

  // Which rows there are, whatever object holds them: a page only starts over when the set really changed.
  const signature = `${rows.map(rowKey).join('\n')}|${order?.key ?? ''}|${order?.direction ?? ''}|${size}`;
  const [seen, setSeen] = useState(signature);
  if (seen !== signature) {
    setSeen(signature);
    setPage(1);
  }

  const sorted = useMemo(() => (order ? sortRows(rows, columns.find((column) => column.key === order.key), order.direction) : rows), [rows, columns, order]);
  const pageCount = size > 0 ? Math.max(1, Math.ceil(sorted.length / size)) : 1;
  const current = seen === signature ? Math.min(page, pageCount) : 1;
  const start = size > 0 ? (current - 1) * size : 0;
  const shown = size > 0 ? sorted.slice(start, start + size) : sorted;

  const keys = shown.map(rowKey);
  const on = keys.filter((key) => picked.includes(key)).length;
  const all = keys.length > 0 && on === keys.length;
  const span = columns.length + (selectable ? 1 : 0) + (rowActions ? 1 : 0);
  const usable = !loading && !error;

  const toggleSort = (key: string) => {
    if (order?.key !== key) setOrder({ key, direction: 'asc' });
    else setOrder(order.direction === 'asc' ? { key, direction: 'desc' } : null);
  };
  const togglePage = () => setPicked(all ? picked.filter((key) => !keys.includes(key)) : [...picked, ...keys.filter((key) => !picked.includes(key))]);
  const clear = () => setPicked([]);

  return (
    <div className={cx('ui-table-frame', className)}>
      {bulkActions && picked.length ? (
        <div className="ui-table-bulk" role="toolbar" aria-label="Actions for the selected rows">
          <span className="ui-table-bulk-count" role="status">
            {formatNumber(picked.length)} selected
          </span>
          {bulkActions(picked, clear)}
          <Button size="sm" variant="ghost" onClick={clear}>
            Clear
          </Button>
        </div>
      ) : null}
      {/* It scrolls sideways when the columns do not fit; tabIndex lets the keyboard do that too. */}
      <div className="ui-table-scroll" tabIndex={0} role="group" aria-label={`${label}, table`}>
        <table className="ui-table" aria-label={label} aria-busy={loading || undefined}>
          <thead>
            <tr>
              {selectable ? (
                <th className="ui-table-check" scope="col">
                  <Checkbox aria-label="Select all on this page" checked={all} indeterminate={on > 0 && !all} disabled={!usable || !keys.length} onChange={togglePage} />
                </th>
              ) : null}
              {columns.map((column) => {
                const direction = order?.key === column.key ? order.direction : null;
                return (
                  <th
                    key={column.key}
                    scope="col"
                    data-align={column.align}
                    data-optional={column.optional ? '' : undefined}
                    style={{ width: length(column.width) }}
                    aria-sort={column.sortBy ? (direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : 'none') : undefined}
                  >
                    {column.sortBy ? (
                      <button type="button" className="ui-table-sort" data-direction={direction ?? undefined} onClick={() => toggleSort(column.key)}>
                        {column.header}
                        <Icon name={direction === 'asc' ? 'chevron-up' : direction === 'desc' ? 'chevron-down' : 'sort'} />
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
              {rowActions ? (
                <th className="ui-table-actions" scope="col">
                  <span className="ui-hidden">Actions</span>
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: Math.min(size || 5, 8) }, (_, row) => (
                <tr key={row} className="ui-table-loading">
                  {Array.from({ length: span }, (__, cell) => (
                    <td key={cell} data-optional={columns[cell - (selectable ? 1 : 0)]?.optional ? '' : undefined}>
                      <Skeleton width={selectable && cell === 0 ? 16 : `${50 + ((row * 17 + cell * 29) % 40)}%`} />
                    </td>
                  ))}
                </tr>
              ))
            ) : error ? (
              <tr>
                <td className="ui-table-message" colSpan={span}>
                  <EmptyState
                    size="sm"
                    icon="alert"
                    tone="danger"
                    title="This list did not load"
                    action={
                      onRetry ? (
                        <Button size="sm" variant="secondary" icon="refresh" onClick={onRetry}>
                          Try again
                        </Button>
                      ) : undefined
                    }
                  >
                    {error}
                  </EmptyState>
                </td>
              </tr>
            ) : shown.length === 0 ? (
              <tr>
                <td className="ui-table-message" colSpan={span}>
                  {empty ?? <EmptyState size="sm" title="Nothing here yet" />}
                </td>
              </tr>
            ) : (
              shown.map((row) => {
                const key = rowKey(row);
                const chosen = picked.includes(key);
                return (
                  <tr key={key} data-selected={chosen ? '' : undefined}>
                    {selectable ? (
                      <td className="ui-table-check">
                        <Checkbox aria-label={`Select ${rowLabel?.(row) ?? key}`} checked={chosen} onChange={() => setPicked(chosen ? picked.filter((entry) => entry !== key) : [...picked, key])} />
                      </td>
                    ) : null}
                    {columns.map((column) => (
                      <td key={column.key} data-align={column.align} data-optional={column.optional ? '' : undefined}>
                        {column.render ? column.render(row) : ((row as Record<string, ReactNode>)[column.key] ?? '–')}
                      </td>
                    ))}
                    {rowActions ? <td className="ui-table-actions">{rowActions(row)}</td> : null}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      {size > 0 && usable && sorted.length > 0 ? (
        <div className="ui-table-foot">
          <span className="ui-table-range" role="status">
            {formatNumber(start + 1)}–{formatNumber(start + shown.length)} of {formatNumber(sorted.length)}
          </span>
          {pageSizes ? (
            <label className="ui-table-size">
              Rows
              <NativeSelect size="sm" value={String(size)} onChange={(next) => setSize(Number(next))} options={pageSizes.map((entry) => ({ value: String(entry), label: String(entry) }))} />
            </label>
          ) : null}
          {pageCount > 1 ? <Pagination page={current} pageCount={pageCount} onChange={setPage} label={`Pages of ${label}`} /> : null}
        </div>
      ) : null}
    </div>
  );
}
