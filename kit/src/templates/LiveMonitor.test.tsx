import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LiveMonitorDemo } from '../docs/pages/LiveMonitorDemo';
import { servicePoints } from '../demo/exampleShop';
import { LiveMonitor, type LiveMonitorProps } from './LiveMonitor';

const props = (more: Partial<LiveMonitorProps> = {}): LiveMonitorProps => ({ services: servicePoints(60), paused: false, reduced: false, onPause: vi.fn(), onStep: vi.fn(), ...more });

const log = () => [...screen.getByRole('region', { name: 'Log' }).querySelectorAll('.ui-code-line')].map((line) => line.textContent!.trim());
const pick = (id: string) => fireEvent.change(screen.getByRole('combobox', { name: 'Service' }), { target: { value: id } });
const feed = () => screen.getByRole('switch', { name: 'Live feed' }) as HTMLButtonElement;
const step = () => screen.queryByRole('button', { name: 'Next tick' });
const healthy = () => screen.getByRole('progressbar', { name: 'Healthy' }).textContent;
const wait = (seconds: number) => act(() => void vi.advanceTimersByTime(seconds * 1000));
const go = (hash: string) =>
  act(() => {
    window.location.hash = hash;
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });

/** The intervals that are running now; the kit's own timeouts do not count. */
let clocks: () => number;
function watchClocks() {
  const live = new Set<number>();
  const start = window.setInterval;
  const stop = window.clearInterval;
  vi.spyOn(window, 'setInterval').mockImplementation(((run: () => void, ms: number) => {
    const id = start(run, ms) as unknown as number;
    live.add(id);
    return id;
  }) as typeof window.setInterval);
  vi.spyOn(window, 'clearInterval').mockImplementation((id) => {
    live.delete(id as number);
    stop(id);
  });
  clocks = () => live.size;
}

const REDUCED = '(prefers-reduced-motion: reduce)';
function motion() {
  const original = window.matchMedia;
  const listeners = new Set<() => void>();
  let reduced = false;
  window.matchMedia = (query: string) => ({
    ...original(query),
    get matches() {
      return query === REDUCED && reduced;
    },
    addEventListener: (_: string, listener: unknown) => void (query === REDUCED && listeners.add(listener as () => void)),
    removeEventListener: (_: string, listener: unknown) => void listeners.delete(listener as () => void),
  });
  return {
    set: (next: boolean) =>
      act(() => {
        reduced = next;
        listeners.forEach((listener) => listener());
      }),
    restore: () => void (window.matchMedia = original),
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  window.location.hash = '';
});

