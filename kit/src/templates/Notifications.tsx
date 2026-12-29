import { useState } from 'react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { List, ListRow } from '../components/List';
import { Stack, Text, Tile, VisuallyHidden } from '../components/Primitives';
import { Segmented } from '../components/Segmented';
import { PageHeader } from '../components/Shell';
import type { IconName } from '../components/Icon';
import { isSameDay } from '../lib/dates';
import { formatRelative } from '../lib/format';
import { PageState, type PageStateProps } from './PageState';

export type Notice = { id: string; title: string; text: string; icon: IconName; at: Date; read: boolean; href: string };

type NotificationsDataProps = {
  notices: Notice[];
  now?: Date;
  /** These were read: one that was opened, or all. */
  onRead: (ids: string[]) => void;
};

export type NotificationsProps = PageStateProps & NotificationsDataProps;

/** What happened while somebody was away, today first. */
export function Notifications({ notices, now, onRead, loading, error, onRetry }: NotificationsProps) {
  if (error || loading) return <PageState title="Notifications" loading={loading} error={error} onRetry={onRetry} className="ui-narrow" />;
  return <NotificationsView notices={notices} now={now} onRead={onRead} />;
}

function NotificationsView({ notices, now = new Date(), onRead }: NotificationsDataProps) {
  const [list, setList] = useState(notices);
  const [only, setOnly] = useState<'all' | 'unread'>('all');
  const unread = list.filter((notice) => !notice.read);
  const shown = [...(only === 'unread' ? unread : list)].sort((a, b) => b.at.getTime() - a.at.getTime());
  const read = (ids: string[]) => {
    if (!ids.length) return;
    setList((before) => before.map((notice) => (ids.includes(notice.id) ? { ...notice, read: true } : notice)));
    onRead(ids);
  };
  const groups = [
    { title: 'Today', items: shown.filter((notice) => isSameDay(notice.at, now)) },
    { title: 'Earlier', items: shown.filter((notice) => !isSameDay(notice.at, now)) },
  ].filter((group) => group.items.length > 0);
  return (
    <Stack gap={20} className="ui-narrow">
      <PageHeader
        title="Notifications"
        note={unread.length ? `${unread.length} not read yet` : 'You have seen everything'}
        actions={
          <Button icon="checks" disabled={unread.length === 0} onClick={() => read(unread.map((notice) => notice.id))}>
            Mark all as read
          </Button>
        }
      />
      <div>
        <Segmented<'all' | 'unread'>
          aria-label="Show"
          value={only}
          onChange={setOnly}
          options={[
            { value: 'all', label: 'All' },
            { value: 'unread', label: 'Not read' },
          ]}
        />
      </div>
      {groups.length ? (
        groups.map((group) => (
          <Card key={group.title} level={2} title={group.title} flush>
            <List inset>
              {group.items.map((notice) => (
                <ListRow
                  key={notice.id}
                  href={notice.href}
                  onClick={() => read(notice.read ? [] : [notice.id])}
                  leading={<Tile icon={notice.icon} tone={notice.read ? 'soft' : 'accent'} />}
                  title={notice.title}
                  description={notice.text}
                  trailing={
                    <Text as="span" size="caption" tone="muted">
                      {notice.read ? null : <VisuallyHidden>Not read, </VisuallyHidden>}
                      {formatRelative(notice.at, now)}
                    </Text>
                  }
                />
              ))}
            </List>
          </Card>
        ))
      ) : (
        <Card>
          <EmptyState icon="bell" title={only === 'unread' ? 'All read' : 'Nothing yet'}>
            {only === 'unread' ? 'New ones appear here.' : 'When something happens, you will find it here.'}
          </EmptyState>
        </Card>
      )}
    </Stack>
  );
}
