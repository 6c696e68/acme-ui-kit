import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../lib/cx';
import './progress.css';

export type ProgressTone = 'accent' | 'positive' | 'warning' | 'danger' | 'neutral';

export type ProgressProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** How far, from 0 to `max`. Leave it out while the length of the work is not known. */
  value?: number;
  max?: number;
  tone?: ProgressTone;
  size?: 'sm' | 'md' | 'lg';
  /** A caption over the bar. */
  label?: ReactNode;
  /** Shows the percentage beside the caption. */
  showValue?: boolean;
};

/** How far a task has come. Without a value it shows that work is going on, not how much is left. */
export function Progress({ value, max = 100, tone = 'accent', size = 'md', label, showValue = false, className, ...rest }: ProgressProps) {
  const known = value !== undefined && Number.isFinite(value) && max > 0;
  const ratio = known ? Math.min(1, Math.max(0, value / max)) : 0;
  const percent = Math.round(ratio * 100);
  return (
    <div {...rest} className={cx('ui-progress', className)} data-tone={tone} data-size={size}>
      {label !== undefined || showValue ? (
        <div className="ui-progress-head">
          <span className="ui-progress-label">{label}</span>
          {showValue && known ? <span className="ui-progress-value">{percent}%</span> : null}
        </div>
      ) : null}
      <div
        className="ui-progress-rail"
        role="progressbar"
        aria-label={rest['aria-label'] ?? (typeof label === 'string' ? label : undefined)}
        aria-valuemin={0}
        aria-valuemax={known ? max : undefined}
        aria-valuenow={known ? Math.min(max, Math.max(0, value)) : undefined}
        aria-valuetext={known ? `${percent}%` : undefined}
        data-indeterminate={known ? undefined : ''}
      >
        <div className="ui-progress-fill" style={known ? { width: `${ratio * 100}%` } : undefined} />
      </div>
    </div>
  );
}
