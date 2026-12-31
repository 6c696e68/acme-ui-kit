import { createElement, type ElementType, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { Surface } from './Primitives';
import './reading.css';

export type ProseProps = {
  /** Paragraphs, headings, lists and quotes to set as reading text. */
  children: ReactNode;
  /** `md` for an article, `sm` for a note or a caption paragraph. */
  size?: 'md' | 'sm';
  /** The element that wraps the text. */
  as?: ElementType;
  className?: string;
};

/** Text somebody wrote: headings, paragraphs, lists, quotes and links, with the type of a reading column. */
export function Prose({ children, size = 'md', as = 'div', className }: ProseProps) {
  return createElement(as, { className: cx('ui-prose', className), 'data-size': size }, children);
}

export type QuoteProps = {
  /** The words being quoted. */
  children: ReactNode;
  /** The person who said it. */
  by?: ReactNode;
  /** What the person does, or where they said it. */
  role?: ReactNode;
  /** The place it was published. */
  source?: ReactNode;
  /** A link for `by` or `source`; it needs one of them to show. */
  href?: string;
  className?: string;
};

/** A quotation in a figure, with its source underneath. */
export function Quote({ children, by, role, source, href, className }: QuoteProps) {
  const linkedBy = href && by && !source ? <a className="ui-quote-link" href={href}>{by}</a> : by;
  return (
    <Surface as="figure" className={cx('ui-quote', className)}>
      <blockquote className="ui-quote-text">{children}</blockquote>
      {by || role || source ? (
        <figcaption className="ui-quote-by">
          {by ? <span className="ui-quote-name">{linkedBy}</span> : null}
          {role ? <span className="ui-quote-role">{role}</span> : null}
          {source ? (
            <cite className="ui-quote-source">
              {href ? (
                <a className="ui-quote-link" href={href}>
                  {source}
                </a>
              ) : (
                source
              )}
            </cite>
          ) : null}
        </figcaption>
      ) : null}
    </Surface>
  );
}
