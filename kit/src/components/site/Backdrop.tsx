import { createElement, type ElementType, type HTMLAttributes } from 'react';
import { cx } from '../../lib/cx';
import './site.css';

export type BackdropTint = 1 | 2 | 3 | 4 | 5 | 6 | 'night';

export type BackdropProps = HTMLAttributes<HTMLElement> & {
  as?: ElementType;
  /** One of the six chapter backdrops of the landing page, or the dark page of the Relay story. */
  tint?: BackdropTint;
  /** Rounded corners, for a backdrop used as a card inside a page. */
  rounded?: boolean;
};

/** A coloured area with white text. Glass buttons and surfaces are made for it. */
export function Backdrop({ as = 'div', tint = 1, rounded, className, ...rest }: BackdropProps) {
  return createElement(as, { className: cx('ui-backdrop', className), 'data-tint': String(tint), 'data-rounded': rounded ? '' : undefined, ...rest });
}
