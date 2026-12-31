import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';
import type { IconName } from '../Icon';
import { Surface, Text, Tile } from '../Primitives';
import { Backdrop, type BackdropTint } from './Backdrop';
import './blocks.css';

export type BentoTileProps = {
  title: ReactNode;
  text?: ReactNode;
  icon?: IconName;
  /** A picture or another block that sits above the title. */
  media?: ReactNode;
  /** Columns taken on a wide block: 1, 2 or 3. A narrower block shrinks it to fit. */
  span?: 1 | 2 | 3;
  /** Takes two rows on a block wide enough for more than one column. */
  tall?: boolean;
  /** Puts the tile on a chapter backdrop instead of a surface. */
  tint?: BackdropTint;
  /** Makes the whole tile a link. */
  href?: string;
  /** Heading level of the title. */
  level?: 2 | 3 | 4;
  className?: string;
};

/** One tile of a BentoGrid, sized by columns and rows. */
export function BentoTile({ title, text, icon, media, span = 1, tall = false, tint, href, level = 3, className }: BentoTileProps) {
  const Heading = `h${level}` as const;
  const body = (
    <>
      {icon ? <Tile icon={icon} tone="accent" /> : null}
      {media ? <div className="ui-bento-media">{media}</div> : null}
      <Text as={Heading} size="subheading" className="ui-bento-title">
        {title}
      </Text>
      {text ? (
        <Text as="p" size="small" tone={tint === undefined ? 'muted' : undefined}>
          {text}
        </Text>
      ) : null}
    </>
  );
  const shared = {
    className: cx('ui-bento-tile', className),
    'data-span': span,
    'data-tall': tall ? '' : undefined,
  };
  const link = href ? { href } : {};
  if (tint !== undefined) {
    return (
      <Backdrop as={href ? 'a' : 'div'} tint={tint} {...shared} {...link}>
        {body}
      </Backdrop>
    );
  }
  return (
    <Surface as={href ? 'a' : 'div'} {...shared} {...link}>
      {body}
    </Surface>
  );
}

export type BentoGridProps = { children: ReactNode; className?: string };

/** A mosaic of tiles in three columns, folding to two and then one as its own width narrows. */
export function BentoGrid({ children, className }: BentoGridProps) {
  return (
    <div className={cx('ui-bento', className)}>
      <div className="ui-bento-grid">{children}</div>
    </div>
  );
}
