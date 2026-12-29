import { useRef, useState } from 'react';
import { Avatar } from '../components/Avatar';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { Field } from '../components/Field';
import { List, ListRow } from '../components/List';
import { Popover } from '../components/Popover';
import { Stack, Surface, Text } from '../components/Primitives';
import { Segmented } from '../components/Segmented';
import { Backdrop } from '../components/site/Backdrop';
import { Band } from '../components/site/Band';
import { Newsletter, type NewsletterProps } from '../components/site/Closing';
import { StatsBand } from '../components/site/Proof';
import { Timeline } from '../components/Timeline';
import { PageState, type PageStateProps } from './PageState';
import './examples.css';
import './CompanyStory.css';

const TITLE = 'The people behind Acme';
const GROUPS = ['All', 'Design', 'Engineering', 'Support'];

export type CompanyStoryProps = PageStateProps & {
  years: { id: string; year: string; title: string; note: string }[];
  team: { id: string; name: string; group: string; note: string }[];
  figures: { value: string; label: string }[];
  roles: { id: string; title: string; group: string; note: string }[];
  onSubscribe: NewsletterProps['onSubmit'];
};

export function CompanyStory({ loading, error, onRetry, years, team, figures, roles, onSubscribe }: CompanyStoryProps) {
  const [group, setGroup] = useState('All');
  const filter = useRef<HTMLDivElement>(null);
  const rolesKey = JSON.stringify(roles.map((role) => [role.id, role.title, role.group, role.note]));
  const [seenRoles, setSeenRoles] = useState(rolesKey);

  // A team picked for other roles says nothing about these.
  if (seenRoles !== rolesKey) {
    setSeenRoles(rolesKey);
    setGroup('All');
  }

  if (loading || error) {
    return (
      <Band>
        <PageState title={TITLE} loading={loading} error={error} onRetry={onRetry} />
      </Band>
    );
  }
  if (years.length === 0) {
    return (
      <Band>
        <Text as="h1" size="title">
          {TITLE}
        </Text>
        <EmptyState icon="clock" title="No story yet." />
      </Band>
    );
  }

  const shown = roles.filter((role) => group === 'All' || role.group === group);
  const showAll = () => {
    // The button goes away with the empty list: the focus moves to the option it chose.
    filter.current?.querySelector<HTMLButtonElement>('[role=radio]')?.focus();
    setGroup('All');
  };
  const subscribe: NewsletterProps['onSubmit'] = async (values) => {
    try {
      return await onSubscribe(values);
    } catch {
      return { message: 'Could not subscribe. Try again.' };
    }
  };

  return (
    <>
      <Band>
        <div className="ui-story-lead">
          <Backdrop tint={2} rounded className="ui-story-statement">
            <Text as="p" size="eyebrow">
              About us
            </Text>
            <Text as="h1" size="display">
              {TITLE}
            </Text>
            <Text as="p" size="lead">
              A demo company and sample roles, not job listings.
            </Text>
          </Backdrop>
          <Surface className="ui-story-years" padding={24}>
            <Text as="h2" size="heading">
              Our story
            </Text>
            <Timeline
              label="Our story"
              items={years.map((entry) => ({ id: entry.id, title: entry.title, time: entry.year, icon: 'spark' as const, tone: 'accent' as const, children: entry.note }))}
            />
          </Surface>
        </div>
      </Band>
      {figures.length > 0 ? (
        <Band tone="box" className="ui-story-figures">
          <Text as="h2" size="eyebrow" tone="accent">
            Example figures
          </Text>
          <StatsBand items={figures} />
        </Band>
      ) : null}
      <Band title="The team">
        {team.length > 0 ? (
          <div className="ui-story-team">
            {team.map((person) => (
              <Surface key={person.id} className="ui-story-person" padding={20}>
                <Avatar name={person.name} size="xl" decorative />
                <Text as="h3" size="subheading">
                  {person.name}
                </Text>
                <Text size="small" tone="muted">
                  {person.group}
                </Text>
                <Popover
                  label={person.name}
                  placement="bottom"
                  trigger={
                    <Button size="sm" aria-label={`About ${person.name}`}>
                      About
                    </Button>
                  }
                >
                  <Stack gap={4}>
                    <div className="ui-example-row">
                      <Avatar name={person.name} decorative />
                      <Text weight="medium">{person.name}</Text>
                    </div>
                    <Text size="small" tone="muted">
                      Works on: {person.note}
                    </Text>
                  </Stack>
                </Popover>
              </Surface>
            ))}
          </div>
        ) : (
          <EmptyState size="sm" icon="users" title="No team members." />
        )}
      </Band>
      <Band tone="box">
        <div className="ui-story-jobs">
          <Stack gap={16} align="start">
            <Text as="h2" size="title">
              Open roles
            </Text>
            {roles.length > 0 ? (
              <>
                <div ref={filter} className="ui-story-filter">
                  <Field group label="Team">
                    <Segmented options={GROUPS.map((value) => ({ value, label: value }))} value={group} onChange={setGroup} />
                  </Field>
                </div>
                <Text size="small" tone="muted" role="status">
                  {shown.length === 1 ? '1 role' : `${shown.length} roles`}
                </Text>
              </>
            ) : null}
          </Stack>
          <Surface padding={shown.length > 0 ? 0 : undefined}>
            {shown.length > 0 ? (
              <List inset aria-label="Open roles">
                {shown.map((role) => (
                  <ListRow key={role.id} title={role.title} description={role.note} trailing={<Badge>{role.group}</Badge>} />
                ))}
              </List>
            ) : roles.length > 0 ? (
              <EmptyState
                size="sm"
                icon="search"
                title="No roles on this team."
                action={
                  <Button size="sm" onClick={showAll}>
                    Show all
                  </Button>
                }
              />
            ) : (
              <EmptyState size="sm" icon="inbox" title="No open roles." />
            )}
          </Surface>
        </div>
      </Band>
      <Band title="Updates">
        <div className="ui-story-updates">
          <Newsletter label="Your email" note="Example only. No mail sent." onSubmit={subscribe} />
        </div>
      </Band>
    </>
  );
}
