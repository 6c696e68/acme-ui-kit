import { useRef, useState } from 'react';
import { Avatar, AvatarGroup } from '../components/Avatar';
import { Button } from '../components/Button';
import { StatTile } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { Surface, Text, Tile, VisuallyHidden } from '../components/Primitives';
import { Band } from '../components/site/Band';
import { AnnouncementBar, CookieBar } from '../components/site/Bars';
import { CtaBand } from '../components/site/Closing';
import type { Feature } from '../components/site/Features';
import { Hero } from '../components/site/Hero';
import { Slider } from '../components/Slider';
import { Tabs } from '../components/Tabs';
import { formatCurrency } from '../lib/format';
import { PageState, type PageStateProps } from './PageState';
import type { SiteLinks } from './SiteFrame';
import './examples.css';
import './ProductLaunch.css';

export type ProductLaunchProps = PageStateProps & {
  /** Monthly prices per person, in cents. The estimate reads the plan named "Team". */
  plans: { name: string; monthly: number }[];
  /** The stops of the tour; the text of each is shown in its preview. */
  features: Feature[];
  /** Names of the example team; their number is where the team size starts. */
  people: string[];
  links: SiteLinks;
  /** The answer to the cookie question, once. */
  onConsent: (accepted: boolean) => void;
};

const TITLE = 'A room for your team';
const MAX_SEATS = 50;
const seatsText = (count: number) => `${count} ${count === 1 ? 'person' : 'people'}`;

export function ProductLaunch({ loading, error, onRetry, ...data }: ProductLaunchProps) {
  if (loading || error) {
    return (
      <Band>
        <PageState title={TITLE} loading={loading} error={error} onRetry={onRetry} />
      </Band>
    );
  }
  if (data.features.length === 0) {
    return (
      <Band className="ui-launch-empty">
        <Text as="h1" size="title">
          {TITLE}
        </Text>
        <EmptyState title="Tour unavailable." action={<Button href={data.links.pricing}>See plans</Button>} />
      </Band>
    );
  }
  // New data starts the tour and the team size again.
  const identity = JSON.stringify([data.plans, data.features.map((feature) => [feature.icon, feature.title, String(feature.text)]), data.people]);
  return <Launch key={identity} {...data} />;
}

function Launch({ plans, features, people, links, onConsent }: Omit<ProductLaunchProps, keyof PageStateProps>) {
  const [tab, setTab] = useState('0');
  const [seats, setSeats] = useState(() => Math.min(MAX_SEATS, Math.max(1, people.length)));
  const [said, setSaid] = useState('');
  const [noted, setNoted] = useState(false);
  const note = useRef<HTMLParagraphElement>(null);

  const rate = plans.find((plan) => plan.name === 'Team')?.monthly;
  const priceOf = (count: number): string | null => (rate !== undefined && Number.isSafeInteger(rate) && rate >= 0 && Number.isSafeInteger(rate * count) ? formatCurrency(rate * count) : null);
  const price = priceOf(seats);

  const resize = (count: number) => {
    setSeats(count);
    const next = priceOf(count);
    setSaid(next === null ? '' : `${next} per month`);
  };

  // The bar takes its buttons with it, so the focus goes to the line that replaces it.
  const answer = (accepted: boolean) => {
    setNoted(true);
    onConsent(accepted);
    note.current?.focus();
  };

  const preview = (selected: number) => (
    <div className="ui-launch-tour">
      {[selected, ...features.map((_, index) => index).filter((index) => index !== selected)].map((index) => {
        const feature = features[index]!;
        const wide = index === selected;
        return (
          <Surface key={index} className={wide ? 'ui-launch-preview' : 'ui-launch-tile'}>
            {wide ? (
              <div className="ui-example-art ui-launch-art" aria-hidden="true">
                <Tile icon={feature.icon} tone="accent" size="lg" />
              </div>
            ) : (
              <Tile icon={feature.icon} tone="soft" />
            )}
            <Text as="h2" size={wide ? 'title' : 'subheading'}>
              {feature.title}
            </Text>
            <Text as="p" tone="muted">
              {feature.text}
            </Text>
            {wide ? (
              <AvatarGroup label="Example team" max={4}>
                {people.map((name, at) => (
                  <Avatar key={`${at}-${name}`} name={name} />
                ))}
              </AvatarGroup>
            ) : null}
          </Surface>
        );
      })}
    </div>
  );

  return (
    <>
      <AnnouncementBar href={links.pricing}>Compare plans</AnnouncementBar>
      <Hero
        layout="center"
        title={TITLE}
        level={1}
        actions={
          <Button variant="light" href={links.register}>
            Start free
          </Button>
        }
      />
      <Band>
        <Tabs label="Tour" variant="pill" className="ui-launch-tabs" value={tab} onChange={setTab} items={features.map((feature, index) => ({ value: String(index), label: feature.title, content: preview(index) }))} />
      </Band>
      <Band tone="box" title="Size your team">
        <div className="ui-launch-cost">
          <Surface className="ui-launch-seats">
            <Text as="p" weight="medium">
              {seatsText(seats)}
            </Text>
            <Slider min={1} max={MAX_SEATS} step={1} value={seats} onChange={resize} format={seatsText} aria-label="Team size" />
          </Surface>
          {price === null ? (
            <Surface className="ui-launch-seats">
              <Text as="p">Team price unavailable.</Text>
            </Surface>
          ) : (
            <StatTile label="Team, per month" value={price} />
          )}
        </div>
        <VisuallyHidden as="p">
          <span aria-live="polite">{said}</span>
        </VisuallyHidden>
      </Band>
      <Band>
        <div className="ui-example-stack">
          <CtaBand
            title="Ready to compare?"
            actions={
              <Button variant="light" href={links.pricing}>
                See plans
              </Button>
            }
          />
          <CookieBar fixed={false} className="ui-launch-consent" onAccept={() => answer(true)} onReject={() => answer(false)}>
            Example preferences only. Nothing is stored.
          </CookieBar>
          <p ref={note} className="ui-launch-note" role="status" tabIndex={-1}>
            {noted ? 'Preference noted.' : ''}
          </p>
        </div>
      </Band>
    </>
  );
}
