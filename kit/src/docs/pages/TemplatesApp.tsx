import type { ReactNode } from 'react';
import { profile } from '../../demo/account';
import { board, calendars, conversations, events, files, notifications, people, ROOM, tasks } from '../../demo/app';
import { TODAY } from '../../demo/data';
import { AppFrame } from '../../templates/AppFrame';
import { CalendarPage } from '../../templates/CalendarPage';
import { Files } from '../../templates/Files';
import { Inbox } from '../../templates/Inbox';
import { KanbanPage } from '../../templates/KanbanPage';
import { Notifications } from '../../templates/Notifications';
import { Onboarding } from '../../templates/Onboarding';
import { SHELL_COMPACT_QUERY } from '../../components/Shell';
import { APP_NAV } from '../demoNav';
import { routeHref } from '../router';

const wait = (time = 700) => new Promise<void>((resolve) => setTimeout(resolve, time));

function Frame({ current, title, flush, children }: { current: string; title: string; flush?: boolean; children: ReactNode }) {
  return (
    <AppFrame nav={APP_NAV} current={current} title={title} person={profile.name} flush={flush}>
      {children}
    </AppFrame>
  );
}

export function StartDemo() {
  return (
    <Frame current="start" title="First steps">
      <Onboarding name={profile.name} tasks={tasks} onDone={() => undefined} homeHref={routeHref('/templates/dashboard')} />
    </Frame>
  );
}

export function InboxDemo() {
  return (
    <Frame current="inbox" title="Inbox" flush>
      <Inbox conversations={conversations} defaultOpen={window.matchMedia(SHELL_COMPACT_QUERY).matches ? null : 'jonas'} onSend={() => wait()} />
    </Frame>
  );
}

export function FilesDemo() {
  return (
    <Frame current="files" title="Files">
      <Files files={files} room={ROOM} person={profile.name} onUpload={() => wait(1200)} onCreateFolder={() => wait(300)} onDelete={() => wait()} />
    </Frame>
  );
}

export function NotificationsDemo() {
  return (
    <Frame current="notifications" title="Notifications">
      <Notifications notices={notifications} onRead={() => undefined} />
    </Frame>
  );
}

export function CalendarDemo() {
  return (
    <Frame current="calendar" title="Calendar">
      <CalendarPage events={events} sources={calendars} today={TODAY} onAdd={() => wait(400)} />
    </Frame>
  );
}

export function BoardDemo() {
  return (
    <Frame current="board" title="Board">
      <KanbanPage title="The shop, this month" columns={board} people={people} onChange={() => undefined} />
    </Frame>
  );
}
