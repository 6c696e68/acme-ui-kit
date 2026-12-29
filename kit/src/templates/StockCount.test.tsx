import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { StockCount, type StockCountProps } from './StockCount';

const product = (id: string, name: string) => ({ id, name, category: 'Tea', price: 100 });
const line = (id: string, name: string, expected: number, actual: number | null = null) => ({ product: product(id, name), expected, actual });

const bins: StockCountProps['bins'] = [
  { id: 'north', finished: false, items: [line('p1', 'Green tea', 5), line('p4', 'Cup', 3)] },
  { id: 'south', finished: false, items: [line('p1', 'Green tea', 3)] },
  { id: 'west', finished: true, items: [line('p1', 'Green tea', 2, 2)] },
];

const show = (props: Partial<StockCountProps> = {}) => {
  const onCount = vi.fn<StockCountProps['onCount']>().mockResolvedValue(undefined);
  const view = render(<StockCount bins={bins} onCount={onCount} {...props} />);
  return { onCount, ...view };
};
const field = (name: string) => screen.getByRole('spinbutton', { name: `Actual count of ${name}` }) as HTMLInputElement;
const row = (name: string) => within(screen.getByRole('rowheader', { name }).closest('tr')!);
const type = (name: string, value: string) => {
  fireEvent.change(field(name), { target: { value } });
  fireEvent.blur(field(name));
};
const enter = (name: string) => {
  field(name).focus();
  fireEvent.keyDown(field(name), { key: 'Enter' });
};
const submit = async () => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Submit count' }));
  });
};
const bin = (id: string) => fireEvent.change(screen.getByRole('combobox', { name: 'Bin' }), { target: { value: id } });
const ring = () => screen.getByRole('progressbar', { name: 'Counted lines' });

