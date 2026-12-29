import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { PickRun, type PickRunProps } from './PickRun';
import type { Order, OrderStatus } from './shop';

const names: Record<string, string> = { p1: 'Green tea', p2: 'Black tea', p3: 'Mint' };
const order = (id: string, customer: string, lines: [string, number][], status: OrderStatus = 'Packing'): Order => ({
  id,
  customer,
  email: `${id}@example.com`,
  address: [],
  placed: new Date(2026, 0, 1),
  status,
  shipping: 0,
  lines: lines.map(([product, count]) => ({ product: { id: product, name: names[product]!, category: 'Tea', price: 100 }, count })),
});

const orders = [order('pack-1', 'Ines', [['p2', 1], ['p1', 2]]), order('pack-2', 'Tomás', [['p1', 1], ['p3', 1]]), order('sale-1', 'Aiko', [['p1', 9]], 'Delivered')];
const aisle = { p1: 'A1', p3: 'A2', p2: 'B1' };

const show = (props: Partial<PickRunProps> = {}) => {
  const onFinish = vi.fn<PickRunProps['onFinish']>().mockResolvedValue(undefined);
  const view = render(<PickRun orders={orders} aisle={aisle} onFinish={onFinish} {...props} />);
  return { onFinish, ...view };
};
const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement;
const tick = () => screen.getByRole('checkbox', { name: 'Picked' }) as HTMLInputElement;
const heading = () => screen.getAllByRole('heading', { level: 2 })[0]!;
const finish = async () => {
  await act(async () => {
    fireEvent.click(button('Finish run'));
  });
};
const pickAll = () => {
  fireEvent.click(tick());
  fireEvent.click(button('Next'));
  fireEvent.click(tick());
  fireEvent.click(button('Next'));
  fireEvent.click(tick());
};

