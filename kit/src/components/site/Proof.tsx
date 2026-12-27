import { cx } from '../../lib/cx';
import { Avatar } from '../Avatar';
import { Icon, type IconName } from '../Icon';
import { Text } from '../Primitives';
import './site.css';

/** Who uses it already. */
export function LogoCloud({ label, items, className }: { label: string; items: Array<{ name: string; icon: IconName }>; className?: string }) {
  return (
    <div className={cx('ui-logos', className)}>
      <Text as="p" size="small" tone="muted">
        {label}
      </Text>
      <ul>
        {items.map((item) => (
          <li key={item.name}>
            <Icon name={item.icon} />
            {item.name}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Three or four figures that say how big or how good it is. */
export function StatsBand({ items, className }: { items: Array<{ value: string; label: string }>; className?: string }) {
  return (
    <dl className={cx('ui-stats', className)}>
      {items.map((item) => (
        <div key={item.label}>
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export type Testimonial = { quote: string; name: string; role: string };

/** What people say about it, in their own words. */
export function Testimonials({ items, className }: { items: Testimonial[]; className?: string }) {
  return (
    <ul className={cx('ui-quotes', className)}>
      {items.map((item) => (
        <li key={item.name}>
          <figure>
            <blockquote>{item.quote}</blockquote>
            <figcaption>
              <Avatar name={item.name} decorative />
              <span>
                <b>{item.name}</b>
                <small>{item.role}</small>
              </span>
            </figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
}
