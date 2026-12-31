import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';
import type { IconName } from '../Icon';
import { Text, Tile } from '../Primitives';
import { SectionHead } from './Band';
import './blocks.css';

export type ContactWay = {
  icon: IconName;
  title: string;
  text?: ReactNode;
  /** Makes the way a link, such as mailto: or tel:. */
  href?: string;
};

export type ContactBlockProps = {
  title: ReactNode;
  note?: ReactNode;
  ways: ContactWay[];
  /** The form; when given it sits beside the ways on a wide block and below them on a narrow one. */
  children?: ReactNode;
  className?: string;
};

/** Ways to reach the team, beside a form when one is given. */
export function ContactBlock({ title, note, ways, children, className }: ContactBlockProps) {
  const hasForm = children !== undefined && children !== null && children !== false && children !== '';
  return (
    <div className={cx('ui-contact', className)}>
      <div className="ui-contact-grid" data-has-form={hasForm ? '' : undefined}>
        <div className="ui-contact-ways-wrap">
          <SectionHead align="start" title={title} note={note} />
          {ways.length > 0 ? (
            <ul className="ui-contact-ways">
              {ways.map((way, index) => (
                <li key={`${way.title}-${index}`}>
                  {way.href ? (
                    <a className="ui-contact-way" href={way.href}>
                      <WayBody way={way} />
                    </a>
                  ) : (
                    <div className="ui-contact-way">
                      <WayBody way={way} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {hasForm ? <div className="ui-contact-form">{children}</div> : null}
      </div>
    </div>
  );
}

function WayBody({ way }: { way: ContactWay }) {
  return (
    <>
      <Tile icon={way.icon} tone="soft" />
      <div className="ui-contact-way-text">
        <Text as="h3" size="subheading">
          {way.title}
        </Text>
        {way.text ? (
          <Text as="p" size="small" tone="muted">
            {way.text}
          </Text>
        ) : null}
      </div>
    </>
  );
}
