import type { KeyboardEvent, PointerEvent } from 'react';
import { cx } from '../lib/cx';
import { formatPercent } from '../lib/format';
import './rich.css';

export type WaveBarsProps = {
  label: string;
  /** Loudness over time, 0 to 1. */
  levels: number[];
  /** How much was played, 0 to 1. */
  progress?: number;
  /** With it a press or the arrow keys choose the place to play from. */
  onSeek?: (progress: number) => void;
  className?: string;
};

const clamp = (value: number) => (Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0);

/** The shape of a recording. The part that was played is in the accent colour. */
export function WaveBars({ label, levels, progress = 0, onSeek, className }: WaveBarsProps) {
  const played = clamp(progress);
  const seek = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    if (box.width > 0) onSeek?.(clamp((event.clientX - box.left) / box.width));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const moves: Record<string, number> = { ArrowRight: played + 0.05, ArrowUp: played + 0.05, ArrowLeft: played - 0.05, ArrowDown: played - 0.05, Home: 0, End: 1 };
    const next = moves[event.key];
    if (next === undefined) return;
    event.preventDefault();
    onSeek?.(clamp(next));
  };
  const control = onSeek
    ? { role: 'slider', tabIndex: 0, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(played * 100), 'aria-valuetext': formatPercent(played, 0), onPointerDown: seek, onKeyDown }
    : { role: 'img' };
  return (
    <div className={cx('ui-wave', className)} aria-label={label} {...control}>
      {levels.map((level, index) => (
        <i key={index} data-played={(index + 0.5) / levels.length <= played ? '' : undefined} style={{ height: `${Math.max(12, clamp(level) * 100)}%` }} />
      ))}
    </div>
  );
}
