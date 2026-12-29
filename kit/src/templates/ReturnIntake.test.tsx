import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { exampleShop } from '../demo/exampleShop';
import { formatCurrency } from '../lib/format';
import { ReturnIntake, type ReturnIntakeProps } from './ReturnIntake';

const order = exampleShop.A4.order;
const [cup, tea] = order.lines.map((line) => line.product.name) as [string, string];
const button = (name: string) => screen.getByRole('button', { name });
const box = (name: string) => screen.getByRole('checkbox', { name: new RegExp(name) });
const heading = (name: string) => screen.getByRole('heading', { level: 2, name });
const condition = (product: string, name: string) => within(screen.getByRole('group', { name: product })).getByRole('radio', { name: new RegExp(name) });

const page = (props: Partial<ReturnIntakeProps> = {}) => {
  const onReceive = vi.fn<ReturnIntakeProps['onReceive']>(async () => undefined);
  return { onReceive, ...render(<ReturnIntake order={order} onReceive={onReceive} {...props} />) };
};

/** Chooses the cup, calls it damaged and goes to the receipt. */
const toReceipt = () => {
  fireEvent.click(box(cup));
  fireEvent.click(button('Continue'));
  fireEvent.click(condition(cup, 'Damaged'));
  fireEvent.click(button('Continue'));
};

describe('ReturnIntake', () => {
  it('waits, retries, and takes data that comes late', () => {
    const onRetry = vi.fn();
    const onReceive = vi.fn(async () => undefined);
    const view = render(<ReturnIntake loading order={null} onReceive={onReceive} />);
    expect(screen.getByText('Loading')).toBeTruthy();
    view.rerender(<ReturnIntake error="Could not load return." onRetry={onRetry} order={null} onReceive={onReceive} />);
    expect(screen.getByText('Could not load return.')).toBeTruthy();
    fireEvent.click(button('Try again'));
    expect(onRetry).toHaveBeenCalledOnce();
    view.rerender(<ReturnIntake order={order} onReceive={onReceive} />);
    expect(box(cup)).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('takes delivered orders only', () => {
    const view = page({ order: { ...order, status: 'Sent' } });
    expect(screen.getByText('No items eligible for return.')).toBeTruthy();
    expect(screen.queryByRole('checkbox')).toBeNull();
    view.rerender(<ReturnIntake order={null} onReceive={view.onReceive} />);
    expect(screen.getByText('No items eligible for return.')).toBeTruthy();
  });

  it('asks for an item and a condition for each, and forgets the condition of one deselected', () => {
    page();
    expect(button('Back').hasAttribute('disabled')).toBe(true);
    fireEvent.click(button('Continue'));
    expect(screen.getByText('Choose an item.')).toBeTruthy();
    fireEvent.click(box(cup));
    fireEvent.click(box(tea));
    fireEvent.click(button('Continue'));
    expect(document.activeElement).toBe(heading('Inspect'));
    fireEvent.click(condition(cup, 'Damaged'));
    fireEvent.click(button('Continue'));
    expect(screen.getByText('Choose a condition for each item.')).toBeTruthy();
    fireEvent.click(button('Back'));
    expect(document.activeElement).toBe(heading('Choose items'));
    fireEvent.click(box(cup));
    fireEvent.click(box(cup));
    fireEvent.click(button('Continue'));
    expect((condition(cup, 'Damaged') as HTMLInputElement).checked).toBe(false);
  });

  it('asks for the condition of a product whose id every object has', () => {
    const [first] = order.lines;
    page({ order: { ...order, lines: [{ ...first!, product: { ...first!.product, id: 'constructor' } }] } });
    fireEvent.click(box(cup));
    fireEvent.click(button('Continue'));
    fireEvent.click(button('Continue'));
    expect(screen.getByText('Choose a condition for each item.')).toBeTruthy();
  });

  it('values the goods alone', () => {
    page();
    toReceipt();
    expect(screen.getByText('Goods value').nextElementSibling?.textContent).toBe(formatCurrency(2400));
    expect(screen.queryByText(formatCurrency(2890))).toBeNull();
    expect(screen.queryByText(tea)).toBeNull();
  });

  it('records nothing when cancelled or escaped', () => {
    const { onReceive } = page();
    toReceipt();
    const open = () => {
      button('Record return').focus();
      fireEvent.click(button('Record return'));
    };
    open();
    fireEvent.click(button('Cancel'));
    expect(document.activeElement).toBe(button('Record return'));
    open();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(button('Record return'));
    expect(onReceive).not.toHaveBeenCalled();
  });

  it('keeps the draft when refused and records once on the next try', async () => {
    let finish = () => {};
    const onReceive = vi
      .fn<ReturnIntakeProps['onReceive']>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockImplementationOnce(() => new Promise<void>((resolve) => (finish = resolve)));
    page({ onReceive });
    toReceipt();
    fireEvent.click(button('Record return'));
    const confirm = () => within(screen.getByRole('dialog')).getByRole('button', { name: 'Record return' });
    await act(async () => void fireEvent.click(confirm()));
    expect(within(screen.getByRole('dialog')).getByText('Return not recorded. Try again.')).toBeTruthy();
    await act(async () => void fireEvent.click(confirm()));
    fireEvent.click(confirm());
    await act(async () => finish());
    expect(onReceive).toHaveBeenCalledTimes(2);
    expect(onReceive).toHaveBeenLastCalledWith({ orderId: 'sale-1', items: [{ id: 'p4', condition: 'damaged' }] });
    expect(screen.getByText('Return recorded.')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('button', { name: /Back|Record return|Continue/ })).toBeNull();
    expect(document.activeElement).toBe(heading('Receipt'));
  });

  it('starts over for other lines or another order, not for the same data again', async () => {
    const view = page();
    const again = (next: typeof order) => view.rerender(<ReturnIntake order={next} onReceive={view.onReceive} />);
    toReceipt();
    fireEvent.click(button('Record return'));
    await act(async () => void fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Record return' })));
    again({ ...order });
    expect(screen.getByText('Return recorded.')).toBeTruthy();
    for (const next of [{ ...order, lines: order.lines.map((line) => ({ ...line, count: 2 })) }, { ...order, id: 'sale-2' }]) {
      again(next);
      expect(screen.queryByText('Return recorded.')).toBeNull();
      expect((box(cup) as HTMLInputElement).checked).toBe(false);
      fireEvent.click(box(cup));
    }
  });

  it.each([1.5, -1, Number.MAX_SAFE_INTEGER])('takes no order whose goods cannot be counted: price %s', (price) => {
    page({ order: { ...order, lines: order.lines.map((line) => ({ ...line, product: { ...line.product, price } })) } });
    expect(screen.getByText('No items eligible for return.')).toBeTruthy();
  });

  it('lists the items in the order of the order', async () => {
    const { onReceive } = page();
    fireEvent.click(box(tea));
    fireEvent.click(box(cup));
    fireEvent.click(button('Continue'));
    fireEvent.click(condition(tea, 'Sealed'));
    fireEvent.click(condition(cup, 'Sealed'));
    fireEvent.click(button('Continue'));
    fireEvent.click(button('Record return'));
    await act(async () => void fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Record return' })));
    expect(onReceive.mock.calls[0]?.[0].items.map((item) => item.id)).toEqual(['p4', 'p1']);
  });
});
