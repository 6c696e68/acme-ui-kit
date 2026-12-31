import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';
import { Badge } from '../Badge';
import { Icon } from '../Icon';
import { VisuallyHidden } from '../Primitives';
import { Table } from '../Table';
import './blocks.css';

export type ComparisonPlan = {
  name: string;
  note?: ReactNode;
  /** The button or link under the plan name. */
  action?: ReactNode;
  /** The column recommended: it takes the soft accent fill. */
  featured?: boolean;
};

export type ComparisonRow = {
  /** What the row compares, shown as the row header. */
  what: string;
  /** A line under `what` that says what it means. */
  hint?: ReactNode;
  /** One value per plan, in the order of the plans. A missing entry shows a dash. */
  values: Array<string | boolean | null | undefined>;
};

export type ComparisonGroup = {
  title?: string;
  rows: ComparisonRow[];
};

export type ComparisonTableProps = {
  /** The name of the table for screen readers. */
  label: string;
  plans: ComparisonPlan[];
  groups: ComparisonGroup[];
  className?: string;
};

function Value({ value }: { value: string | boolean | null | undefined }) {
  if (typeof value === 'string' && value !== '') return <span className="ui-comparison-text">{value}</span>;
  if (typeof value === 'boolean') {
    return (
      <span className="ui-comparison-value" data-included={value ? '' : undefined}>
        <Icon name={value ? 'check' : 'minus'} />
        <VisuallyHidden>{value ? 'Included' : 'Not included'}</VisuallyHidden>
      </span>
    );
  }
  return (
    <span className="ui-comparison-value" data-missing="">
      <span aria-hidden="true">—</span>
      <VisuallyHidden>Not stated</VisuallyHidden>
    </span>
  );
}

/** Plans side by side, with the first column held in view while the table scrolls sideways. */
export function ComparisonTable({ label, plans, groups, className }: ComparisonTableProps) {
  return (
    <Table label={label} className={cx('ui-comparison', className)}>
      <thead>
        <tr>
          <th scope="col">What</th>
          {plans.map((plan, index) => (
            <th key={`${plan.name}-${index}`} scope="col" data-featured={plan.featured ? '' : undefined}>
              <span className="ui-comparison-plan">
                <span className="ui-comparison-name">
                  {plan.name}
                  {plan.featured ? (
                    <>
                      {' '}
                      <Badge tone="accent">Featured</Badge>
                    </>
                  ) : null}
                </span>
                {plan.note ? <span className="ui-comparison-note">{plan.note}</span> : null}
                {plan.action ? <span className="ui-comparison-action">{plan.action}</span> : null}
              </span>
            </th>
          ))}
        </tr>
      </thead>
      {groups.map((group, groupIndex) => (
        <tbody key={`${group.title ?? ''}-${groupIndex}`}>
          {group.title ? (
            <tr className="ui-comparison-group">
              <th scope="rowgroup" colSpan={plans.length + 1}>
                {group.title}
              </th>
            </tr>
          ) : null}
          {group.rows.map((row, rowIndex) => (
            <tr key={`${row.what}-${rowIndex}`}>
              <th scope="row">
                <span className="ui-comparison-what">{row.what}</span>
                {row.hint ? <span className="ui-comparison-hint">{row.hint}</span> : null}
              </th>
              {plans.map((plan, planIndex) => (
                <td key={`${plan.name}-${planIndex}`} data-featured={plan.featured ? '' : undefined}>
                  <Value value={row.values[planIndex]} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      ))}
    </Table>
  );
}
