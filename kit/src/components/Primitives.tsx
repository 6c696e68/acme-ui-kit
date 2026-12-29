import { createElement, type CSSProperties, type ElementType, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import { cx } from '../lib/cx';
import { Icon, type IconName } from './Icon';
import './primitives.css';

type TextSize = 'display' | 'title' | 'heading' | 'subheading' | 'lead' | 'body' | 'small' | 'caption' | 'eyebrow';
type Tone = 'muted' | 'accent' | 'danger' | 'positive' | 'warning';

/** A number is px that grows with the text on very large screens and TVs; a string is taken as written. */
const length = (value: number | string): string => (typeof value === 'number' ? `calc(${value} * var(--ui-unit))` : value);

export type TextProps = HTMLAttributes<HTMLElement> & {
  ref?: Ref<HTMLElement>;
  as?: ElementType;
  size?: TextSize;
  tone?: Tone;
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
  /** One line, cut with an ellipsis; the full text goes into `title` when it is a string. */
  truncate?: boolean;
  /** Monospace with tabular figures: codes, amounts in a column. */
  mono?: boolean;
};

const TEXT_TAG: Record<TextSize, ElementType> = {
  display: 'h1',
  title: 'h2',
  heading: 'h3',
  subheading: 'h4',
  lead: 'p',
  body: 'p',
  small: 'p',
  caption: 'span',
  eyebrow: 'p',
};

/** Text in one of the type styles of the kit. */
export function Text({ as, size = 'body', tone, weight, truncate, mono, className, children, title, ...rest }: TextProps) {
  return createElement(
    as ?? TEXT_TAG[size],
    {
      className: cx('ui-text', className),
      'data-size': size,
      'data-tone': tone,
      'data-weight': weight,
      'data-truncate': truncate ? '' : undefined,
      'data-mono': mono ? '' : undefined,
      title: title ?? (truncate && typeof children === 'string' ? children : undefined),
      ...rest,
    },
    children,
  );
}

export type StackProps = HTMLAttributes<HTMLElement> & {
  as?: ElementType;
  direction?: 'row' | 'column';
  /** Space between children: a number is px and grows with the text on very large screens and TVs, a string is CSS. */
  gap?: number | string;
  align?: 'start' | 'center' | 'end' | 'baseline' | 'stretch';
  justify?: 'start' | 'center' | 'end' | 'between';
  wrap?: boolean;
  /** Children share the width equally. */
  grow?: boolean;
};

/** A flex row or column with a gap. */
export function Stack({ as = 'div', direction = 'column', gap = 12, align, justify, wrap, grow, className, style, ...rest }: StackProps) {
  return createElement(as, {
    className: cx('ui-stack', className),
    'data-direction': direction,
    'data-align': align,
    'data-justify': justify,
    'data-wrap': wrap ? '' : undefined,
    'data-grow': grow ? '' : undefined,
    style: { gap: length(gap), ...style },
    ...rest,
  });
}

export type GridProps = HTMLAttributes<HTMLDivElement> & {
  /** The smallest width of a column; the grid fits as many as it can. A number is px and grows like `gap`. */
  min?: number | string;
  /** Space between the cells: a number is px and grows with the text on very large screens and TVs, a string is CSS. */
  gap?: number | string;
};

/** A grid that fills each row with as many equal columns as fit. */
export function Grid({ min = 240, gap = 16, className, style, ...rest }: GridProps) {
  return <div className={cx('ui-grid', className)} style={{ '--_min': length(min), gap: length(gap), ...style } as CSSProperties} {...rest} />;
}

export type DividerProps = { orientation?: 'horizontal' | 'vertical'; label?: ReactNode; className?: string };

/** A hairline; with a label, the label sits in the middle of the line. */
export function Divider({ orientation = 'horizontal', label, className }: DividerProps) {
  if (label) {
    return (
      <div className={cx('ui-divider-label', className)} role="separator">
        {label}
      </div>
    );
  }
  return <hr className={cx('ui-divider', className)} data-orientation={orientation} aria-orientation={orientation} />;
}

export type SurfaceProps = HTMLAttributes<HTMLElement> & {
  as?: ElementType;
  variant?: 'card' | 'box' | 'plain' | 'glass';
  /** Inner space: a number is px and grows with the text on very large screens and TVs, a string is CSS. */
  padding?: number | string;
};

/** A bordered area: a card, a grouped box, or frosted glass for coloured backdrops. */
export function Surface({ as = 'div', variant = 'card', padding, className, style, ...rest }: SurfaceProps) {
  return createElement(as, {
    className: cx('ui-surface', className),
    'data-variant': variant,
    style: padding === undefined ? style : { padding: length(padding), ...style },
    ...rest,
  });
}

export type TileProps = { icon: IconName; size?: 'sm' | 'md' | 'lg'; tone?: 'strong' | 'accent' | 'soft' | 'danger' | 'positive' | 'warning'; className?: string };

/** An icon on a rounded square. */
export function Tile({ icon, size = 'md', tone = 'strong', className }: TileProps) {
  return (
    <span className={cx('ui-tile', className)} data-size={size} data-tone={tone}>
      <Icon name={icon} />
    </span>
  );
}

/** Text for assistive technology only. */
export function VisuallyHidden({ children, as = 'span' }: { children: ReactNode; as?: ElementType }) {
  return createElement(as, { className: 'ui-hidden' }, children);
}

/** A key cap: <Kbd>⌘</Kbd><Kbd>K</Kbd>. */
export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return <kbd className={cx('ui-kbd', className)}>{children}</kbd>;
}

export type SpinnerProps = { size?: 'sm' | 'md' | 'lg'; label?: string; className?: string };

/** A turning ring. Give it a label when nothing else on screen says what is loading. */
export function Spinner({ size = 'md', label, className }: SpinnerProps) {
  return <span className={cx('ui-spinner', className)} data-size={size} role={label ? 'status' : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}

export type LinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'type'> &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'href' | 'type'> & {
    /** Always underlined, not only under the pointer: for a link inside a sentence, where the colour alone is easy to miss. */
    underline?: boolean;
    /** An address makes it a link. Without one, and with onClick, it is a button. */
    href?: string;
  };

/** A text link in the accent colour. */
export function Link({ underline = false, className, href, onClick, ...rest }: LinkProps) {
  const shared = { className: cx('ui-link', className), 'data-underline': underline ? '' : undefined };
  if (!href && onClick) {
    return (
      <button
        type="button"
        {...shared}
        onClick={onClick as React.MouseEventHandler<HTMLButtonElement>}
        {...(rest as React.ButtonHTMLAttributes<HTMLButtonElement>)}
      />
    );
  }
  return <a {...shared} href={href} onClick={onClick as React.MouseEventHandler<HTMLAnchorElement>} {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)} />;
}
