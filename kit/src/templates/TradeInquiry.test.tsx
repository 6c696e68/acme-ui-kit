import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { TradeInquiryDemo } from '../docs/pages/TradeInquiryDemo';
import { TradeInquiry, type TradeInquiryProps } from './TradeInquiry';

const base: TradeInquiryProps = {
  points: ['Choose a tea.', 'Estimate before asking.'],
  packs: [
    { name: 'Green tea', price: 1100 },
    { name: 'Smoked tea', price: 1300 },
  ],
  steps: [{ title: 'Review', text: 'Check your estimate.' }],
  volumes: ['10-24', '25-49', '50-99', '100+'],
  onSubmit: async () => {},
};
const slider = () => screen.getByRole('slider', { name: 'Packs' });
const volume = () => screen.getByRole<HTMLSelectElement>('combobox', { name: /^Volume/ });
const email = () => screen.getByRole<HTMLInputElement>('textbox', { name: /^Email/ });
const note = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: /^Note/ });
const type = (control: HTMLElement, value: string) => fireEvent.change(control, { target: { value } });
const press = () => act(async () => void fireEvent.submit(screen.getByRole('form', { name: 'Request terms' })));
const step = (times: number) => {
  for (let at = 0; at < times; at++) fireEvent.keyDown(slider(), { key: 'ArrowRight' });
};
const fill = () => {
  type(email(), 'cafe@example.com');
  type(volume(), '25-49');
};

