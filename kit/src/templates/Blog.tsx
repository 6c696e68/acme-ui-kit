import { useState, type ReactNode } from 'react';
import { Avatar } from '../components/Avatar';
import { Badge } from '../components/Badge';
import { Icon } from '../components/Icon';
import { Link, Text } from '../components/Primitives';
import { Segmented } from '../components/Segmented';
import { Backdrop } from '../components/site/Backdrop';
import { Band } from '../components/site/Band';
import { BlogCard, type Post } from '../components/site/Blog';
import { Newsletter, type NewsletterProps } from '../components/site/Closing';
import { formatDate } from '../lib/format';
import { SiteFrame, SiteHead, type SiteLinks } from './SiteFrame';

const ALL = 'All';

/** The articles, newest first, by topic. */
export function BlogIndex({ posts, links, onSubscribe }: { posts: Post[]; links: SiteLinks; onSubscribe: NewsletterProps['onSubmit'] }) {
  const [topic, setTopic] = useState(ALL);
  const topics = [ALL, ...new Set(posts.map((post) => post.topic))];
  const shown = posts.filter((post) => topic === ALL || post.topic === topic).sort((a, b) => b.date.getTime() - a.date.getTime());
  return (
    <SiteFrame links={links} head={<SiteHead links={links} current="blog" />}>
      <section className="ui-band">
        <div className="ui-site-wrap">
          <div className="ui-page-head">
            <Text as="h1" size="display">
              Notes from the workshop
            </Text>
            <Text as="p" size="lead" tone="muted">
              What we make, and what we learn on the way.
            </Text>
          </div>
          <div className="ui-blog-topics">
            <Segmented aria-label="Topic" options={topics.map((value) => ({ value, label: value }))} value={topic} onChange={setTopic} />
          </div>
          <div className="ui-posts">
            {shown.map((post, index) => (
              <BlogCard key={post.slug} post={post} href={links.article(post.slug)} wide={index === 0} level={2} />
            ))}
          </div>
        </div>
      </section>
      <Band tone="box" align="start" title="A letter once a month" note="The new articles, and nothing else.">
        <Newsletter onSubmit={onSubscribe} />
      </Band>
    </SiteFrame>
  );
}

/** One article. `children` is plain text with headings, lists and quotes. */
export function BlogPost({ post, more, links, children }: { post: Post; /** What to read next. */ more: Post[]; links: SiteLinks; children: ReactNode }) {
  return (
    <SiteFrame links={links} head={<SiteHead links={links} current="blog" />}>
      <article className="ui-band">
        <div className="ui-site-wrap ui-article">
          <Text size="small">
            <Link href={links.blog}>All articles</Link>
          </Text>
          <Badge>{post.topic}</Badge>
          <Text as="h1" size="display">
            {post.title}
          </Text>
          <Text as="p" size="lead" tone="muted">
            {post.excerpt}
          </Text>
          <div className="ui-article-by">
            <Avatar name={post.author} decorative />
            <span>
              <b>{post.author}</b>
              <Text as="span" size="small" tone="muted">
                <time dateTime={post.date.toISOString().slice(0, 10)}>{formatDate(post.date, true)}</time> · {post.minutes} min
              </Text>
            </span>
          </div>
          <Backdrop tint={post.tint} rounded className="ui-article-cover" aria-hidden="true">
            <Icon name={post.icon} />
          </Backdrop>
          <div className="ui-prose">{children}</div>
        </div>
      </article>
      {more.length > 0 ? (
        <Band tone="box" align="start" title="Read next">
          <div className="ui-posts ui-posts-more">
            {more.map((entry) => (
              <BlogCard key={entry.slug} post={entry} href={links.article(entry.slug)} />
            ))}
          </div>
        </Band>
      ) : null}
    </SiteFrame>
  );
}
