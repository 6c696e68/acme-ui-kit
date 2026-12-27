import { useState, type ReactNode } from 'react';
import { cx } from '../../lib/cx';
import { Button, IconButton } from '../Button';
import { Icon } from '../Icon';
import { Text } from '../Primitives';
import './site.css';

/** One line of news over the head of the site. */
export function AnnouncementBar({ children, href, onClose, className }: { children: ReactNode; href?: string; onClose?: () => void; className?: string }) {
  const [shown, setShown] = useState(true);
  if (!shown) return null;
  return (
    <div className={cx('ui-announce', className)} role="region" aria-label="News">
      {href ? (
        <a href={href}>
          {children}
          <Icon name="arrow-right" />
        </a>
      ) : (
        <span>{children}</span>
      )}
      {onClose ? (
        <IconButton
          size="sm"
          icon="close"
          label="Hide the news"
          onClick={() => {
            setShown(false);
            onClose();
          }}
        />
      ) : null}
    </div>
  );
}

export type CookieBarProps = { onAccept: () => void; onReject: () => void; children?: ReactNode; /** Where it is drawn: over the page, or in place. */ fixed?: boolean; className?: string };

/** Asks before anything is stored. Saying no is as easy as saying yes. */
export function CookieBar({ onAccept, onReject, children = 'We would like to count visits, to see what is useful. Nothing is sold or shared.', fixed = true, className }: CookieBarProps) {
  const [shown, setShown] = useState(true);
  if (!shown) return null;
  const answer = (then: () => void) => () => {
    setShown(false);
    then();
  };
  return (
    <div className={cx('ui-cookies', className)} role="region" aria-label="Cookies" data-fixed={fixed ? '' : undefined}>
      <Text size="small">{children}</Text>
      <div className="ui-cookies-actions">
        <Button size="sm" onClick={answer(onReject)}>
          No, thanks
        </Button>
        <Button size="sm" variant="primary" onClick={answer(onAccept)}>
          Allow
        </Button>
      </div>
    </div>
  );
}
