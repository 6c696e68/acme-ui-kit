import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { ToastProvider } from '../components/Toast';
import { board, calendars, conversations, events, files, notifications, people, ROOM, tasks } from '../demo/app';
import { TODAY } from '../demo/data';
import { formatBytes } from '../lib/format';
import { CalendarPage } from './CalendarPage';
import { Files, pathTo, sizeOf, withContents } from './Files';
import { Inbox } from './Inbox';
import { KanbanPage } from './KanbanPage';
import { Notifications } from './Notifications';
import { Onboarding } from './Onboarding';

describe('Onboarding', () => {
  it('counts what is done and ends when all is', () => {
    const onDone = vi.fn();
    render(<Onboarding name="Maya Lindqvist" tasks={tasks} onDone={onDone} homeHref="#home" />);
    expect(screen.getByText('1 of 4 done')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Allow' }));
    expect(screen.getByText('2 of 4 done')).toBeTruthy();
    expect(onDone).toHaveBeenCalledWith('t4');
    for (const button of screen.getAllByRole('button', { name: /^Done: / })) fireEvent.click(button);
    expect(screen.getByText('4 of 4 done')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Open the workspace' })).toBeTruthy();
  });
});

describe('Inbox', () => {
  it('opens a conversation, clears what was unread, and sends', async () => {
    const onSend = vi.fn(async () => undefined);
    render(<Inbox conversations={conversations} onSend={onSend} />);
    expect(screen.getByText('Choose a conversation')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Jonas Weber' }));
    expect(screen.queryByText('2')).toBeNull();
    fireEvent.change(screen.getByRole('textbox', { name: 'Message to Jonas Weber' }), { target: { value: 'On the shelf, please' } });
    await act(async () => void fireEvent.submit(screen.getByRole('textbox', { name: 'Message to Jonas Weber' }).closest('form') as HTMLFormElement));
    expect(onSend).toHaveBeenCalledWith('jonas', 'On the shelf, please');
    expect(within(screen.getByRole('log')).getByText('On the shelf, please')).toBeTruthy();
    expect(within(screen.getByRole('log')).getByText(/Sent/)).toBeTruthy();
  });

  it('keeps a message that did not leave', async () => {
    render(<Inbox conversations={conversations} defaultOpen="omar" onSend={() => Promise.reject(new Error('offline'))} />);
    const box = screen.getByRole('textbox', { name: 'Message to Omar Haddad' });
    fireEvent.change(box, { target: { value: 'Hello' } });
    await act(async () => void fireEvent.submit(box.closest('form') as HTMLFormElement));
    expect(within(screen.getByRole('log')).getByText('Hello')).toBeTruthy();
    expect(within(screen.getByRole('log')).getByText(/Not sent/)).toBeTruthy();
  });
});

describe('Files', () => {
  const page = () => render(<Files files={files} room={ROOM} person="Maya" onUpload={async () => undefined} onCreateFolder={async () => undefined} onDelete={async () => undefined} />, { wrapper: ToastProvider });

  it('adds up what is in a folder, however deep', () => {
    expect(withContents(files, 'f1').map((file) => file.id).sort()).toEqual(['f1', 'f2', 'f4', 'f5', 'f6']);
    expect(sizeOf(files, 'f1')).toBe(sizeOf(files, 'f4') + sizeOf(files, 'f2'));
    expect(pathTo(files, 'f2').map((file) => file.name)).toEqual(['Pictures', 'Tasting box']);
  });

  it('goes into a folder and back out', () => {
    page();
    fireEvent.click(screen.getByRole('button', { name: 'Pictures' }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Pictures');
    expect(screen.getByRole('button', { name: 'broken-cup.jpg' })).toBeTruthy();
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Folders' })).getByRole('button', { name: 'Files' }));
    expect(screen.queryByRole('button', { name: 'broken-cup.jpg' })).toBeNull();
  });

  it('refuses a folder name that is taken', async () => {
    page();
    fireEvent.click(screen.getByRole('button', { name: 'New folder' }));
    const name = screen.getByLabelText('Name');
    fireEvent.change(name, { target: { value: 'pictures' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create' }));
    expect(screen.getByText('There is already something with this name.')).toBeTruthy();
    fireEvent.change(name, { target: { value: 'Labels' } });
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Create' })));
    expect(screen.getByRole('button', { name: 'Labels' })).toBeTruthy();
  });

  it('deletes a folder with what is in it, and frees the room', async () => {
    page();
    const total = files.reduce((sum, file) => sum + file.size, 0);
    expect(screen.getByText(`${formatBytes(total)} of ${formatBytes(ROOM)}`)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'More for Pictures' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
    expect(screen.getByText(/With it go 4 things/)).toBeTruthy();
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Delete' })));
    expect(screen.getByText(`${formatBytes(total - sizeOf(files, 'f1'))} of ${formatBytes(ROOM)}`)).toBeTruthy();
  });
});

describe('Notifications', () => {
  it('counts the unread ones and marks them', () => {
    const onRead = vi.fn();
    render(<Notifications notices={notifications} onRead={onRead} />);
    expect(screen.getByText('3 not read yet')).toBeTruthy();
    fireEvent.click(screen.getByRole('link', { name: 'Jonas wrote to you' }));
    expect(screen.getByText('2 not read yet')).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Not read' }));
    expect(screen.queryByText('Jonas wrote to you')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Mark all as read' }));
    expect(screen.getByText('All read')).toBeTruthy();
    expect(onRead).toHaveBeenLastCalledWith(['n1', 'n3']);
  });
});

describe('CalendarPage', () => {
  it('adds an event to the chosen day and shows it there', async () => {
    const onAdd = vi.fn(async () => undefined);
    render(<CalendarPage events={events} sources={calendars} today={TODAY} onAdd={onAdd} />);
    fireEvent.click(screen.getByRole('button', { name: 'New event' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(onAdd).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Clean the window' } });
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Add' })));
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(screen.getAllByText('Clean the window').length).toBeGreaterThan(0);
  });

  it('hides a calendar that is switched off', () => {
    render(<CalendarPage events={events} sources={calendars} today={TODAY} onAdd={async () => undefined} />);
    expect(screen.getAllByText('Plan next week').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Team' }));
    expect(screen.queryByText('Plan next week')).toBeNull();
    expect(screen.getByText('Nothing planned')).toBeTruthy();
  });
});

describe('KanbanPage', () => {
  it('adds, changes and deletes a card', () => {
    const onChange = vi.fn();
    render(<KanbanPage title="Board" columns={board} people={people} onChange={onChange} />);
    expect(screen.getByText('6 cards')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'New card' }));
    fireEvent.change(screen.getByLabelText('What is to be done'), { target: { value: 'Buy string' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add the card' }));
    expect(screen.getByText('7 cards')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Buy string'));
    fireEvent.change(screen.getByLabelText('What is to be done'), { target: { value: 'Buy paper string' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    fireEvent.click(screen.getByLabelText('Buy paper string'));
    fireEvent.click(screen.getByRole('button', { name: 'Delete the card' }));
    expect(screen.getByText('6 cards')).toBeTruthy();
    expect(onChange).toHaveBeenCalledTimes(3);
  });
});
