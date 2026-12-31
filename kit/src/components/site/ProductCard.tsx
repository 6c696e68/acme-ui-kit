import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';
import { formatNumber } from '../../lib/format';
import { Badge } from '../Badge';
import { Surface, Text } from '../Primitives';
import { Rating } from '../Rating';
import './shop.css';

export type ProductCardProps = {
  /** The product name; it is the link that covers the card. */
  name: string;
  /** Where the name links to. */
  href: string;
  /** The picture at the top of the card, in a 4:3 frame. */
  art: ReactNode;
  /** The price row, usually a Price block. */
  price: ReactNode;
  /** A short label above the name, such as the category. */
  badge?: ReactNode;
  /** The rating to show, with the number of reviews. */
  rating?: { value: number; count: number };
  /** A short line under the name. */
  note?: ReactNode;
  /** The control at the foot of the card: add to basket, choose options. */
  action?: ReactNode;
  /** Marks the product sold out and mutes the art. */
  soldOut?: boolean;
  /** The level of the name in the outline of the page. */
  level?: 2 | 3;
  className?: string;
};

/** One product in a grid: art, name, rating, note and price row. */
export function ProductCard({ name, href, art, price, badge, rating, note, action, soldOut = false, level = 3, className }: ProductCardProps) {
  const Heading = level === 2 ? 'h2' : 'h3';
  const reviews = rating ? (rating.count === 0 ? 'No reviews' : rating.count === 1 ? '1 review' : `${formatNumber(rating.count)} reviews`) : '';
  return (
    <Surface as="article" className={cx('ui-product', className)} data-sold-out={soldOut ? '' : undefined}>
      <div className="ui-product-art">{art}</div>
      <div className="ui-product-body">
        {badge || soldOut ? (
          <div className="ui-product-meta">
            {badge ? <Badge>{badge}</Badge> : null}
            {soldOut ? <Badge variant="outline">Sold out</Badge> : null}
          </div>
        ) : null}
        <Text as={Heading} size="subheading" className="ui-product-name">
          <a href={href}>{name}</a>
        </Text>
        {rating ? (
          <div className="ui-product-rating">
            <Rating value={rating.value} readOnly size="sm" />
            <span className="ui-product-count">{reviews}</span>
          </div>
        ) : null}
        {note ? <span className="ui-product-note">{note}</span> : null}
        <div className="ui-product-foot">
          <div className="ui-product-price">{price}</div>
          {action ? <div className="ui-product-action">{action}</div> : null}
        </div>
      </div>
    </Surface>
  );
}
