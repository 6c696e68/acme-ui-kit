import { Button } from '../../components/Button';
import type { IconName } from '../../components/Icon';
import { Stack, Text, Tile } from '../../components/Primitives';
import { Backdrop } from '../../components/site/Backdrop';
import { DocPage, Section } from '../Demo';
import { routeHref } from '../router';

export type OverviewCard = { path: string; title: string; note: string; icon: IconName };

export type OverviewProps = { groups: Array<{ title: string; cards: OverviewCard[] }> };

/** The start page: what the kit holds, as cards that lead to each page. */
export function Overview({ groups }: OverviewProps) {
  const first = groups[0]?.cards[0];
  return (
    <DocPage
      title="Acme UI Kit"
      lead="React components for websites, web apps and admin screens. They carry the look of the Acme and Relay pages: the same tokens, the same measures, the same motion, in light and dark."
    >
      <Backdrop tint={1} rounded style={{ padding: 'clamp(24px, 5vw, 48px)' }}>
        <Stack gap={18} align="start">
          <Text size="eyebrow">Built on tokens</Text>
          <Text size="display" as="p">
            One system, every screen
          </Text>
          <Text size="lead" style={{ maxWidth: '56ch' }}>
            Forms, tables, charts, overlays, navigation, marketing blocks and full page templates. Nothing in a style sheet is a raw value, so a new component can only be built from what is already here.
          </Text>
          <Stack direction="row" gap={10} wrap>
            {first ? (
              <Button variant="light" size="lg" href={routeHref(first.path)} iconEnd="arrow-right">
                Start with {first.title.toLowerCase()}
              </Button>
            ) : null}
            <Button variant="glass" size="lg" href={routeHref('/templates/dashboard')}>
              Open a template
            </Button>
          </Stack>
        </Stack>
      </Backdrop>

      {groups.map((group) => (
        <Section key={group.title} title={group.title}>
          <div className="doc-cards">
            {group.cards.map((card) => (
              <a key={card.path} className="doc-card" href={routeHref(card.path)}>
                <Tile icon={card.icon} tone="soft" />
                <div>
                  <Text weight="semibold">{card.title}</Text>
                  <p>{card.note}</p>
                </div>
              </a>
            ))}
          </div>
        </Section>
      ))}
    </DocPage>
  );
}
