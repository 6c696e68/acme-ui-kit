import type { ReactNode } from 'react';
import { cx } from '../lib/cx';
import './table.css';

export type TableProps = {
  /** The name of the table for screen readers. */
  label: string;
  /** `thead` and `tbody`, written by hand. A cell with `data-align="end"` lines its figures up at the end. */
  children: ReactNode;
  className?: string;
};

/** The look of a table around your own rows. For sorting, selection and pages take DataTable. */
export function Table({ label, children, className }: TableProps) {
  return (
    <div className={cx('ui-table-frame', className)}>
      <div className="ui-table-scroll" tabIndex={0} role="group" aria-label={`${label}, table`}>
        <table className="ui-table" aria-label={label}>
          {children}
        </table>
      </div>
    </div>
  );
}
