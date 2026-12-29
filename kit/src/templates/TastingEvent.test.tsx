import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { formatDate, formatTime } from '../lib/format';
import { TastingEvent, type TastingEventProps } from './TastingEvent';

const at = (day: number, hour: number) => new Date(2027, 0, day, hour);
const slots = [
  { id: 'am', at: at(5, 10), left: 2 },
  { id: 'pm', at: at(5, 15), left: 0 },
  { id: 'am2', at: at(6, 10), left: 1 },
];
const base: TastingEventProps = {
  slots,
  teas: [{ id: 'p1', name: 'Green tea', category: 'Tea', price: 1250 }],
  agenda: [{ id: 'g1', time: 'Start', title: 'Welcome', note: 'Meet the teas.' }],
  place: 'Acme tea room',
  onReserve: async () => {},
};
const when = (date: Date) => `${formatDate(date)} · ${formatTime(date)}`;
const radio = (date: Date) => screen.getByRole<HTMLInputElement>('radio', { name: new RegExp(when(date)) });
const reserve = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Reserve a seat' });
const press = () => act(async () => void fireEvent.click(reserve()));
const deferred = () => {
  let resolve!: () => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<void>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
};

describe('TastingEvent', () => {
  it('shows each session with local date and seats, and disables a full one', () => {
    render(<TastingEvent {...base} />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(radio(at(5, 10)).closest('label')?.textContent).toContain('2 seats left');
    expect(radio(at(6, 10)).closest('label')?.textContent).toContain('1 seat left');
    expect(radio(at(5, 15)).disabled).toBe(true);
    expect(radio(at(5, 15)).closest('label')?.textContent).toContain('Full');
    expect(screen.getByRole('list', { name: 'Agenda' }).textContent).toContain('Meet the teas.');
    expect(screen.getByRole('list', { name: 'Teas to taste' }).textContent).toContain('Green tea');
  });

  it('asks for a time', async () => {
    const onReserve = vi.fn(async () => {});
    render(<TastingEvent {...base} onReserve={onReserve} />);
    await press();
    expect(screen.getByText('Choose a time.')).toBeTruthy();
    expect(document.activeElement).toBe(radio(at(5, 10)));
    expect(onReserve).not.toHaveBeenCalled();
  });

  it('refuses a seat that went away before the press', async () => {
    const onReserve = vi.fn(async () => {});
    const view = render(<TastingEvent {...base} onReserve={onReserve} />);
    fireEvent.click(radio(at(6, 10)));
    view.rerender(<TastingEvent {...base} onReserve={onReserve} slots={slots.map((slot) => (slot.id === 'am2' ? { ...slot, left: 0 } : slot))} />);
    await press();
    expect(screen.getByText('That seat is gone. Choose another time.')).toBeTruthy();
    expect(onReserve).not.toHaveBeenCalled();
  });

  it('reserves with Enter on a radio, once, and focuses the confirmation', async () => {
    const wait = deferred();
    const onReserve = vi.fn(() => wait.promise);
    render(<TastingEvent {...base} onReserve={onReserve} />);
    fireEvent.click(radio(at(6, 10)));
    fireEvent.keyDown(radio(at(6, 10)), { key: 'Enter' });
    fireEvent.keyDown(radio(at(6, 10)), { key: 'Enter' });
    expect(onReserve).toHaveBeenCalledTimes(1);
    expect(onReserve).toHaveBeenCalledWith('am2');
    await act(async () => wait.resolve());
    expect(document.activeElement?.textContent).toBe(`Seat reserved.${when(at(6, 10))}Acme tea room`);
    expect(screen.queryByRole('radio')).toBeNull();
  });

  it('keeps the confirmation when the seats go down, and drops it for good when the session goes', async () => {
    const view = render(<TastingEvent {...base} />);
    fireEvent.click(radio(at(6, 10)));
    await press();
    view.rerender(<TastingEvent {...base} slots={slots.map((slot) => ({ ...slot, left: 0 }))} />);
    expect(screen.getByText('Seat reserved.')).toBeTruthy();
    view.rerender(<TastingEvent {...base} slots={slots.slice(0, 2)} />);
    expect(screen.queryByText('Seat reserved.')).toBeNull();
    view.rerender(<TastingEvent {...base} />);
    expect(screen.queryByText('Seat reserved.')).toBeNull();
    expect(radio(at(6, 10)).checked).toBe(false);
  });

  it('keeps the choice after a failure and tries again', async () => {
    const onReserve = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValue(undefined);
    render(<TastingEvent {...base} onReserve={onReserve} />);
    fireEvent.click(radio(at(5, 10)));
    await press();
    expect(screen.getByText('Booking failed. Try again.')).toBeTruthy();
    expect(radio(at(5, 10)).checked).toBe(true);
    await press();
    expect(screen.getByText('Seat reserved.')).toBeTruthy();
  });

  it.each(['resolve', 'reject'] as const)('ignores a late %s about a session that was replaced', async (outcome) => {
    const wait = deferred();
    const view = render(<TastingEvent {...base} onReserve={() => wait.promise} />);
    fireEvent.click(radio(at(5, 10)));
    await press();
    const moved = slots.map((slot) => (slot.id === 'am' ? { ...slot, at: at(8, 10) } : slot));
    view.rerender(<TastingEvent {...base} onReserve={() => wait.promise} slots={moved} />);
    fireEvent.click(radio(at(8, 10)));
    expect(reserve().getAttribute('aria-busy')).toBe('true');
    await act(async () => (outcome === 'resolve' ? wait.resolve() : wait.reject(new Error('late'))));
    expect(screen.queryByText('Seat reserved.')).toBeNull();
    expect(screen.queryByText('Booking failed. Try again.')).toBeNull();
    expect(radio(at(8, 10)).checked).toBe(true);
  });

  it('offers no booking when every session is full, and moves the focus from the button', () => {
    const view = render(<TastingEvent {...base} />);
    reserve().focus();
    view.rerender(<TastingEvent {...base} slots={slots.map((slot) => ({ ...slot, left: 0 }))} />);
    expect(screen.queryByRole('button', { name: 'Reserve a seat' })).toBeNull();
    expect(document.activeElement?.textContent).toBe('All sessions full.');
  });

  it('counts only whole, positive seats', () => {
    render(<TastingEvent {...base} slots={[{ id: 'a', at: at(5, 10), left: 1.5 }, { id: 'b', at: at(6, 10), left: -1 }]} />);
    expect(radio(at(5, 10)).disabled).toBe(true);
    expect(radio(at(6, 10)).disabled).toBe(true);
    expect(screen.getByText('All sessions full.')).toBeTruthy();
  });

  it('covers no dates, loading, an error and data that arrives late', () => {
    const onRetry = vi.fn();
    const view = render(<TastingEvent {...base} slots={[]} />);
    expect(screen.getByText('New dates coming soon.')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
    view.rerender(<TastingEvent {...base} slots={[]} loading />);
    expect(screen.getByText('Loading')).toBeTruthy();
    view.rerender(<TastingEvent {...base} slots={[]} error="Could not load tasting." onRetry={onRetry} />);
    expect(screen.getByText('Could not load tasting.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
    view.rerender(<TastingEvent {...base} />);
    expect(reserve()).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it.each(['resolve', 'reject'] as const)('ignores a late %s when the schedule changed and came back', async (outcome) => {
    const wait = deferred();
    const onReserve = () => wait.promise;
    const view = render(<TastingEvent {...base} onReserve={onReserve} />);
    fireEvent.click(radio(at(5, 10)));
    await press();
    view.rerender(<TastingEvent {...base} onReserve={onReserve} slots={slots.map((slot) => (slot.id === 'am' ? { ...slot, at: at(8, 10) } : slot))} />);
    view.rerender(<TastingEvent {...base} onReserve={onReserve} />);
    await act(async () => (outcome === 'resolve' ? wait.resolve() : wait.reject(new Error('late'))));
    expect(screen.queryByText('Seat reserved.')).toBeNull();
    expect(screen.queryByText('Booking failed. Try again.')).toBeNull();
    expect(reserve().getAttribute('aria-busy')).not.toBe('true');
  });

  it('keeps a late success when only the seats changed', async () => {
    const wait = deferred();
    const view = render(<TastingEvent {...base} onReserve={() => wait.promise} />);
    fireEvent.click(radio(at(6, 10)));
    await press();
    view.rerender(<TastingEvent {...base} onReserve={() => wait.promise} slots={slots.map((slot) => ({ ...slot, left: 0 }))} />);
    await act(async () => wait.resolve());
    expect(screen.getByText('Seat reserved.')).toBeTruthy();
  });

  it('has a main button of the default size', () => {
    render(<TastingEvent {...base} />);
    expect(reserve().getAttribute('data-size')).toBe('md');
  });
});
