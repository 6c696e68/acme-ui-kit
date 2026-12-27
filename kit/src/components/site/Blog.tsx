import { cx } from '../../lib/cx';
import { formatDate } from '../../lib/format';
import { Badge } from '../Badge';
import { Icon, type IconName } from '../Icon';
import { Text } from '../Primitives';
import { Backdrop, type BackdropTint } from './Backdrop';

export type Post = { slug: string; title: string; excerpt: string; topic: string; date: Date; minutes: number; author: string; tint: BackdropTint; icon: IconName };

/** One article in a list. The whole card can be pressed. */
export function BlogCard({ post, href, wide = false, level = 3, className }: { post: Post; href: string; /** The newest one, across the whole row. */ wide?: boolean; level?: 2 | 3; className?: string }) {
  return (
    <article className={cx('ui-post-card', className)} data-wide={wide ? '' : undefined}>
      <Backdrop tint={post.tint} className="ui-post-cover" aria-hidden="true">
        <Icon name={post.icon} />
      </Backdrop>
      <div className="ui-post-text">
        <Badge>{post.topic}</Badge>
        <Text as={level === 2 ? 'h2' : 'h3'} size={wide ? 'heading' : 'subheading'}>
          <a href={href}>{post.title}</a>
        </Text>
        <Text as="p" tone="muted">
          {post.excerpt}
        </Text>
        <Text as="p" size="small" tone="muted" className="ui-post-meta">
          {post.author} · <time dateTime={post.date.toISOString().slice(0, 10)}>{formatDate(post.date)}</time> · {post.minutes} min
        </Text>
      </div>
    </article>
  );
}
