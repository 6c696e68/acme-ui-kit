import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Field } from '../../components/Field';
import { Input } from '../../components/Input';
import { Surface, Text, Tile } from '../../components/Primitives';
import { BentoGrid, BentoTile } from '../../components/site/Bento';
import { ComparisonTable } from '../../components/site/Comparison';
import { ContactBlock } from '../../components/site/Contact';
import { DeviceFrame } from '../../components/site/DeviceFrame';
import { TeamGrid } from '../../components/site/Team';
import { DocPage, Example, Section } from '../Demo';

const HERE = '#/site/more';

const plans = [
  { name: 'Free', note: 'For one person', action: <Button size="sm" variant="secondary" href={HERE}>Start free</Button> },
  { name: 'Team', note: 'For a small studio', featured: true, action: <Button size="sm" variant="primary" href={HERE}>Choose Team</Button> },
  { name: 'Studio', note: 'For a busy office', action: <Button size="sm" variant="secondary" href={HERE}>Talk to us</Button> },
];

const groups = [
  {
    title: 'Workspace',
    rows: [
      { what: 'People', hint: 'How many can join', values: ['1', '10', 'Unlimited'] },
      { what: 'Shared inbox', hint: 'One place for every message', values: [false, true, true] },
      { what: 'Quiet hours', hint: 'Hold notices until morning', values: [true, true, true] },
    ],
  },
  {
    title: 'Support',
    rows: [
      { what: 'Help by email', values: [true, true, true] },
      { what: 'Reply time', hint: 'On a working day', values: ['3 days', '1 day', '4 hours'] },
      { what: 'Onboarding call', values: [false, false] },
    ],
  },
];

const people = [
  { name: 'Maya Lin', role: 'Design', text: 'Shapes the screens and the words on them.', href: HERE },
  { name: 'Jonas Weber', role: 'Engineering', text: 'Keeps the calls clear on a bad line.' },
  { name: 'Priya Shah', role: 'Support', text: 'Answers before the question is finished.', href: HERE },
  { name: 'Tomas Novak', role: 'Founder', text: 'Started Acme from a shared kitchen table.' },
];

const ways = [
  { icon: 'mail' as const, title: 'Email', text: 'hello@acme.example', href: 'mailto:hello@acme.example' },
  { icon: 'chat' as const, title: 'Chat', text: 'Weekdays, 9 to 18', href: HERE },
  { icon: 'pin' as const, title: 'Visit', text: '12 Market Street, Bristol' },
];

export function SiteMore() {
  return (
    <DocPage title="More blocks" lead="Layouts for a richer page: a mosaic of tiles, a comparison table, the team, ways to get in touch and a frame around a screen.">
      <Section title="Bento" note="Three columns on a wide block, two below 60 rem and one below 40 rem.">
        <Example title="BentoGrid and BentoTile" layout="block" well>
          <BentoGrid>
            <BentoTile icon="spark" title="One promise" text="Said once, at the top." span={2} />
            <BentoTile icon="clock" title="Quiet hours" text="Nothing rings at night." tall />
            <BentoTile title="On a chapter backdrop" text="Tint takes the colour of the page." tint={2} />
            <BentoTile icon="users" title="Made for a team" text="Everyone shares one inbox." span={1} href={HERE} />
            <BentoTile icon="shield" title="Stays private" text="No advertising, ever." span={3} />
          </BentoGrid>
        </Example>
      </Section>
      <Section title="Comparison" note="A real table: the first column stays in view while the plans scroll sideways.">
        <Example title="ComparisonTable" layout="block">
          <ComparisonTable
            label="What each plan has"
            plans={plans}
            groups={groups}
          />
        </Example>
      </Section>
      <Section title="Team">
        <Example title="TeamGrid" layout="block" well>
          <TeamGrid people={people} min={220} />
        </Example>
      </Section>
      <Section title="Contact">
        <Example title="ContactBlock with a form" layout="block" well>
          <ContactBlock title="Say hello" note="We answer on the same working day." ways={ways}>
            <Card title="Send a message">
              <Field label="Your email">
                <Input type="email" placeholder="name@example.com" />
              </Field>
              <Field label="How can we help?">
                <Input placeholder="A sentence is enough." />
              </Field>
              <Button variant="primary">Send</Button>
            </Card>
          </ContactBlock>
        </Example>
        <Example title="ContactBlock without a form" layout="block" well>
          <ContactBlock title="Other ways" ways={ways} />
        </Example>
      </Section>
      <Section title="Device frames" note="The frame is decoration and hidden from assistive technology; the screen inside is not.">
        <Example title="Phone, tablet and browser" layout="row" well>
          <DeviceFrame kind="phone" label="Acme on a phone">
            <Surface variant="plain" padding={16}>
              <Tile icon="mark" tone="accent" />
              <Text as="p" size="subheading">
                Acme
              </Text>
              <Text as="p" size="small" tone="muted">
                A quiet inbox in your pocket.
              </Text>
            </Surface>
          </DeviceFrame>
          <DeviceFrame kind="tablet" label="Acme on a tablet">
            <Surface variant="box" padding={20}>
              <Badge tone="positive">Live</Badge>
              <Text as="p" size="subheading">
                Today
              </Text>
              <Text as="p" size="small" tone="muted">
                Three conversations wait for you.
              </Text>
            </Surface>
          </DeviceFrame>
          <DeviceFrame kind="browser" address="acme.example/pricing" label="Acme in a browser">
            <Surface variant="plain" padding={24}>
              <Text as="p" size="heading">
                Prices that fit on one page
              </Text>
              <Text as="p" size="small" tone="muted">
                Start free. Pay when it has become useful.
              </Text>
            </Surface>
          </DeviceFrame>
        </Example>
      </Section>
    </DocPage>
  );
}
