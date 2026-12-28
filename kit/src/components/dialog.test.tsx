import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { CommandPalette, filterCommands, type Command } from './CommandPalette';
import { ConfirmDialog, Dialog } from './Dialog';
import { ToastProvider, useToast, type ToastOptions } from './Toast';

afterEach(() => vi.useRealTimers());

function Host() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Edit</button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Edit name" footer={<button>Save</button>}>
        <input aria-label="Name" />
      </Dialog>
    </>
  );
}

const openHost = () => {
  render(<Host />);
  const trigger = screen.getByRole('button', { name: 'Edit' });
  trigger.focus();
  fireEvent.click(trigger);
  return trigger;
};

describe('Dialog', () => {
  it('starts at its content, keeps Tab inside and gives the focus back', () => {
    const trigger = openHost();
    const field = screen.getByRole('textbox', { name: 'Name' });
    expect(document.activeElement).toBe(field);
    fireEvent.keyDown(field, { key: 'Tab', shiftKey: true });
    const close = screen.getByRole('button', { name: 'Close' });
    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(close, { key: 'Tab' });
    expect(document.activeElement).toBe(field);
    fireEvent.keyDown(field, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('closes on a press on the scrim but not on the panel, and holds the page still meanwhile', () => {
    openHost();
    const dialog = screen.getByRole('dialog', { name: 'Edit name' });
    expect(document.documentElement.style.overflow).toBe('hidden');
    fireEvent.pointerDown(dialog);
    expect(screen.queryByRole('dialog')).toBeTruthy();
    fireEvent.pointerDown(dialog.parentElement as Element);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('cannot be waved away when it is not dismissable', () => {
    const onClose = vi.fn();
    render(<Dialog open onClose={onClose} title="Terms" dismissable={false} />);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
  });
});

describe('ConfirmDialog', () => {
  it('starts on Cancel when it is dangerous', () => {
    render(<ConfirmDialog open danger title="Delete project?" onClose={() => {}} onConfirm={() => {}} />);
    expect(screen.getByRole('alertdialog')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancel' }));
  });

  it('stays open and says why when the action fails, and closes when it works', async () => {
    const onClose = vi.fn();
    const onConfirm = vi.fn().mockRejectedValueOnce(new Error('The server is busy.')).mockResolvedValueOnce(undefined);
    render(<ConfirmDialog open title="Publish?" confirmLabel="Publish" onClose={onClose} onConfirm={onConfirm} />);
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
    expect((await screen.findByRole('alert')).textContent).toBe('The server is busy.');
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });
});

let show: (options: ToastOptions) => number;
function Grab() {
  show = useToast().toast;
  return null;
}

describe('toasts', () => {
  it('leave after their time, but not under the pointer', () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <Grab />
      </ToastProvider>,
    );
    act(() => void show({ title: 'Saved', duration: 1000 }));
    act(() => void vi.advanceTimersByTime(600));
    fireEvent.pointerEnter(screen.getByRole('region', { name: 'Notifications' }));
    act(() => void vi.advanceTimersByTime(5000));
    expect(screen.queryByText('Saved')).toBeTruthy();
    fireEvent.pointerLeave(screen.getByRole('region', { name: 'Notifications' }));
    act(() => void vi.advanceTimersByTime(399));
    expect(screen.queryByText('Saved')).toBeTruthy();
    act(() => void vi.advanceTimersByTime(2));
    expect(screen.queryByText('Saved')).toBeNull();
  });

  it('are never more than max', () => {
    render(
      <ToastProvider max={2}>
        <Grab />
      </ToastProvider>,
    );
    act(() => {
      for (const title of ['One', 'Two', 'Three']) show({ title });
    });
    expect(screen.getAllByRole('status').map((node) => node.textContent)).toEqual(['Two', 'Three']);
  });

  it('dismisses with its close button and runs its action as buttons', () => {
    const onAction = vi.fn();
    render(
      <ToastProvider>
        <Grab />
      </ToastProvider>,
    );
    act(() => void show({ title: 'Saved', action: { label: 'Undo', onClick: onAction } }));
    const action = screen.getByRole('button', { name: 'Undo' });
    expect(action.classList.contains('ui-button')).toBe(true);
    fireEvent.click(action);
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Saved')).toBeNull();

    act(() => void show({ title: 'Gone' }));
    const dismiss = screen.getByRole('button', { name: 'Dismiss' });
    expect(dismiss.classList.contains('ui-button')).toBe(true);
    fireEvent.click(dismiss);
    expect(screen.queryByText('Gone')).toBeNull();
  });
});

describe('CommandPalette', () => {
  const make = (run = vi.fn()): Command[] => [
    { id: 'orders', label: 'Orders', group: 'Pages', onSelect: () => run('orders') },
    { id: 'invite', label: 'Invite Nguyễn', group: 'Actions', keywords: 'add member', onSelect: () => run('invite') },
  ];

  it('finds by any word, whatever the accents', () => {
    expect(filterCommands(make(), 'nguyen add').map((item) => item.id)).toEqual(['invite']);
    expect(filterCommands(make(), ' ')).toHaveLength(2);
  });

  it('opens on Ctrl+K, filters, runs the active command and says when nothing matches', () => {
    const run = vi.fn();
    const commands = make(run);
    function App() {
      const [open, setOpen] = useState(false);
      return <CommandPalette open={open} onOpenChange={setOpen} commands={commands} />;
    }
    render(<App />);
    fireEvent.keyDown(document.body, { key: 'k', ctrlKey: true });
    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: 'zzz' } });
    expect(screen.getByRole('status').textContent).toBe('No results for “zzz”');
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(run).toHaveBeenCalledWith('invite');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
