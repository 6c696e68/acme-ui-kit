import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';
import { Icon, type IconName } from '../Icon';
import { Text, Tile } from '../Primitives';
import { SectionHead, type SectionHeadProps } from './Band';

export type Feature = { icon: IconName; title: string; text: ReactNode };

/** Short reasons side by side, as many in a row as fit. */
export function FeatureGrid({ items, className }: { items: Feature[]; className?: string }) {
  return (
    <ul className={cx('ui-features', className)}>
      {items.map((item) => (
        <li key={item.title}>
          <Tile icon={item.icon} tone="accent" size="lg" />
          <Text as="h3" size="subheading">
            {item.title}
          </Text>
          <Text as="p" tone="muted">
            {item.text}
          </Text>
        </li>
      ))}
    </ul>
  );
}

export type FeatureSplitProps = Pick<SectionHeadProps, 'eyebrow' | 'title' | 'note'> & {
  points?: string[];
  action?: ReactNode;
  media: ReactNode;
  /** The picture comes first on a wide screen. On a narrow one the text always does. */
  flip?: boolean;
  className?: string;
};

/** One feature told in full: the text on one side, the thing itself on the other. */
export function FeatureSplit({ eyebrow, title, note, points = [], action, media, flip = false, className }: FeatureSplitProps) {
  return (
    <div className={cx('ui-split', className)} data-flip={flip ? '' : undefined}>
      <div className="ui-split-text">
        <SectionHead align="start" eyebrow={eyebrow} title={title} note={note} />
        {points.length > 0 ? (
          <ul className="ui-points">
            {points.map((point) => (
              <li key={point}>
                <Icon name="check" />
                {point}
              </li>
            ))}
          </ul>
        ) : null}
        {action}
      </div>
      <div className="ui-split-media">{media}</div>
    </div>
  );
}

/** What happens first, second and third. */
export function StepsBlock({ items, className }: { items: Array<{ title: string; text: ReactNode }>; className?: string }) {
  return (
    <ol className={cx('ui-howto', className)}>
      {items.map((item, index) => (
        <li key={item.title}>
          <span className="ui-howto-number" aria-hidden="true">
            {index + 1}
          </span>
          <Text as="h3" size="subheading">
            {item.title}
          </Text>
          <Text as="p" tone="muted">
            {item.text}
          </Text>
        </li>
      ))}
    </ol>
  );
}