describe('TradeInquiry', () => {
  it('estimates the chosen pack in cents', () => {
    render(<TradeInquiry {...base} />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByText('$110.00')).toBeTruthy();
    type(screen.getByRole('combobox', { name: 'Pack' }), 'Smoked tea');
    expect(screen.getByText('$130.00')).toBeTruthy();
  });

  it('selects the band that matches the packs, at every edge', () => {
    render(<TradeInquiry {...base} />);
    step(14);
    expect(volume().value).toBe('10-24');
    step(1);
    expect(volume().value).toBe('25-49');
    type(volume(), '50-99');
    expect(slider().getAttribute('aria-valuenow')).toBe('50');
    fireEvent.keyDown(slider(), { key: 'ArrowLeft' });
    expect(volume().value).toBe('25-49');
    type(volume(), '50-99');
    step(49);
    expect(volume().value).toBe('50-99');
    step(1);
    expect(volume().value).toBe('100+');
    expect(screen.getByText('$1,100.00')).toBeTruthy();
  });

  it('marks what is wrong and focuses the first field', async () => {
    const onSubmit = vi.fn();
    render(<TradeInquiry {...base} onSubmit={onSubmit} />);
    type(email(), '');
    await press();
    expect(screen.getByText('Enter a valid email.')).toBeTruthy();
    expect(screen.getByText('Choose a volume.')).toBeTruthy();
    expect(document.activeElement).toBe(email());
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('keeps the draft through refusals, then records the request once', async () => {
    let resolve!: () => void;
    const onSubmit = vi
      .fn()
      .mockResolvedValueOnce({ errors: { email: 'Check this address.' } })
      .mockRejectedValueOnce(new Error('down'))
      .mockImplementation(() => new Promise<void>((done) => (resolve = done)));
    render(<TradeInquiry {...base} onSubmit={onSubmit} />);
    fill();
    type(note(), 'Fridays');
    await press();
    expect(screen.getByText('Check this address.')).toBeTruthy();
    type(email(), 'bar@example.com');
    await press();
    expect(screen.getByText('Request failed. Try again.')).toBeTruthy();
    expect(note().value).toBe('Fridays');
    await press();
    await press();
    expect(onSubmit).toHaveBeenCalledTimes(3);
    expect(onSubmit).toHaveBeenLastCalledWith({ email: 'bar@example.com', volume: '25-49', note: 'Fridays' });
    await act(async () => resolve());
    expect(document.activeElement?.textContent).toBe('Request recorded.Demo only. No email sent.');
  });

  it('clears a band and a pack that are no longer offered, and ignores a late answer about them', async () => {
    let resolve!: (value: { errors: { email: string } } | void) => void;
    const onSubmit = () => new Promise<{ errors: { email: string } } | void>((done) => (resolve = done));
    const view = render(<TradeInquiry {...base} onSubmit={onSubmit} />);
    type(screen.getByRole('combobox', { name: 'Pack' }), 'Smoked tea');
    fill();
    await press();
    view.rerender(<TradeInquiry {...base} onSubmit={onSubmit} packs={base.packs.slice(0, 1)} volumes={['100+']} />);
    expect(volume().value).toBe('');
    expect(email().value).toBe('cafe@example.com');
    expect(screen.getByRole('button', { name: 'Request terms' }).getAttribute('aria-busy')).toBe('true');
    await act(async () => resolve({ errors: { email: 'Check this address.' } }));
    expect(screen.queryByText('Check this address.')).toBeNull();
    view.rerender(<TradeInquiry {...base} />);
    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'Pack' }).value).toBe('Green tea');
    expect(volume().value).toBe('');
  });

  it('does not show a late success for a band that was withdrawn', async () => {
    let resolve!: () => void;
    const onSubmit = () => new Promise<void>((done) => (resolve = done));
    const view = render(<TradeInquiry {...base} onSubmit={onSubmit} />);
    fill();
    await press();
    view.rerender(<TradeInquiry {...base} onSubmit={onSubmit} volumes={['100+']} />);
    await act(async () => resolve());
    expect(screen.queryByText('Request recorded.')).toBeNull();
    view.rerender(<TradeInquiry {...base} onSubmit={onSubmit} />);
    expect(screen.queryByText('Request recorded.')).toBeNull();
  });

  it.each([1.5, -1, Number.MAX_SAFE_INTEGER])('does not request on a price that cannot be counted (%s)', async (price) => {
    const onSubmit = vi.fn();
    render(<TradeInquiry {...base} packs={[{ name: 'Odd', price }]} onSubmit={onSubmit} />);
    expect(screen.getByText('Unavailable')).toBeTruthy();
    fill();
    await press();
    expect(screen.getByText('This pack has no valid price. Choose another.')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('covers paused requests, loading, an error and data that arrives late', () => {
    const onRetry = vi.fn();
    const view = render(<TradeInquiry {...base} packs={[]} />);
    expect(screen.getByText('Trade requests are paused.')).toBeTruthy();
    view.rerender(<TradeInquiry {...base} volumes={[]} />);
    expect(screen.getByText('Trade requests are paused.')).toBeTruthy();
    view.rerender(<TradeInquiry {...base} packs={[]} loading />);
    expect(screen.getByText('Loading')).toBeTruthy();
    view.rerender(<TradeInquiry {...base} packs={[]} error="Could not load wholesale." onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
    view.rerender(<TradeInquiry {...base} />);
    expect(screen.getByRole('button', { name: 'Request terms' })).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('starts with the example email and a main button of the default size', () => {
    render(<TradeInquiry {...base} />);
    expect(screen.getByRole('button', { name: 'Request terms' }).getAttribute('data-size')).toBe('md');
    expect(email().value).toBe('cafe@example.com');
    expect(note().value).toBe('');
  });

  const dearer = { packs: base.packs.map((pack) => ({ ...pack, price: pack.price + 100 })) };
  const changes: [string, Partial<TradeInquiryProps>][] = [
    ['a new price', dearer],
    ['a new pack', { packs: [...base.packs, { name: 'Mint tea', price: 700 }] }],
    ['a withdrawn band', { volumes: ['100+'] }],
  ];

  it.each(changes)('leaves out a late success from before %s, also when the old data returns', async (_, change) => {
    for (const back of [false, true]) {
      let resolve!: () => void;
      const onSubmit = () => new Promise<void>((done) => (resolve = done));
      const view = render(<TradeInquiry {...base} onSubmit={onSubmit} />);
      fill();
      await press();
      view.rerender(<TradeInquiry {...base} onSubmit={onSubmit} {...change} />);
      if (back) view.rerender(<TradeInquiry {...base} onSubmit={onSubmit} />);
      await act(async () => resolve());
      expect(screen.queryByText('Request recorded.')).toBeNull();
      expect(email().value).toBe('cafe@example.com');
      expect(screen.getByRole('button', { name: 'Request terms' }).getAttribute('aria-busy')).not.toBe('true');
      view.unmount();
    }
  });

  it('leaves out a late failure from before a new price', async () => {
    let reject!: (reason: Error) => void;
    const onSubmit = () => new Promise<void>((_, no) => (reject = no));
    const view = render(<TradeInquiry {...base} onSubmit={onSubmit} />);
    fill();
    await press();
    view.rerender(<TradeInquiry {...base} onSubmit={onSubmit} {...dearer} />);
    await act(async () => reject(new Error('late')));
    expect(screen.queryByText('Request failed. Try again.')).toBeNull();
  });

  it.each(changes)('drops a recorded request after %s, for good', async (_, change) => {
    const view = render(<TradeInquiry {...base} />);
    fill();
    await press();
    expect(screen.getByText('Request recorded.')).toBeTruthy();
    view.rerender(<TradeInquiry {...base} {...change} />);
    expect(screen.queryByText('Request recorded.')).toBeNull();
    view.rerender(<TradeInquiry {...base} />);
    expect(screen.queryByText('Request recorded.')).toBeNull();
    expect(screen.getByRole('button', { name: 'Request terms' })).toBeTruthy();
  });

  it('refuses in the demo only the address the plan names', async () => {
    render(<TradeInquiryDemo />);
    type(volume(), '25-49');
    type(email(), 'blocked@example.com');
    await press();
    expect(screen.getByText('Check this address.')).toBeTruthy();
    type(email(), 'cafe@acme.invalid');
    await press();
    expect(screen.getByText('Request recorded.')).toBeTruthy();
  });

  it('empties the bands, not the packs, for the empty state of the demo', async () => {
    const seen = vi.fn((_: TradeInquiryProps) => null);
    vi.resetModules();
    vi.doMock('./TradeInquiry', () => ({ TradeInquiry: seen }));
    window.location.hash = '#/templates/wholesale?state=empty';
    try {
      const { TradeInquiryDemo: Demo } = await import('../docs/pages/TradeInquiryDemo');
      const { render: draw } = await import('@testing-library/react');
      draw(<Demo />);
      expect(seen.mock.lastCall?.[0].volumes).toEqual([]);
      expect(seen.mock.lastCall?.[0].packs).toHaveLength(3);
    } finally {
      vi.doUnmock('./TradeInquiry');
      window.location.hash = '';
    }
  });
});