describe('StockCount', () => {
  it('tells an uncounted line from a count of zero and signs the difference', () => {
    show();
    expect(row('Green tea').getByText('Not counted')).toBeTruthy();
    type('Green tea', '0');
    expect(row('Green tea').getByText('−5 short')).toBeTruthy();
    type('Green tea', '3');
    expect(row('Green tea').getByText('−2 short')).toBeTruthy();
    type('Cup', '3');
    expect(row('Cup').getByText('0, matches')).toBeTruthy();
    type('Cup', '4');
    expect(row('Cup').getByText('+1 over')).toBeTruthy();
    expect(ring().getAttribute('aria-valuenow')).toBe('2');
    fireEvent.click(screen.getByRole('button', { name: 'Reset Cup' }));
    expect(field('Cup').value).toBe('');
    expect(field('Green tea').value).toBe('3');
    expect(ring().getAttribute('aria-valuenow')).toBe('1');
  });

  it('commits on Enter before the focus moves on, and reaches the submit when complete', () => {
    show();
    field('Green tea').focus();
    fireEvent.change(field('Green tea'), { target: { value: '3' } });
    enter('Green tea');
    expect(document.activeElement).toBe(field('Cup'));
    expect(row('Green tea').getByText('−2 short')).toBeTruthy();
    fireEvent.keyDown(field('Cup'), { key: 'ArrowUp' });
    enter('Cup');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Submit count' }));
  });

  it('refuses a count that is not whole and a bin with lines left', async () => {
    const { onCount } = show();
    await submit();
    expect(screen.getByText('Count every line.')).toBeTruthy();
    expect(document.activeElement).toBe(field('Green tea'));
    fireEvent.change(field('Green tea'), { target: { value: '1.5' } });
    enter('Green tea');
    expect(screen.getByText('Enter a whole count of zero or more.')).toBeTruthy();
    expect(document.activeElement).toBe(field('Green tea'));
    type('Green tea', '-1');
    type('Cup', '1');
    await submit();
    expect(screen.getByText('Enter a whole count of zero or more.')).toBeTruthy();
    expect(onCount).not.toHaveBeenCalled();
  });

  it('keeps each bin apart, sends counts by product and locks what was saved', async () => {
    const { onCount } = show();
    type('Green tea', '4');
    type('Cup', '0');
    bin('south');
    expect(field('Green tea').value).toBe('');
    bin('north');
    expect(field('Green tea').value).toBe('4');
    await submit();
    expect(onCount).toHaveBeenCalledWith({ bin: 'north', counts: { p1: 4, p4: 0 } });
    expect(screen.getByText('Count saved.')).toBeTruthy();
    expect(screen.getByRole('option', { name: 'North, counted' })).toBeTruthy();
    expect(field('Green tea').readOnly).toBe(true);
    expect(screen.queryByRole('button', { name: 'Submit count' })).toBeNull();
  });

  it('locks a finished bin', () => {
    show();
    expect(screen.getByRole('option', { name: 'West, counted' })).toBeTruthy();
    bin('west');
    expect(screen.getByText('Counted')).toBeTruthy();
    expect(field('Green tea').readOnly).toBe(true);
    expect(screen.queryByRole('button', { name: /^(Reset|Submit)/ })).toBeNull();
  });

  it('writes once, keeps the counts when refused and can try again', async () => {
    let refuse!: (reason: Error) => void;
    const onCount = vi
      .fn<StockCountProps['onCount']>()
      .mockReturnValueOnce(new Promise((_, reject) => (refuse = reject)))
      .mockResolvedValue(undefined);
    show({ onCount });
    bin('south');
    type('Green tea', '3');
    await submit();
    fireEvent.click(screen.getByRole('button', { name: /Submit count/ }));
    expect(onCount).toHaveBeenCalledTimes(1);
    await act(async () => refuse(new Error('no')));
    expect(screen.getByText('Count not saved. Try again.')).toBeTruthy();
    expect(field('Green tea').value).toBe('3');
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    });
    expect(screen.getByText('Count saved.')).toBeTruthy();
  });

  it('waits, fails with a retry, then takes late data', () => {
    const onRetry = vi.fn();
    const onCount = vi.fn();
    const { rerender } = render(<StockCount bins={[]} onCount={onCount} loading />);
    expect(screen.getByRole('status').textContent).toBe('Loading');
    rerender(<StockCount bins={[]} onCount={onCount} error="Could not load bins." onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
    rerender(<StockCount bins={bins} onCount={onCount} />);
    expect(field('Green tea')).toBeTruthy();
  });

  it('says so when there is nothing to count', () => {
    const { rerender } = show({ bins: [] });
    expect(screen.getByText('No bins assigned.')).toBeTruthy();
    expect(screen.queryByRole('progressbar')).toBeNull();
    rerender(<StockCount bins={[{ id: 'north', items: [], finished: false }]} onCount={vi.fn()} />);
    expect(screen.getByText('No lines in this bin.')).toBeTruthy();
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Submit count' })).toBeNull();
  });

  it('drops what was typed and saved when the data of a bin is replaced', async () => {
    const { onCount, rerender } = show();
    type('Green tea', '4');
    type('Cup', '0');
    await submit();
    const fresh: StockCountProps['bins'] = [{ id: 'north', finished: false, items: [line('p1', 'Green tea', 5, 1), line('p4', 'Cup', 3, 2)] }, ...bins.slice(1)];
    rerender(<StockCount bins={fresh} onCount={onCount} />);
    expect(field('Green tea').value).toBe('1');
    expect(field('Cup').value).toBe('2');
    expect(field('Green tea').readOnly).toBe(false);
    expect(screen.queryByText('Count saved.')).toBeNull();
    expect(screen.getByRole('button', { name: 'Submit count' })).toBeTruthy();
    rerender(<StockCount bins={bins} onCount={onCount} />);
    expect(field('Green tea').value).toBe('');
  });

  it('keeps the counts over equal data and keeps saying saved when the data comes back finished', async () => {
    const { onCount, rerender } = show();
    type('Green tea', '4');
    rerender(<StockCount bins={structuredClone(bins)} onCount={onCount} />);
    expect(field('Green tea').value).toBe('4');
    type('Cup', '0');
    await submit();
    rerender(<StockCount bins={[{ id: 'north', finished: true, items: [line('p1', 'Green tea', 5, 4), line('p4', 'Cup', 3, 0)] }, ...bins.slice(1)]} onCount={onCount} />);
    expect(screen.getByText('Count saved.')).toBeTruthy();
    expect(screen.getByText('Counted')).toBeTruthy();
  });

  it('stops at text that is not a number, on Enter and on the way to submit', async () => {
    const { onCount } = show();
    bin('south');
    type('Green tea', '3');
    field('Green tea').focus();
    fireEvent.change(field('Green tea'), { target: { value: 'abc' } });
    fireEvent.keyDown(field('Green tea'), { key: 'Enter' });
    expect(document.activeElement).toBe(field('Green tea'));
    expect(field('Green tea').value).toBe('abc');
    expect(screen.getByText('Enter a whole count of zero or more.')).toBeTruthy();
    fireEvent.blur(field('Green tea'));
    fireEvent.blur(field('Green tea'));
    await submit();
    expect(onCount).not.toHaveBeenCalled();
    expect(screen.getByText('Enter a whole count of zero or more.')).toBeTruthy();
    type('Green tea', '2');
    expect(screen.queryByText('Enter a whole count of zero or more.')).toBeNull();
    type('Green tea', 'two');
    fireEvent.click(screen.getByRole('button', { name: 'Reset Green tea' }));
    expect(screen.queryByText('Enter a whole count of zero or more.')).toBeNull();
  });

  it('moves the focus to the field of the line that was reset', () => {
    show();
    type('Cup', '3');
    const reset = screen.getByRole('button', { name: 'Reset Cup' });
    reset.focus();
    fireEvent.click(reset);
    expect(document.activeElement).toBe(field('Cup'));
  });

  it('drops text still being typed when the data of the bin is replaced', () => {
    const { onCount, rerender } = show();
    field('Green tea').focus();
    fireEvent.change(field('Green tea'), { target: { value: '7' } });
    rerender(<StockCount bins={[{ id: 'north', finished: false, items: [line('p1', 'Green tea', 5, 2), line('p4', 'Cup', 3)] }, ...bins.slice(1)]} onCount={onCount} />);
    expect(field('Green tea').value).toBe('2');
    fireEvent.blur(field('Green tea'));
    expect(field('Green tea').value).toBe('2');
  });
});
