import type { ReactNode } from 'react';
import { cx } from '../lib/cx';
import type { ProgressTone } from './Progress';
import './progress.css';
import './feedback.css';

const ratioOf = (value: number, max: number) => (Number.isFinite(value) && max > 0 ? Math.min(1, Math.max(0, value / max)) : 0);

export type MeterProps = {
  label: string;
  value: number;
  max?: number;
  /** From this share of `max` on the bar turns to a warning, 0 to 1. */
  warnAt?: number;
  /** From this share of `max` on it turns red. */
  dangerAt?: number;
  /** The figure at the end: "18 of 20 seats". The percentage by default. */
  note?: ReactNode;
  className?: string;
};

/** How much of something is used: storage, seats, a budget. For work that moves on use Progress. */
export function Meter({ label, value, max = 100, warnAt = 0.8, dangerAt = 0.95, note, className }: MeterProps) {
  const ratio = ratioOf(value, max);
  const tone: ProgressTone = ratio >= dangerAt ? 'danger' : ratio >= warnAt ? 'warning' : 'accent';
  const percent = Math.round(ratio * 100);
  return (
    <div className={cx('ui-progress', className)} data-tone={tone}>
      <div className="ui-progress-head">
        <span className="ui-progress-label" title={label}>
          {label}
        </span>
        <span className="ui-progress-value">{note ?? `${percent}%`}</span>
      </div>
      <div className="ui-progress-rail" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={ratio * max} aria-valuetext={typeof note === 'string' ? note : `${percent}%`}>
        <div className="ui-progress-fill" style={{ width: `${ratio * 100}%` }} />
      </div>
    </div>
  );
}

export type ProgressRingProps = {
  /** What is measured; it is read out, not drawn. */
  label: string;
  value: number;
  max?: number;
  tone?: ProgressTone;
  /** The diameter in px at a root font size of 16px; it grows with the root font size. */
  size?: number;
  /** The width of the line in px at the same root size. */
  thickness?: number;
  /** In the middle; the percentage by default, `null` for nothing. */
  children?: ReactNode;
  className?: string;
};

/** Progress as a ring, for a tile or a row with little width. */
export function ProgressRing({ label, value, max = 100, tone = 'accent', size = 64, thickness = 6, children, className }: ProgressRingProps) {
  const ratio = ratioOf(value, max);
  const radius = (size - thickness) / 2;
  const percent = Math.round(ratio * 100);
  const shape = { cx: size / 2, cy: size / 2, r: radius, fill: 'none', strokeWidth: thickness };
  return (
    <span className={cx('ui-ring', className)} data-tone={tone} style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={ratio * max} aria-valuetext={`${percent}%`}>
      <svg width="100%" height="100%" viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className="ui-ring-rail" {...shape} />
        {ratio > 0 ? <circle className="ui-ring-fill" {...shape} pathLength={100} strokeDasharray={`${ratio * 100} 100`} /> : null}
      </svg>
      {children === null ? null : <span className="ui-ring-text">{children ?? `${percent}%`}</span>}
    </span>
  );
}
