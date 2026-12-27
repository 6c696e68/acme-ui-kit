import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';
import { Text } from '../Primitives';
import { Backdrop, type BackdropTint } from './Backdrop';

export type HeroProps = {
  eyebrow?: string;
  title: ReactNode;
  note?: ReactNode;
  /** Buttons: `light` for the main one, `glass` for the other. */
  actions?: ReactNode;
  /** A line under the buttons: "No card needed". */
  small?: ReactNode;
  /** The product itself, in a window or a card. */
  media?: ReactNode;
  /** `split` puts the media beside the text on a wide screen. */
  layout?: 'center' | 'split';
  tint?: BackdropTint;
  /** Lies over the top of the backdrop: a SiteHeader. */
  header?: ReactNode;
  level?: 1 | 2;
  className?: string;
};

/** The first thing a visitor sees: one promise, one main button, the product. */
export function Hero({ eyebrow, title, note, actions, small, media, layout = 'center', tint = 2, header, level = 1, className }: HeroProps) {
  return (
    <Backdrop as="section" tint={tint} className={cx('ui-hero', className)} data-layout={layout}>
      {header}
      <div className="ui-site-wrap ui-hero-in">
        <div className="ui-hero-text">
          {eyebrow ? (
            <Text as="p" size="eyebrow">
              {eyebrow}
            </Text>
          ) : null}
          <Text as={level === 1 ? 'h1' : 'h2'} size="display">
            {title}
          </Text>
          {note ? (
            <Text as="p" size="lead">
              {note}
            </Text>
          ) : null}
          {actions ? <div className="ui-hero-actions">{actions}</div> : null}
          {small ? <Text size="small">{small}</Text> : null}
        </div>
        {media ? <div className="ui-hero-media">{media}</div> : null}
      </div>
    </Backdrop>
  );
}