describe('LiveMonitor', () => {
  it('lists the six newest ticks, newest first, and filters everything together', () => {
    render(<LiveMonitor {...props()} />);
    expect(log()).toHaveLength(18);
    expect(log().slice(0, 3)).toEqual(['60 API 60 ms healthy', '60 Queue 240 ms fault', '60 Mail 120 ms healthy']);
    expect(screen.getByText('Fault: Queue')).toBeTruthy();
    expect(healthy()).toBe('2/3');
    pick('api');
    expect(log()).toHaveLength(6);
    expect(log()[5]).toBe('55 API 65 ms healthy');
    expect(screen.getByText('All selected services healthy.')).toBeTruthy();
    expect(healthy()).toBe('1/1');
  });

  it('does not read the banner out', () => {
    render(<LiveMonitor {...props()} />);
    const banner = screen.getByText('Fault: Queue').closest('.ui-banner')!;
    expect(banner.getAttribute('role')).toBeNull();
    expect(banner.closest('[role=status], [role=alert], [aria-live]')).toBeNull();
  });

  it('closes the details with one Escape and returns the focus', async () => {
    render(<LiveMonitor {...props()} />);
    const details = screen.getByRole('button', { name: 'Details' });
    act(() => details.focus());
    fireEvent.click(details);
    const panel = screen.getByRole('dialog', { name: 'Fault threshold' });
    expect(panel.textContent).toBe('At 200 ms or more, check the service.');
    await waitFor(() => expect(panel.contains(document.activeElement)).toBe(true));
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(details);
  });

  it('says what is missing, without a ring', () => {
    const { rerender } = render(<LiveMonitor {...props({ services: [] })} />);
    expect(screen.getByText('No service data.')).toBeTruthy();
    rerender(<LiveMonitor {...props({ services: [{ id: 'api', name: 'API', points: [] }] })} />);
    expect(screen.getByText('No readings yet.')).toBeTruthy();
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  it('falls back to all services when the picked one is gone', () => {
    const { rerender } = render(<LiveMonitor {...props()} />);
    pick('mail');
    rerender(<LiveMonitor {...props({ services: servicePoints(60).slice(0, 2) })} />);
    expect(log()).toHaveLength(12);
    rerender(<LiveMonitor {...props()} />);
    expect(log()).toHaveLength(18);
  });

  it('holds the new list after the services change, and lets go once the chart is gone', () => {
    const { rerender } = render(<LiveMonitor {...props()} />);
    const last = () => [...screen.getByRole('table').querySelectorAll('tbody th')].at(-1)!.textContent;
    act(() => screen.getByRole('img', { name: 'Latency' }).focus());
    rerender(<LiveMonitor {...props({ services: servicePoints(61) })} />);
    expect(last()).toBe('60');
    rerender(<LiveMonitor {...props({ services: servicePoints(62).slice(0, 2) })} />);
    expect(last()).toBe('62');
    rerender(<LiveMonitor {...props({ services: servicePoints(63).slice(0, 2) })} />);
    expect(last()).toBe('62');
    rerender(<LiveMonitor {...props({ services: [] })} />);
    rerender(<LiveMonitor {...props({ services: servicePoints(63) })} />);
    expect(last()).toBe('63');
    // A new list without readings takes the chart away too.
    act(() => screen.getByRole('img', { name: 'Latency' }).focus());
    pick('api');
    const two = (tick: number) => servicePoints(tick).slice(0, 2);
    rerender(<LiveMonitor {...props({ services: [{ id: 'api', name: 'API', points: [] }, two(64)[1]!] })} />);
    expect(screen.queryByRole('img', { name: 'Latency' })).toBeNull();
    rerender(<LiveMonitor {...props({ services: two(65) })} />);
    rerender(<LiveMonitor {...props({ services: two(66) })} />);
    expect(last()).toBe('66');
  });

  it('keeps the focus on a control as the mode changes', () => {
    const { rerender } = render(<LiveMonitor {...props()} />);
    act(() => feed().focus());
    rerender(<LiveMonitor {...props({ reduced: true })} />);
    expect(document.activeElement).toBe(step());
    rerender(<LiveMonitor {...props()} />);
    expect(step()).toBeNull();
    expect(document.activeElement).toBe(feed());
  });

  it('shows loading and errors in place of the page, then the late data', () => {
    const onRetry = vi.fn();
    const { rerender } = render(<LiveMonitor {...props({ loading: true, services: [] })} />);
    expect(screen.getByText('Loading')).toBeTruthy();
    rerender(<LiveMonitor {...props({ error: 'Could not load services.', onRetry })} />);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
    rerender(<LiveMonitor {...props()} />);
    expect(log()).toHaveLength(18);
  });
});

describe('LiveMonitorDemo', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    watchClocks();
  });

  it('starts by itself; the queue faults for five ticks and the readings stay at sixty', () => {
    render(<LiveMonitorDemo />);
    expect(feed().getAttribute('aria-checked')).toBe('true');
    expect(screen.getByText('Running')).toBeTruthy();
    expect(step()).toBeNull();
    for (let tick = 60; tick <= 64; tick++) {
      expect(log()[1], `${tick}`).toBe(`${tick} Queue 240 ms fault`);
      expect(screen.getByText('Fault: Queue')).toBeTruthy();
      wait(1);
    }
    expect(log()[1]).toBe('65 Queue 95 ms healthy');
    expect(screen.getByText('All selected services healthy.')).toBeTruthy();
    expect(log()).toHaveLength(18);
    // The table of the chart, for assistive technology: sixty ticks, the oldest dropped.
    const ticks = [...screen.getByRole('table').querySelectorAll('tbody th')].map((cell) => cell.textContent);
    expect([ticks.length, ticks[0], ticks.at(-1)]).toEqual([60, '6', '65']);
  });

  it('pauses, steps by hand and resumes from the next tick', () => {
    render(<LiveMonitorDemo />);
    fireEvent.click(feed());
    expect(screen.getByText('Paused')).toBeTruthy();
    expect(clocks()).toBe(0);
    fireEvent.click(step()!);
    expect(log()[0]).toMatch(/^61 /);
    wait(5);
    expect(log()[0]).toMatch(/^61 /);
    fireEvent.click(feed());
    wait(1);
    expect(log()[0]).toMatch(/^62 /);
  });

  it('runs no clock when less motion is asked for, also when asked later', () => {
    const preference = motion();
    try {
      const view = render(<LiveMonitorDemo />);
      wait(1);
      preference.set(true);
      expect(clocks()).toBe(0);
      expect(screen.getByText('Automatic updates off.')).toBeTruthy();
      expect(feed().disabled).toBe(true);
      fireEvent.click(step()!);
      expect(log()[0]).toMatch(/^62 /);
      preference.set(false);
      wait(1);
      expect(log()[0]).toMatch(/^63 /);
      view.unmount();
      expect(clocks()).toBe(0);
    } finally {
      preference.restore();
    }
  });

  it('starts no clock when less motion is asked for from the start', () => {
    const preference = motion();
    try {
      preference.set(true);
      render(<LiveMonitorDemo />);
      expect(window.setInterval).not.toHaveBeenCalled();
      expect(feed().disabled).toBe(true);
      wait(5);
      expect(log()[0]).toMatch(/^60 /);
      fireEvent.click(step()!);
      expect(log()[0]).toMatch(/^61 /);
    } finally {
      preference.restore();
    }
  });

  it('holds the readings of the chart while it has the focus or the pointer, and the rest runs on', () => {
    render(<LiveMonitorDemo />);
    const chart = () => screen.getByRole('img', { name: 'Latency' });
    // The tooltip is a live region: any change in it is read out.
    const tip = () => document.querySelector('.ui-chart-tip')!.textContent;
    const last = () => [...screen.getByRole('table').querySelectorAll('tbody th')].at(-1)!.textContent;

    act(() => chart().focus());
    fireEvent.keyDown(chart(), { key: 'End' });
    const read = tip();
    expect(read).toMatch(/^60API/);
    fireEvent.pointerEnter(chart());
    wait(3);
    expect(tip()).toBe(read);
    expect(log()[0]).toMatch(/^63 /);

    // Still held by the focus after the pointer has left, and the other way round.
    fireEvent.pointerLeave(chart());
    wait(1);
    expect(last()).toBe('60');
    fireEvent.pointerEnter(chart());
    act(() => chart().blur());
    wait(1);
    expect(last()).toBe('60');
    fireEvent.pointerLeave(chart());
    expect(last()).toBe('65');
  });

  it('stops the clock for every state that shows no feed', () => {
    render(<LiveMonitorDemo />);
    for (const state of ['loading', 'error', 'empty', 'denied']) {
      go('#/templates/live');
      expect(clocks(), state).toBe(1);
      go(`#/templates/live?state=${state}`);
      expect(clocks(), state).toBe(0);
    }
  });
});
