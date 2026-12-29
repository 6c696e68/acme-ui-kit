import { cx } from '../lib/cx';
import { length } from '../lib/length';
import './feedback.css';

export type SkeletonProps = {
  variant?: 'text' | 'block' | 'circle';
  /** Lines of text; the last of several is shorter. */
  lines?: number;
  width?: number | string;
  /** A number is px and grows with the text on very large screens and TVs; a string is CSS. A circle takes it for both sides. */
  height?: number | string;
  className?: string;
};

/** The outline of content that is still loading. Mark the area it fills with `aria-busy`. */
export function Skeleton({ variant = 'text', lines = 1, width, height, className }: SkeletonProps) {
  if (variant === 'text' && lines > 1) {
    return (
      <span className={cx('ui-skeleton-lines', className)} aria-hidden="true" style={{ width }}>
        {Array.from({ length: lines }, (_, index) => (
          <span key={index} className="ui-skeleton" data-variant="text" style={{ width: index === lines - 1 ? '62%' : undefined, height: length(height) }} />
        ))}
      </span>
    );
  }
  // A circle grows as a whole: a side left as written would make it an oval.
  const round = variant === 'circle';
  const size = round ? { width: length(width ?? height), height: length(height ?? width) } : { width, height: length(height) };
  return <span className={cx('ui-skeleton', className)} data-variant={variant} aria-hidden="true" style={size} />;
}
