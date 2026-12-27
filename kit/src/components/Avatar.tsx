import { Children, isValidElement, useState, type ReactElement, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { hashIndex, initials } from '../lib/format';
import { Icon } from './Icon';
import './display.css';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type Presence = 'online' | 'away' | 'busy' | 'offline';

/** How many tints an avatar without a picture can take: --ui-avatar-1 to --ui-avatar-6. */
const TINTS = 6;

export type AvatarProps = {
  /** Whose picture it is: the text alternative, the initials and the tint come from it. */
  name: string;
  src?: string;
  size?: AvatarSize;
  /** `square` for a team, a workspace or a product. */
  shape?: 'round' | 'square';
  presence?: Presence;
  /** The name is written next to it, so it need not be read twice. */
  decorative?: boolean;
  className?: string;
};

/** A picture of a person or a team; without one, or when it does not load, their initials on a steady tint. */
export function Avatar({ name, src, size = 'md', shape = 'round', presence, decorative = false, className }: AvatarProps) {
  const [broken, setBroken] = useState<string | null>(null);
  const known = name.trim() !== '';
  const text = [known ? name.trim() : 'Unknown person', presence].filter(Boolean).join(', ');
  return (
    <span
      className={cx('ui-avatar', className)}
      data-size={size}
      data-shape={shape}
      data-empty={known ? undefined : ''}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : text}
      aria-hidden={decorative || undefined}
      title={decorative ? undefined : name.trim() || undefined}
      data-tint={known ? hashIndex(name.trim(), TINTS) + 1 : undefined}
    >
      {src && broken !== src ? (
        <img className="ui-avatar-image" src={src} alt="" draggable={false} onError={() => setBroken(src)} />
      ) : known ? (
        <span className="ui-avatar-text" aria-hidden="true">
          {initials(name)}
        </span>
      ) : (
        <Icon name="person" />
      )}
      {presence ? <span className="ui-avatar-presence" data-presence={presence} aria-hidden="true" /> : null}
    </span>
  );
}

export type AvatarGroupProps = { children: ReactNode; /** The most avatars drawn; the rest is counted. */ max?: number; size?: AvatarSize; label?: string; className?: string };

/** Avatars that overlap, with a count of those left out. */
export function AvatarGroup({ children, max = 4, size = 'md', label, className }: AvatarGroupProps) {
  const people = Children.toArray(children).filter((child): child is ReactElement<AvatarProps> => isValidElement(child));
  const hidden = people.slice(max);
  return (
    <span className={cx('ui-avatar-group', className)} role="group" aria-label={label} data-size={size}>
      {people.slice(0, max).map((child) => (
        <Avatar {...child.props} key={child.key} size={size} />
      ))}
      {hidden.length ? (
        <span className="ui-avatar" data-size={size} data-shape="round" data-more="" role="img" aria-label={`${hidden.length} more`} title={hidden.map((child) => child.props.name).join(', ')}>
          <span className="ui-avatar-text" aria-hidden="true">
            +{hidden.length}
          </span>
        </span>
      ) : null}
    </span>
  );
}
