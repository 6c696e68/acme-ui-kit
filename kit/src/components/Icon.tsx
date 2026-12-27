import type { SVGAttributes } from 'react';
import { cx } from '../lib/cx';
import { icons, type IconName } from './icons';
import './primitives.css';

export type { IconName };

export type IconProps = Omit<SVGAttributes<SVGSVGElement>, 'name'> & {
  name: IconName;
  /** Width and height in px; the style sheet gives 18 when it is left out. */
  size?: number;
  /** Fills the shape with the text colour (a chosen star, a heart). */
  filled?: boolean;
  /** An accessible name. Without it the icon is decoration and hidden from assistive technology. */
  label?: string;
};

/** One drawing from icons.ts. An unknown name draws nothing. */
export function Icon({ name, size, filled, label, className, style, ...rest }: IconProps) {
  const body = icons[name];
  if (!body) return null;
  return (
    <svg
      className={cx('ui-icon', className)}
      viewBox="0 0 20 20"
      data-filled={filled ? '' : undefined}
      style={size ? { width: size, height: size, ...style } : style}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      dangerouslySetInnerHTML={{ __html: body }}
      {...rest}
    />
  );
}
