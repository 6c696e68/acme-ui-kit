import { cx } from '../lib/cx';
import { length } from '../lib/length';
import './feedback.css';

export type SkeletonProps = {
  variant?: 'text' | 'block' | 'circle';
  /** Lines of text; the last of several is shorter. */
  lines?: number;
  /** A number is px and grows with the text on very large screens and TVs; a string is CSS. A circle takes one side for both. */
  width?: number | string;
  /** As `width`. */
  height?: number | string;
  className?: string;
};

/** The outline of content that is still loading. Mark the area it fills with `aria-busy`. */
export function Skeleton({ variant = 'text', lines = 1, width, height, className }: SkeletonProps) {
  if (variant === 'text' && lines > 1) {
    return (
      <span className={cx('ui-skeleton-lines', className)} aria-hidden="true" style={{ width: length(width) }}>
        {Array.from({ length: lines }, (_, index) => (
          <span key={index} className="ui-skeleton" data-variant="text" style={{ width: index === lines - 1 ? '62%' : undefined, height: length(height) }} />
        ))}
      </span>
    );
  }
  const round = variant === 'circle';
  const size = { width: length(width ?? (round ? height : undefined)), height: length(height ?? (round ? width : undefined)) };
  return <span className={cx('ui-skeleton', className)} data-variant={variant} aria-hidden="true" style={size} />;
}