describe('PickRun', () => {
  it('sums a product over the packing orders and keeps the splits in order', () => {
    show();
    expect(heading().textContent).toBe('Green tea');
    expect(screen.getByText('3 units')).toBeTruthy();
    const rows = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(rows.map((row) => row.textContent)).toEqual(['Inespack-1×2', 'Tomáspack-2×1']);
    expect(screen.queryByText('Aiko')).toBeNull();
  });

  it('walks by aisle, forth and back, with the focus on the stop', () => {
    show();
    expect(button('Previous').disabled).toBe(true);
    fireEvent.click(button('Next'));
    expect(heading().textContent).toBe('Mint');
    expect(document.activeElement).toBe(heading());
    fireEvent.click(button('Next'));
    expect(heading().textContent).toBe('Black tea');
    expect(screen.getByText('Step 3 of 3')).toBeTruthy();
    expect(button('Next').disabled).toBe(true);
    fireEvent.click(button('Previous'));
    expect(heading().textContent).toBe('Mint');
  });

  it('counts the picks, and takes one back', () => {
    show();
    const progress = () => screen.getByRole('progressbar', { name: 'Stops picked' }).getAttribute('aria-valuenow');
    fireEvent.click(tick());
    expect(progress()).toBe('1');
    fireEvent.click(tick());
    expect(progress()).toBe('0');
  });

  it('finishes only a full run, once, with each order once', async () => {
    const { onFinish } = show();
    await finish();
    expect(screen.getByText('Pick every stop.')).toBeTruthy();
    expect(onFinish).not.toHaveBeenCalled();
    pickAll();
    await finish();
    await finish();
    expect(onFinish.mock.calls).toEqual([[['pack-1', 'pack-2']]]);
    expect(screen.getByText('Run complete.')).toBeTruthy();
    expect(button('Finish run').disabled).toBe(true);
    expect(tick().disabled).toBe(true);
  });

  it('keeps the picks when refused and can try again', async () => {
    const onFinish = vi.fn<PickRunProps['onFinish']>().mockRejectedValueOnce(new Error('no')).mockResolvedValue(undefined);
    show({ onFinish });
    pickAll();
    await finish();
    expect(screen.getByText('Run not finished. Try again.')).toBeTruthy();
    expect(tick().checked).toBe(true);
    await act(async () => {
      fireEvent.click(button('Try again'));
    });
    expect(screen.getByText('Run complete.')).toBeTruthy();
  });

  it('will not run while a product has no aisle', () => {
    show({ aisle: { p1: 'A1', p3: 'A2' } });
    expect(screen.getByText('Missing aisle for Black tea.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Finish run' })).toBeNull();
  });

  it('waits, fails with a retry, takes late data and says when there is nothing', () => {
    const onRetry = vi.fn();
    const onFinish = vi.fn();
    const { rerender } = render(<PickRun orders={[]} aisle={{}} onFinish={onFinish} loading />);
    expect(screen.getByRole('status').textContent).toBe('Loading');
    rerender(<PickRun orders={[]} aisle={{}} onFinish={onFinish} error="Could not load picking." onRetry={onRetry} />);
    fireEvent.click(button('Try again'));
    expect(onRetry).toHaveBeenCalled();
    rerender(<PickRun orders={orders} aisle={aisle} onFinish={onFinish} />);
    expect(heading().textContent).toBe('Green tea');
    rerender(<PickRun orders={[orders[2]!]} aisle={aisle} onFinish={onFinish} />);
    expect(screen.getByText('No orders to pick.')).toBeTruthy();
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  it('starts over when the run changes, but not when it only comes in again', async () => {
    const onFinish = vi.fn<PickRunProps['onFinish']>().mockResolvedValue(undefined);
    const first = [order('a', 'Ines', [['p1', 2]])];
    const { rerender } = render(<PickRun orders={first} aisle={aisle} onFinish={onFinish} />);
    fireEvent.click(tick());
    rerender(<PickRun orders={structuredClone(first)} aisle={aisle} onFinish={onFinish} />);
    expect(tick().checked).toBe(true);
    rerender(<PickRun orders={[order('b', 'Aiko', [['p1', 5]])]} aisle={aisle} onFinish={onFinish} />);
    expect(tick().checked).toBe(false);
    await finish();
    expect(onFinish).not.toHaveBeenCalled();
    fireEvent.click(tick());
    await finish();
    expect(screen.getByText('Run complete.')).toBeTruthy();
    rerender(<PickRun orders={[order('c', 'Tomás', [['p1', 1], ['p3', 1]])]} aisle={aisle} onFinish={onFinish} />);
    expect(screen.queryByText('Run complete.')).toBeNull();
    expect(heading().textContent).toBe('Green tea');
    expect(tick().disabled).toBe(false);
    expect(button('Finish run').disabled).toBe(false);
  });

  it('will not run with a count, or a sum, that is not exact', () => {
    const { rerender, onFinish } = show({ orders: [order('a', 'Ines', [['p1', Number.MAX_SAFE_INTEGER]]), order('b', 'Aiko', [['p1', 2]])] });
    expect(screen.getByText('Check the count for Green tea.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Finish run' })).toBeNull();
    rerender(<PickRun orders={[order('a', 'Ines', [['p3', 1.5]])]} aisle={aisle} onFinish={onFinish} />);
    expect(screen.getByText('Check the count for Mint.')).toBeTruthy();
  });

  it.each([
    [false, ['Previous', 'Picked', 'Next', 'Finish run']],
    [true, ['Picked', 'Previous', 'Next', 'Finish run']],
  ])('keeps the moves in the foot of the card, in the order of the width (narrow: %s)', (narrow, order) => {
    const media = vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) => ({ matches: narrow, media: query, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList,
    );
    show();
    const foot = button('Finish run').closest('.ui-card-foot')!;
    expect(foot).toBeTruthy();
    expect([...foot.querySelectorAll('button, input')].map((node) => (node instanceof HTMLInputElement ? 'Picked' : node.textContent))).toEqual(order);
    media.mockRestore();
  });

  it.each([
    [1.5, 0.5],
    [-1, 3],
  ])('checks every line, not only what two lines of a product add up to (%s and %s)', (a, b) => {
    show({ orders: [order('a', 'Ines', [['p1', a], ['p1', b]])] });
    expect(screen.getByText('Check the count for Green tea.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Finish run' })).toBeNull();
  });
});
