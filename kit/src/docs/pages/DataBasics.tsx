import { useState } from 'react';
import { Avatar, AvatarGroup } from '../../components/Avatar';
import { Badge, Counter } from '../../components/Badge';
import { Button, IconButton } from '../../components/Button';
import { Card, StatTile } from '../../components/Card';
import { Switch } from '../../components/Choice';
import { DescriptionList, List, ListRow } from '../../components/List';
import { Grid, Stack, Tile } from '../../components/Primitives';
import { Tag } from '../../components/Tag';
import { formatCompact, formatCurrency } from '../../lib/format';
import { DocPage, Example, Section } from '../Demo';

const TEAM = ['Maya Osei', 'Jonas Weber', 'Linh Dang', 'Sofia Marin', 'Omar Haddad', 'Priya Nair'];

export function DataBasics() {
  const [tags, setTags] = useState(['Wholesale', 'Priority', 'Net 30']);
  const [open, setOpen] = useState('Maya Osei');
  const [alerts, setAlerts] = useState(true);

  return (
    <DocPage title="Cards, lists and labels" lead="The parts most screens are made of: states, people, figures, rows and facts.">
      <Section title="Badges and tags" note="A badge tells a state. A tag is a value someone picked, and can be removed.">
        <Example code={`<Badge tone="positive" dot>Paid</Badge>
<Counter value={128} label="unread messages" />
<Tag onRemove={remove}>Wholesale</Tag>`} layout="column">
          <Stack direction="row" gap={8} wrap align="center">
            <Badge>Draft</Badge>
            <Badge tone="accent">In review</Badge>
            <Badge tone="positive" dot>
              Paid
            </Badge>
            <Badge tone="warning" icon="clock">
              Due today
            </Badge>
            <Badge tone="danger">Overdue</Badge>
            <Badge variant="outline">Archived</Badge>
          </Stack>
          <Stack direction="row" gap={8} wrap align="center">
            <Badge variant="solid">New</Badge>
            <Badge variant="solid" tone="accent">
              Beta
            </Badge>
            <Badge variant="solid" tone="positive">
              Live
            </Badge>
            <Badge variant="solid" tone="warning">
              Paused
            </Badge>
            <Badge variant="solid" tone="danger">
              Down
            </Badge>
            <Counter value={4} label="unread messages" />
            <Counter value={128} tone="danger" label="failed jobs" />
          </Stack>
          <Stack direction="row" gap={8} wrap align="center">
            {tags.map((tag) => (
              <Tag key={tag} onRemove={() => setTags(tags.filter((item) => item !== tag))}>
                {tag}
              </Tag>
            ))}
            {tags.length < 3 ? (
              <Button size="sm" variant="ghost" onClick={() => setTags(['Wholesale', 'Priority', 'Net 30'])}>
                Reset
              </Button>
            ) : null}
          </Stack>
        </Example>
      </Section>

      <Section title="Avatars" note="Without a picture the initials stand on a tint that stays the same for the same name.">
        <Example code={`<Avatar name="Maya Osei" size="lg" presence="online" />
<AvatarGroup max={4} label="Team">…</AvatarGroup>`}>
          <Avatar name="Maya Osei" size="xs" />
          <Avatar name="Jonas Weber" size="sm" />
          <Avatar name="Linh Dang" presence="online" />
          <Avatar name="Sofia Marin" size="lg" presence="away" />
          <Avatar name="Omar Haddad" size="xl" presence="busy" />
          <Avatar name="Acme" shape="square" size="lg" />
          <Avatar name="" />
          <AvatarGroup max={4} label="Team">
            {TEAM.map((name) => (
              <Avatar key={name} name={name} />
            ))}
          </AvatarGroup>
        </Example>
      </Section>

      <Section title="Figures" note="The change is a ratio. Set invert where less is better.">
        <Example layout="column" well code={`<StatTile label="Revenue" value="$48,210" delta={0.124} note="vs last week" />
<StatTile label="Refunds" value="1.8%" delta={0.06} invert />`}>
          <Grid min={200} gap={12}>
            <StatTile label="Revenue" value={formatCurrency(4821000)} delta={0.124} note="vs last week" icon="card" />
            <StatTile label="Visitors" value={formatCompact(128400)} delta={-0.031} note="vs last week" icon="users" />
            <StatTile label="Refund rate" value="1.8%" delta={0.06} invert note="vs last week" icon="refresh" />
            <StatTile label="Open tickets" value="12" delta={0} note="vs last week" icon="inbox" />
          </Grid>
        </Example>
      </Section>

      <Section title="Card and list" note="A row that opens something can be pressed anywhere; the control at its end still works on its own.">
        <Example layout="column" well code={`<Card title="Team" action={<Button size="sm">Invite</Button>} flush>
  <List inset>
    <ListRow title="Maya Osei" description="Owner" leading={<Avatar … />} onClick={open} />
  </List>
</Card>`}>
          <Grid min={300} gap={16}>
            <Card
              title="Team"
              description="Six people can see this workspace."
              action={
                <Button size="sm" variant="secondary" icon="user-plus">
                  Invite
                </Button>
              }
              flush
            >
              <List inset>
                {TEAM.slice(0, 4).map((name, index) => (
                  <ListRow
                    key={name}
                    title={name}
                    description={index === 0 ? 'Owner' : 'Member'}
                    leading={<Avatar name={name} decorative />}
                    selected={open === name}
                    onClick={() => setOpen(name)}
                    trailing={<IconButton icon="more" label={`More for ${name}`} size="sm" variant="ghost" />}
                  />
                ))}
              </List>
            </Card>
            <Stack gap={16}>
              <Card title="Order 10482" icon="receipt" footer="Placed by Maya Osei">
                <DescriptionList
                  items={[
                    { term: 'Status', value: <Badge tone="positive">Paid</Badge> },
                    { term: 'Total', value: formatCurrency(128450) },
                    { term: 'Ship to', value: '14 Harbour Street, Unit 3, Bristol' },
                    { term: 'Note', value: '' },
                  ]}
                />
              </Card>
              <Card>
                <List>
                  <ListRow title="Email alerts" description="When an order is refunded" leading={<Tile icon="bell" size="sm" tone="soft" />} trailing={<Switch aria-label="Email alerts" checked={alerts} onChange={setAlerts} />} />
                </List>
              </Card>
            </Stack>
          </Grid>
        </Example>
      </Section>
    </DocPage>
  );
}
