import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../lib/cx';
import { Icon, type IconName } from './Icon';
import './feedback.css';

export type AlertTone = 'neutral' | 'accent' | 'positive' | 'warning' | 'danger';

const ICONS: Record<AlertTone, IconName> = { neutral: 'info', accent: 'info', positive: 'check-circle', warning: 'alert', danger: 'close-circle' };

type Shared = Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {
  tone?: AlertTone;
  icon?: IconName;
  /** A button or a link that deals with it. */
  action?: ReactNode;
  /** With it there is a close button. */
  onClose?: () => void;
};

export type AlertProps = Shared & { title?: ReactNode };

/** A message inside a page about what is next to it. `danger` is read out at once, the others when there is a pause. */
export function Alert({ tone = 'accent', icon, title, action, onClose, className, children, ...rest }: AlertProps) {
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} {...rest} className={cx('ui-alert', className)} data-tone={tone}>
      <Icon name={icon ?? ICONS[tone]} />
      <div className="ui-alert-text">
        {title ? <div className="ui-alert-title">{title}</div> : null}
        {children ? <div className="ui-alert-body">{children}</div> : null}
        {action ? <div className="ui-alert-action">{action}</div> : null}
      </div>
      {onClose ? <CloseButton onClose={onClose} /> : null}
    </div>
  );
}

export type BannerProps = Shared;

/** One line across the top of an app or a site: a trial that ends, maintenance, news. */
export function Banner({ tone = 'neutral', icon, action, onClose, className, children, ...rest }: BannerProps) {
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} {...rest} className={cx('ui-banner', className)} data-tone={tone}>
      <div className="ui-banner-text">
        {icon ? <Icon name={icon} /> : null}
        <span>{children}</span>
        {action}
      </div>
      {onClose ? <CloseButton onClose={onClose} /> : null}
    </div>
  );
}

function CloseButton({ onClose }: { onClose: () => void }) {
  return (
    <button type="button" className="ui-alert-close" aria-label="Dismiss" onClick={onClose}>
      <Icon name="close" />
    </button>
  );
}
