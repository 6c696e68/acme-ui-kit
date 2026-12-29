import { Avatar } from '../components/Avatar';
import { Badge, Counter } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Switch } from '../components/Choice';
import { List, ListRow } from '../components/List';
import { Meter } from '../components/Meter';
import { Stack } from '../components/Primitives';
import { Band } from '../components/site/Band';
import { CtaBand, Faq, Newsletter, type NewsletterProps } from '../components/site/Closing';
import { FeatureGrid, FeatureSplit, StepsBlock, type Feature } from '../components/site/Features';
import { Hero } from '../components/site/Hero';
import { LogoCloud, StatsBand, Testimonials, type Testimonial } from '../components/site/Proof';
import type { IconName } from '../components/Icon';
import { SiteFrame, SiteHead, type SiteLinks } from './SiteFrame';

/** The product as a picture: real components with nothing behind them, so they are kept from the keyboard. */
function InboxPicture() {
  return (
    <div inert>
      <Card title="Today" description="Shop, 9 people" action={<Badge tone="positive" dot>All here</Badge>} flush>
        <List inset>
          <ListRow leading={<Avatar name="Ines Moreau" presence="online" />} title="Ines Moreau" description="The second box went out this morning." trailing={<Counter value={2} />} />
          <ListRow leading={<Avatar name="Orders" shape="square" />} title="Orders" description="New: 3 × Green tea, to Bremen" trailing={<Counter value={5} />} />
          <ListRow leading={<Avatar name="Tomás Rivera" presence="away" />} title="Tomás Rivera" description="Looks good to me. Shall we print it?" />
          <ListRow leading={<Avatar name="Aiko Tanaka" />} title="Aiko Tanaka" description="You: See you at ten." />
        </List>
      </Card>
    </div>
  );
}

export type LandingProps = {
  links: SiteLinks;
  features: Feature[];
  customers: Array<{ name: string; icon: IconName }>;
  figures: Array<{ value: string; label: string }>;
  steps: Array<{ title: string; text: string }>;
  quotes: Testimonial[];
  questions: Array<{ question: string; answer: string }>;
  onSubscribe: NewsletterProps['onSubmit'];
};

export function Landing({ links, features, customers, figures, steps, quotes, questions, onSubscribe }: LandingProps) {
  return (
    <SiteFrame links={links}>
      <Hero
        header={<SiteHead links={links} current="home" tone="backdrop" />}
        title="All your conversations in one calm place"
        note="Acme brings messages, orders and files together, and stays quiet when you do."
        actions={
          <>
            <Button size="lg" variant="light" href={links.register}>
              Start free
            </Button>
            <Button size="lg" variant="glass" href={links.pricing}>
              See the prices
            </Button>
          </>
        }
        small="Free for five people. No card needed."
        media={<InboxPicture />}
      />
      <Band>
        <LogoCloud label="At home in shops, studios and schools" items={customers} />
      </Band>
      <Band tone="box" eyebrow="Why Acme" title="The parts you notice are the ones that are not in the way">
        <FeatureGrid items={features} />
      </Band>
      <Band>
        <FeatureSplit
          eyebrow="Quiet"
          title="It knows when not to ring"
          note="Quiet hours are on from the first day. Whatever comes in waits until you look."
          points={['Different times for each day', 'Family can always get through', 'One press for a free afternoon']}
          media={
            <div inert>
              <Card title="Quiet hours">
                <Stack gap={14}>
                  <Switch labelPosition="start" label="Every evening" description="22:00 to 07:00" defaultChecked />
                  <Switch labelPosition="start" label="Weekends" description="All day" defaultChecked />
                  <Switch labelPosition="start" label="Let family through" />
                </Stack>
              </Card>
            </div>
          }
        />
        <FeatureSplit
          flip
          eyebrow="Room"
          title="Space for everything you send"
          note="Photos, plans, long recordings. Files stay as large as they were."
          points={['Up to 4 GB for a single file', 'Found by name, person or day']}
          media={
            <div inert>
              <Card title="Storage">
                <Stack gap={18}>
                  <Meter label="Photos" value={84} max={200} note="84 GB" />
                  <Meter label="Files" value={52} max={200} note="52 GB" />
                  <Meter label="Recordings" value={17} max={200} note="17 GB" />
                </Stack>
              </Card>
            </div>
          }
        />
      </Band>
      <Band tone="box">
        <StatsBand items={figures} />
      </Band>
      <Band title="Ready before the coffee is">
        <StepsBlock items={steps} />
      </Band>
      <Band tone="box" title="From people who use it every day">
        <Testimonials items={quotes} />
      </Band>
      <Band title="Good questions">
        <Faq items={questions} />
      </Band>
      <Band>
        <CtaBand
          title="Bring the first five people today"
          note="It is free, and it stays free."
          actions={
            <Button size="lg" variant="light" href={links.register}>
              Start free
            </Button>
          }
        />
      </Band>
      <Band tone="box" align="start" title="A letter once a month" note="What is new, and what we learned while making it.">
        <Newsletter onSubmit={onSubscribe} />
      </Band>
    </SiteFrame>
  );
}
