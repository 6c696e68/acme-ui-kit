import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Tile } from '../../components/Primitives';
import { AnnouncementBar, CookieBar } from '../../components/site/Bars';
import { BlogCard } from '../../components/site/Blog';
import { CtaBand, Faq, Newsletter } from '../../components/site/Closing';
import { FeatureGrid, FeatureSplit, StepsBlock } from '../../components/site/Features';
import { Hero } from '../../components/site/Hero';
import { PricingTable } from '../../components/site/Pricing';
import { LogoCloud, StatsBand, Testimonials } from '../../components/site/Proof';
import { SiteFooter } from '../../components/site/SiteFooter';
import { SiteHeader, type SiteLink } from '../../components/site/SiteHeader';
import { useToast } from '../../components/Toast';
import { customers, features, figures, plans, posts, questions, quotes, steps } from '../../demo/site';
import { DocPage, Example, Section } from '../Demo';
import { routeHref } from '../router';

const HERE = routeHref('/site/blocks');
const LINKS = ['Product', 'Pricing', 'Blog'].map((label, index) => ({ label, href: HERE, current: index === 0 }));
const MENU_LINKS: SiteLink[] = [
  {
    label: 'Product',
    href: HERE,
    current: true,
    menu: [
      {
        title: 'Product',
        links: [
          { label: 'Inbox', href: HERE, note: 'Every message in one place', icon: 'chat', current: true },
          { label: 'Quiet hours', href: HERE, note: 'It knows when not to ring', icon: 'clock' },
        ],
      },
      {
        title: 'More',
        links: [
          { label: 'Guides', href: HERE, note: 'Set up in five minutes', icon: 'doc' },
          { label: 'Teams', href: HERE, note: 'Share with the people you work with', icon: 'users' },
        ],
      },
    ],
    foot: { label: 'See all features', href: HERE },
  },
  {
    label: 'Pricing',
    href: HERE,
    menu: [
      {
        title: 'Plans',
        links: [
          { label: 'Home', href: HERE, note: 'Free for five people' },
          { label: 'Studio', href: HERE, note: 'One price for the whole team' },
        ],
      },
    ],
    foot: { label: 'Compare plans', href: HERE },
  },
  { label: 'Blog', href: HERE },
];
const MENU_CODE = `<SiteHeader
  brand={brand}
  links={[
    {
      label: 'Product',
      href: '#',
      current: true,
      menu: [
        { title: 'Product', links: [{ label: 'Inbox', href: '#', note: 'Every message in one place', icon: 'chat', current: true }] },
        { title: 'More', links: [{ label: 'Guides', href: '#', note: 'Set up in five minutes', icon: 'doc' }] },
      ],
      foot: { label: 'See all features', href: '#' },
    },
    {
      label: 'Pricing',
      href: '#',
      menu: [{ title: 'Plans', links: [{ label: 'Home', href: '#', note: 'Free for five people' }] }],
    },
    { label: 'Blog', href: '#' },
  ]}
/>`;
const brand = (
  <>
    <Tile icon="mark" tone="accent" />
    <span>Acme</span>
  </>
);

