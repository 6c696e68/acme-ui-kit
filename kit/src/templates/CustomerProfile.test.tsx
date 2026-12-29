import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { ThemeProvider } from '../components/Theme';
import { CustomerProfileDemo } from '../docs/pages/CustomerProfileDemo';
import { CustomerProfile, type CustomerProfileProps } from './CustomerProfile';
import type { Order } from './shop';

const customer = { id: 'b1', name: 'Ines Moreau', email: 'ines@example.com', groups: ['Trade'] };
const order = (id: string, day: number, price: number): Order => ({
  id,
  customer: customer.name,
  email: customer.email,
  address: [],
  placed: new Date(2026, 0, day, 9),
  status: 'Delivered',
  lines: [{ product: { id: 'p1', name: 'Green tea, 100 g', category: 'Tea', price }, count: 1 }],
  shipping: 0,
});
const orders = [order('pack-1', 5, 3780), order('sale-1', 2, 4140)];
const notes = [{ id: 'n1', author: 'Maya Lindqvist', time: 'Yesterday', text: 'Prefers morning delivery.' }];

const show = (props: Partial<CustomerProfileProps> = {}) => {
  const onNote = vi.fn(async () => {});
  const onGroups = vi.fn(async () => {});
  const view = render(<CustomerProfile customer={customer} orders={orders} notes={notes} onNote={onNote} onGroups={onGroups} {...props} />);
  return { onNote: props.onNote ?? onNote, onGroups: props.onGroups ?? onGroups, ...view };
};

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const openNotes = () => fireEvent.click(screen.getByRole('tab', { name: 'Notes' }));
const noteField = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'New note' });
const groupField = () => screen.getByRole<HTMLInputElement>('textbox', { name: /Groups/ });
const addGroup = async (name: string) => {
  fireEvent.change(groupField(), { target: { value: name } });
  await act(async () => void fireEvent.keyDown(groupField(), { key: 'Enter' }));
};
const groupNames = () => [...document.querySelectorAll('.ui-tags .ui-tag')].map((tag) => tag.textContent);

