import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';
import { Text } from '../Primitives';
import './site.css';

export type SectionHeadProps = { eyebrow?: string; title: ReactNode; note?: ReactNode; align?: 'start' | 'center'; className?: string };

/** The title of a band, with a word above it and a line below. */
export function SectionHead({ eyebrow, title, note, align = 'center', className }: SectionHeadProps) {
  return (
    <div className={cx('ui-section-head', className)} data-align={align}>
      {eyebrow ? (
        <Text as="p" size="eyebrow" tone="accent">
          {eyebrow}
        </Text>
      ) : null}
      <Text as="h2" size="title" className="ui-section-title">
        {title}
      </Text>
      {note ? (
        <Text as="p" size="lead" tone="muted">
          {note}
        </Text>
      ) : null}
    </div>
  );
}

export type BandProps = Partial<SectionHeadProps> & {
  /** `box` sets the band apart from its neighbours. */
  tone?: 'page' | 'box';
  children?: ReactNode;
};

/** One part of a website: full width, with its content in the middle column. */
export function Band({ tone = 'page', title, eyebrow, note, align, className, children }: BandProps) {
  return (
    <section className={cx('ui-band', className)} data-tone={tone}>
      <div className="ui-site-wrap">
        {title ? <SectionHead title={title} eyebrow={eyebrow} note={note} align={align} /> : null}
        {children}
      </div>
    </section>
  );
}