export function SiteBlocks() {
  const { toast } = useToast();
  const say = (title: string) => () => void toast({ title });
  return (
    <DocPage title="Website blocks" lead="The bands a website is made of. Stack them in a page, or start from the Landing, Pricing and Blog templates.">
      <Section title="Head and hero" note="The head stays in view on a page, or lies over the backdrop of a hero. Below 900 px its links move behind a button.">
        <Example title="AnnouncementBar and SiteHeader" layout="block" flush>
          <AnnouncementBar href={HERE} onClose={() => undefined}>
            Quiet hours are here
          </AnnouncementBar>
          <SiteHeader brand={brand} links={LINKS} actions={<Button variant="primary">Start free</Button>} />
        </Example>
        <Example title="SiteHeader with menus" layout="block" flush code={MENU_CODE}>
          <SiteHeader brand={brand} links={MENU_LINKS} />
        </Example>
        <Example title="Hero" layout="block" flush code={'<Hero title="…" note="…" actions={<Button size="lg" variant="light">Start free</Button>} media={<Product />} />'}>
          <Hero
            level={2}
            header={<SiteHeader tone="backdrop" brand={brand} links={LINKS} actions={<Button variant="light">Start free</Button>} />}
            title="One promise, said once"
            note="A line that says for whom it is and what gets better."
            actions={
              <>
                <Button size="lg" variant="light">
                  Start free
                </Button>
                <Button size="lg" variant="glass">
                  See how it works
                </Button>
              </>
            }
            small="No card needed."
          />
        </Example>
        <Example title="Hero, split" layout="block" flush>
          <Hero
            level={2}
            layout="split"
            tint={5}
            eyebrow="New"
            title="Text and product, side by side"
            note="On a narrow screen the product follows the text."
            actions={
              <Button size="lg" variant="light">
                Have a look
              </Button>
            }
            media={
              <Card title="The product" action={<Badge tone="positive">Live</Badge>}>
                Put a real screen here, not a drawing of one.
              </Card>
            }
          />
        </Example>
      </Section>
      <Section title="Reasons" note="Six short ones in a grid, or one told in full.">
        <Example title="FeatureGrid" layout="block">
          <FeatureGrid items={features} />
        </Example>
        <Example title="FeatureSplit" layout="block">
          <FeatureSplit eyebrow="Quiet" title="It knows when not to ring" note="Whatever comes in waits until you look." points={['Different times for each day', 'Family can always get through']} media={<Card title="Quiet hours">22:00 to 07:00, every day.</Card>} />
        </Example>
        <Example title="StepsBlock" layout="block">
          <StepsBlock items={steps} />
        </Example>
      </Section>
      <Section title="Proof" note="Names, figures and voices. Use real ones.">
        <Example title="LogoCloud" layout="block">
          <LogoCloud label="At home in shops, studios and schools" items={customers} />
        </Example>
        <Example title="StatsBand" layout="block">
          <StatsBand items={figures} />
        </Example>
        <Example title="Testimonials" layout="block" well>
          <Testimonials items={quotes} />
        </Example>
      </Section>
      <Section title="Prices" note="The yearly price is shown for one month, with the whole sum below it, so nobody is surprised at the till.">
        <Example title="PricingTable" layout="block" well>
          <PricingTable plans={plans.map((plan) => ({ ...plan, action: (billing) => <Button block variant={plan.featured ? 'primary' : 'secondary'} onClick={say(`${plan.name}, ${billing}`)}>{`Choose ${plan.name}`}</Button> }))} />
        </Example>
      </Section>
      <Section title="Questions and last words">
        <Example title="Faq" layout="block">
          <Faq items={questions} />
        </Example>
        <Example title="CtaBand" layout="block">
          <CtaBand title="Bring the first five people today" note="It is free, and it stays free." actions={<Button size="lg" variant="light">Start free</Button>} />
        </Example>
        <Example title="Newsletter" layout="block">
          <Newsletter onSubmit={() => new Promise<void>((resolve) => setTimeout(resolve, 900))} />
        </Example>
      </Section>
      <Section title="Articles">
        <Example title="BlogCard" layout="block" well>
          <div className="ui-posts">
            {posts.slice(0, 3).map((post, index) => (
              <BlogCard key={post.slug} post={post} href={routeHref(`/templates/article?slug=${post.slug}`)} wide={index === 0} />
            ))}
          </div>
        </Example>
      </Section>
      <Section title="Bars and foot">
        <Example title="CookieBar" layout="center" well>
          <CookieBar fixed={false} onAccept={say('Allowed')} onReject={say('Not allowed')} />
        </Example>
        <Example title="SiteFooter" layout="block" flush>
          <SiteFooter
            brand={brand}
            note="Conversations that stay yours."
            groups={[
              { title: 'Product', links: LINKS },
              { title: 'Company', links: ['About', 'Work with us', 'Press'].map((label) => ({ label, href: HERE })) },
              { title: 'Help', links: ['Guides', 'Status', 'Contact'].map((label) => ({ label, href: HERE })) },
            ]}
            legal="© Acme"
          />
        </Example>
      </Section>
    </DocPage>
  );
}