/** A save that is answered by hand. */
const held = () => {
  let settle: (ok: boolean) => void = () => {};
  const save = () => new Promise<void>((resolve, reject) => (settle = (ok) => (ok ? resolve() : reject(new Error('no')))));
  return { save, answer: (ok: boolean) => act(async () => settle(ok)) };
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('CustomerProfile', () => {
  it('shows the loading, error, late and missing states', () => {
    const onRetry = vi.fn();
    const nothing = { orders: [], notes: [], onNote: async () => {}, onGroups: async () => {} };
    const view = render(<CustomerProfile loading customer={null} {...nothing} />);
    expect(screen.getByText('Loading')).toBeTruthy();
    view.rerender(<CustomerProfile error="Could not load customer." onRetry={onRetry} customer={null} {...nothing} />);
    expect(screen.getByText('Could not load customer.')).toBeTruthy();
    press('Try again');
    expect(onRetry).toHaveBeenCalledOnce();
    view.rerender(<CustomerProfile customer={null} {...nothing} />);
    expect(screen.getByText('Customer not found.')).toBeTruthy();
    view.rerender(<CustomerProfile customer={customer} {...nothing} />);
    expect(screen.getByText('No orders yet.')).toBeTruthy();
    expect(screen.getByText('$0.00')).toBeTruthy();
    openNotes();
    expect(screen.getByText('No notes yet.')).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('adds up the orders and reads them oldest first in the line', () => {
    show();
    expect(screen.getByText('$79.20')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Order value, oldest first: $41.40, $37.80' })).toBeTruthy();
    expect(within(screen.getByRole('table', { name: 'Orders' })).getAllByRole('row')).toHaveLength(3);
  });

  it('switches the panels with the arrows', () => {
    show();
    const first = screen.getByRole('tab', { name: 'Orders' });
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    const second = screen.getByRole('tab', { name: 'Notes' });
    expect(second.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(second);
    expect(screen.getByRole('list', { name: 'Notes' })).toBeTruthy();
  });

  it('refuses a group twice and saves a new one at once', async () => {
    const { onGroups } = show();
    await addGroup(' trade ');
    expect(screen.getByText('Group already added.')).toBeTruthy();
    expect(onGroups).not.toHaveBeenCalled();
    await addGroup(' Cafe ');
    expect(onGroups).toHaveBeenCalledWith('b1', ['Trade', 'Cafe']);
    expect(screen.getByText('Groups updated.')).toBeTruthy();
    await addGroup('cafe');
    expect(screen.getByText('Group already added.')).toBeTruthy();
    expect(screen.queryByText('Groups updated.')).toBeNull();
    screen.getByRole('button', { name: 'Remove Trade' }).focus();
    await act(async () => press('Remove Trade'));
    expect(onGroups).toHaveBeenLastCalledWith('b1', ['Cafe']);
    expect(document.activeElement).toBe(groupField());
  });

  it('shows the groups that come in after a change', async () => {
    const view = show();
    await addGroup('Cafe');
    view.rerender(<CustomerProfile customer={{ ...customer, groups: ['Retail'] }} orders={orders} notes={notes} onNote={async () => {}} onGroups={async () => {}} />);
    expect(groupNames()).toEqual(['Retail']);
  });

  it('leaves no draft or message behind for another buyer or other groups', async () => {
    const onGroups = vi.fn().mockRejectedValue(new Error('no'));
    const view = show({ onGroups });
    openNotes();
    fireEvent.change(noteField(), { target: { value: 'For Ines.' } });
    await addGroup('Cafe');
    const rest = { orders, notes, onNote: async () => {}, onGroups };
    view.rerender(<CustomerProfile customer={{ ...customer, groups: ['Retail'] }} {...rest} />);
    expect(screen.queryByText('Groups not saved. Try again.')).toBeNull();
    view.rerender(<CustomerProfile customer={{ ...customer, id: 'b2', name: 'Aiko Tanaka' }} {...rest} />);
    openNotes();
    expect(noteField().value).toBe('');
  });

  it('takes a refused group back and tries again', async () => {
    const onGroups = vi.fn().mockRejectedValueOnce(new Error('no')).mockResolvedValue(undefined);
    show({ onGroups });
    await addGroup('Cafe');
    expect(screen.getByText('Groups not saved. Try again.')).toBeTruthy();
    expect(groupNames()).toEqual(['Trade']);
    screen.getByRole('button', { name: 'Try again' }).focus();
    await act(async () => press('Try again'));
    expect(document.activeElement).toBe(groupField());
    expect(onGroups).toHaveBeenLastCalledWith('b1', ['Trade', 'Cafe']);
    expect(groupNames()).toEqual(['Trade', 'Cafe']);
  });

  it('wants words, keeps them after a refusal and sends them trimmed', async () => {
    const onNote = vi.fn().mockRejectedValueOnce(new Error('no')).mockResolvedValue(undefined);
    show({ onNote });
    openNotes();
    press('Add note');
    expect(screen.getByText('Write a note.')).toBeTruthy();
    expect(onNote).not.toHaveBeenCalled();
    fireEvent.change(noteField(), { target: { value: '  Call first.  ' } });
    await act(async () => press('Add note'));
    expect(screen.getByText('Note not saved. Try again.')).toBeTruthy();
    expect(noteField().value).toBe('  Call first.  ');
    await act(async () => press('Add note'));
    expect(onNote).toHaveBeenLastCalledWith('b1', 'Call first.');
    expect(screen.getByText('Note added.')).toBeTruthy();
    expect(noteField().value).toBe('');
    expect(document.activeElement).toBe(noteField());
  });

  it('shows only the first buyer in the example and counts a new note', async () => {
    vi.useFakeTimers();
    render(
      <ThemeProvider>
        <CustomerProfileDemo />
      </ThemeProvider>,
    );
    const table = screen.getByRole('table', { name: 'Orders' });
    expect(within(table).getAllByText(/^#/).map((cell) => cell.textContent)).toEqual(['#pack-1', '#sale-1']);
    expect(screen.getByText('$79.20')).toBeTruthy();
    expect(screen.getByText('1 note')).toBeTruthy();
    openNotes();
    fireEvent.change(noteField(), { target: { value: 'Likes mint.' } });
    press('Add note');
    await act(() => vi.advanceTimersByTimeAsync(600));
    expect(screen.getByText('2 notes')).toBeTruthy();
    const added = within(screen.getByRole('list', { name: 'Notes' })).getAllByRole('listitem')[1]!;
    expect(added.textContent).toContain('Maya Lindqvist');
    expect(added.textContent).toContain('Now');
  });

  it('does not bring sent or refused groups back once other groups came in', async () => {
    for (const onGroups of [vi.fn(async () => {}), vi.fn(async () => Promise.reject(new Error('no')))]) {
      const view = show({ onGroups });
      await addGroup('Cafe');
      const rest = { orders, notes, onNote: async () => {}, onGroups };
      view.rerender(<CustomerProfile customer={{ ...customer, groups: ['Retail'] }} {...rest} />);
      view.rerender(<CustomerProfile customer={customer} {...rest} />);
      expect(groupNames()).toEqual(['Trade']);
      expect(screen.queryByText('Groups updated.')).toBeNull();
      expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
      view.unmount();
    }
  });

  it('ignores the answer when other groups came in while saving, even if they changed back', async () => {
    for (const ok of [true, false]) {
      const { save, answer } = held();
      const view = show({ onGroups: save });
      await addGroup('Cafe');
      const rest = { orders, notes, onNote: async () => {}, onGroups: save };
      view.rerender(<CustomerProfile customer={{ ...customer, groups: ['Retail'] }} {...rest} />);
      view.rerender(<CustomerProfile customer={customer} {...rest} />);
      await answer(ok);
      expect(groupNames()).toEqual(['Trade']);
      expect(screen.queryByText('Groups updated.')).toBeNull();
      expect(screen.queryByText('Groups not saved. Try again.')).toBeNull();
      expect(groupField().disabled).toBe(false);
      view.unmount();
    }
  });

  it('says the groups are updated when the sent ones come in before the answer', async () => {
    const { save, answer } = held();
    const view = show({ onGroups: save });
    await addGroup('Cafe');
    view.rerender(<CustomerProfile customer={{ ...customer, groups: ['Trade', 'Cafe'] }} orders={orders} notes={notes} onNote={async () => {}} onGroups={save} />);
    await answer(true);
    expect(screen.getByText('Groups updated.')).toBeTruthy();
    expect(groupNames()).toEqual(['Trade', 'Cafe']);
  });

  it('shows and adds up only the orders of this buyer', () => {
    const other = { ...order('pack-2', 6, 5150), email: 'tomas@example.com' };
    const view = show({ orders: [...orders, other] });
    const rows = () => within(screen.getByRole('table', { name: 'Orders' })).queryAllByText(/^#/).map((cell) => cell.textContent);
    expect(rows()).toEqual(['#pack-1', '#sale-1']);
    expect(screen.getByText('$79.20')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Order value, oldest first: $41.40, $37.80' })).toBeTruthy();
    view.rerender(<CustomerProfile customer={{ ...customer, id: 'b3', email: 'aiko@example.com' }} orders={[...orders, other]} notes={[]} onNote={async () => {}} onGroups={async () => {}} />);
    expect(screen.getByText('No orders yet.')).toBeTruthy();
    expect(screen.getByText('$0.00')).toBeTruthy();
    expect(screen.queryByRole('img', { name: /Order value/ })).toBeNull();
  });

  it('draws every order, paid back ones too, but counts only the money kept', () => {
    show({ orders: [...orders, { ...order('back-1', 3, 1000), status: 'Refunded' }] });
    expect(screen.getByText('$79.20')).toBeTruthy();
    expect(screen.getByText('2 orders')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Order value, oldest first: $41.40, $10.00, $37.80' })).toBeTruthy();
  });

  it('shows no amount that cannot be counted exactly', () => {
    const big = Number.MAX_SAFE_INTEGER;
    const half = order('half', 1, 100);
    half.lines[0]!.count = 1.5;
    for (const bad of [half, { ...order('fee', 1, 100), shipping: 0.5 }, order('price', 1, 10.5), order('sum', 1, big + 1), { ...order('over', 1, big), shipping: 1 }]) {
      const view = show({ orders: [bad] });
      expect(within(screen.getByRole('table', { name: 'Orders' })).getByText('—')).toBeTruthy();
      expect(document.querySelector('.ui-stat-value')?.textContent).toBe('—');
      expect(screen.queryByRole('img', { name: /Order value/ })).toBeNull();
      view.unmount();
    }
    show({ orders: [order('a', 1, big), order('b', 2, big)] });
    expect(document.querySelector('.ui-stat-value')?.textContent).toBe('—');
  });

  it('drops the waiting note of the example when the page is left', () => {
    vi.useFakeTimers();
    const view = render(
      <ThemeProvider>
        <CustomerProfileDemo />
      </ThemeProvider>,
    );
    openNotes();
    fireEvent.change(noteField(), { target: { value: 'Likes mint.' } });
    const set = vi.spyOn(window, 'setTimeout');
    const clear = vi.spyOn(window, 'clearTimeout');
    press('Add note');
    const waiting = set.mock.results[set.mock.calls.findIndex((call) => call[1] === 600)]?.value;
    expect(waiting).toBeDefined();
    view.unmount();
    expect(clear).toHaveBeenCalledWith(waiting);
  });
});
