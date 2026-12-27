import { useEffect } from 'react';
import { useToast } from '../../components/Toast';
import { comparison, customers, features, figures, plans, posts, questions, quotes, steps } from '../../demo/site';
import { BlogIndex, BlogPost } from '../../templates/Blog';
import { Landing } from '../../templates/Landing';
import { PricingPage } from '../../templates/PricingPage';
import type { SiteLinks } from '../../templates/SiteFrame';
import { NotFoundDemo } from './TemplatesAccount';
import { routeHref, useRouteQuery } from '../router';

const LINKS: SiteLinks = {
  home: routeHref('/templates/landing'),
  pricing: routeHref('/templates/pricing'),
  blog: routeHref('/templates/blog'),
  login: routeHref('/templates/login'),
  register: routeHref('/templates/register'),
  article: (slug) => routeHref(`/templates/article?slug=${slug}`),
};

const useSubscribe = () => {
  const { toast } = useToast();
  return async () => {
    await new Promise((resolve) => setTimeout(resolve, 900));
    toast({ tone: 'positive', title: 'Welcome to the letter' });
  };
};

export function LandingDemo() {
  return <Landing links={LINKS} features={features} customers={customers} figures={figures} steps={steps} quotes={quotes} questions={questions} onSubscribe={useSubscribe()} />;
}

export function PricingDemo() {
  return <PricingPage links={LINKS} plans={plans} comparison={comparison} questions={questions} />;
}

export function BlogDemo() {
  return <BlogIndex links={LINKS} posts={posts} onSubscribe={useSubscribe()} />;
}

export function ArticleDemo() {
  const slug = useRouteQuery('slug');
  const post = slug === null ? posts[0] : posts.find((entry) => entry.slug === slug);
  // The body is the same for every article of the demo.
  // In braces: new browsers answer scrollTo with a promise, and an effect may only return a clean-up.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);
  if (!post) return <NotFoundDemo />;
  return (
    <BlogPost key={post.slug} links={LINKS} post={post} more={posts.filter((entry) => entry !== post).slice(0, 3)}>
      <p>Most apps treat silence as a setting. You find it in the third menu, after the first bad night. We wanted it the other way round: quiet first, noise when you ask for it.</p>
      <h2>What people told us</h2>
      <p>We asked forty shops and families when they last switched a phone off to get away from messages. Nearly all of them had done it that week.</p>
      <blockquote>I do not want fewer messages. I want them at a time that is mine.</blockquote>
      <h2>What we changed</h2>
      <ul>
        <li>From ten in the evening to seven in the morning nothing makes a sound.</li>
        <li>Whatever comes in is there when you look, in the order it came.</li>
        <li>People you name can always get through.</li>
      </ul>
      <h2>What is left to you</h2>
      <p>
        The times, the days and the exceptions. All of it is on one page, in <a href={routeHref('/templates/settings')}>your settings</a>.
      </p>
    </BlogPost>
  );
}
