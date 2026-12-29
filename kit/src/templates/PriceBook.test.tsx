import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { PriceBook, type PriceBookProps } from './PriceBook';

const products = [
  { id: 'p1', name: 'Sencha', category: 'Tea', price: 1250 },
  { id: 'p2', name: 'Lapsang', category: 'Tea', price: 1600 },
  { id: 'p3', name: 'Cup', category: 'Tools', price: 900 },
];
const trade = { p1: 1100, p2: 1300, p3: 700 };
const cost = { p1: 600, p2: 700, p3: 800 };

const draw = (props: Partial<PriceBookProps> = {}) => {
  const onSave = vi.fn(async (_: Record<string, number>) => {});
  const view = render(<PriceBook products={products} trade={trade} cost={cost} onSave={onSave} {...props} />);
  return { onSave, ...view };
};

const price = (name: string) => screen.getByRole('textbox', { name: `Trade price of ${name}` }) as HTMLInputElement;
const type = (name: string, text: string) => {
  fireEvent.change(price(name), { target: { value: text } });
  fireEvent.blur(price(name));
};
const slide = (key: string, times = 1) => {
  for (let i = 0; i < times; i += 1) fireEvent.keyDown(screen.getByRole('slider', { name: 'Change all by' }), { key });
};
const margin = (name: string) => within(screen.getByRole('list', { name: 'Margins' })).getByText(name).parentElement!;
const save = () => screen.getByRole('button', { name: 'Save prices' });

describe('PriceBook', () => {
  it('moves every price from the saved one, without compounding', () => {
    draw();
    slide('ArrowLeft', 10);
    expect(price('Sencha').value).toBe('9.90');
    expect(margin('Sencha').textContent).toContain('$3.90');
    slide('ArrowRight', 5);
    expect(price('Sencha').value).toBe('10.45');
    slide('End');
    expect(price('Sencha').value).toBe('11.00');
    slide('Home');
    expect(price('Sencha').value).toBe('8.80');
  });

  it('writes a loss as a negative figure', () => {
    draw();
    expect(margin('Cup').textContent).toContain('-$1.00');
  });

  it('asks for a price above zero and at most retail', () => {
    draw();
    const problem = 'Enter a price above zero and at most retail.';
    for (const text of ['', '0', '12.51']) {
      type('Sencha', text);
      expect(screen.getByText(problem)).toBeTruthy();
      expect(save()).toHaveProperty('disabled', true);
    }
    type('Sencha', '12.50');
    expect(screen.queryByText(problem)).toBeNull();
    expect(save()).toHaveProperty('disabled', false);
  });

  it('never takes retail for a missing trade price', () => {
    draw({ trade: { p2: 1300, p3: 700 } });
    expect(price('Sencha').value).toBe('');
    slide('ArrowLeft');
    expect(price('Sencha').value).toBe('');
  });

  it('filters to changed and invalid rows, and offers all when there are none', () => {
    draw();
    fireEvent.click(screen.getByRole('switch', { name: 'Changed only' }));
    expect(screen.getByText('No changes.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Show all' }));
    type('Sencha', '10');
    type('Cup', '');
    fireEvent.click(screen.getByRole('switch', { name: 'Changed only' }));
    expect(price('Sencha')).toBeTruthy();
    expect(price('Cup')).toBeTruthy();
    expect(screen.queryByRole('textbox', { name: 'Trade price of Lapsang' })).toBeNull();
  });

  it('reverts one price and leaves the others', () => {
    draw();
    slide('ArrowLeft', 10);
    fireEvent.click(screen.getByRole('button', { name: 'Revert Sencha' }));
    expect(price('Sencha').value).toBe('11.00');
    expect(price('Lapsang').value).toBe('11.70');
  });

  it('saves only the valid changes, then counts from them', async () => {
    const { onSave } = draw();
    type('Sencha', '10');
    type('Lapsang', '99');
    await act(async () => fireEvent.click(save()));
    expect(onSave).toHaveBeenCalledWith({ p1: 1000 });
    expect(screen.getByText('Prices saved.')).toBeTruthy();
    expect(price('Lapsang').value).toBe('99.00');
    slide('ArrowLeft', 10);
    expect(price('Sencha').value).toBe('9.00');
  });

  it('keeps the draft when saving fails, and tries again', async () => {
    const onSave = vi.fn<PriceBookProps['onSave']>().mockRejectedValueOnce(new Error('no')).mockResolvedValue();
    draw({ onSave });
    slide('ArrowLeft', 10);
    await act(async () => fireEvent.click(save()));
    expect(screen.getByText('Prices not saved. Try again.')).toBeTruthy();
    expect(price('Sencha').value).toBe('9.90');
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Try again' })));
    expect(onSave).toHaveBeenLastCalledWith({ p1: 990, p2: 1170, p3: 630 });
    expect(screen.queryByText('Prices not saved. Try again.')).toBeNull();
    expect(screen.getByRole('slider').getAttribute('aria-valuenow')).toBe('0');
  });

  it('moves the focus on when the pressed button goes off or away', async () => {
    draw();
    type('Sencha', '10');
    type('Lapsang', '12');
    const revert = (name: string) => {
      const button = screen.getByRole('button', { name: `Revert ${name}` });
      act(() => button.focus());
      fireEvent.click(button);
    };
    revert('Sencha');
    expect(document.activeElement).toBe(price('Sencha'));
    type('Sencha', '10');
    fireEvent.click(screen.getByRole('switch', { name: 'Changed only' }));
    revert('Sencha');
    expect(document.activeElement).toBe(price('Lapsang'));
    revert('Lapsang');
    expect(document.activeElement).toBe(screen.getByRole('switch', { name: 'Changed only' }));
    const all = screen.getByRole('button', { name: 'Show all' });
    act(() => all.focus());
    fireEvent.click(all);
    expect(document.activeElement).toBe(screen.getByRole('switch', { name: 'Changed only' }));
    type('Sencha', '10');
    act(() => save().focus());
    await act(async () => fireEvent.click(save()));
    expect(document.activeElement?.textContent).toBe('Prices saved.');
  });

  it('keeps the row being typed in while the price passes the saved one', () => {
    draw();
    type('Sencha', '10');
    fireEvent.click(screen.getByRole('switch', { name: 'Changed only' }));
    act(() => price('Sencha').focus());
    fireEvent.change(price('Sencha'), { target: { value: '11' } });
    expect(price('Sencha')).toBeTruthy();
    act(() => price('Sencha').blur());
    expect(screen.getByText('No changes.')).toBeTruthy();
  });

  it('takes new saved prices and new products over old drafts', () => {
    const onSave = async () => {};
    const { rerender } = draw();
    type('Sencha', '10');
    type('Lapsang', '12');
    rerender(<PriceBook products={products} trade={{ ...trade, p1: 1050 }} cost={cost} onSave={onSave} />);
    expect(price('Sencha').value).toBe('10.50');
    expect(price('Lapsang').value).toBe('12.00');
    rerender(<PriceBook products={products.slice(1)} trade={trade} cost={cost} onSave={onSave} />);
    expect(price('Lapsang').value).toBe('13.00');
  });

  it('rounds exactly when the price times the percent leaves the safe range', async () => {
    const { onSave } = draw({ products: [{ ...products[0]!, price: 1000000000000051 }], trade: { p1: 1000000000000051 } });
    slide('ArrowLeft');
    await act(async () => fireEvent.click(save()));
    expect(onSave).toHaveBeenCalledWith({ p1: 990000000000050 });
  });

  it('draws no margin it cannot count in whole cents', () => {
    draw({ cost: { p1: 600.5, p2: Number.NaN, p3: -Number.MAX_SAFE_INTEGER } });
    expect(screen.queryByRole('list', { name: 'Margins' })).toBeNull();
  });

  it('keeps a price that arrived while saving over the one that was sent', async () => {
    let finish = () => {};
    const onSave = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const { rerender } = draw({ onSave });
    type('Sencha', '10');
    type('Lapsang', '12');
    fireEvent.click(save());
    rerender(<PriceBook products={products} trade={{ ...trade, p1: 1050 }} cost={cost} onSave={onSave} />);
    await act(async () => finish());
    expect(price('Sencha').value).toBe('10.50');
    expect(screen.getByText('No changes')).toBeTruthy();
    expect(save()).toHaveProperty('disabled', true);
    type('Lapsang', '13');
    expect(screen.getByText('1 changed')).toBeTruthy();
    expect(screen.getByText('Tools')).toBeTruthy();
    expect(screen.getByText('Tea · was $12.00')).toBeTruthy();
  });

  it('ignores a late save when the price changed and changed back meanwhile', async () => {
    let finish = () => {};
    const onSave = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const { rerender } = draw({ onSave });
    type('Sencha', '10');
    fireEvent.click(save());
    rerender(<PriceBook products={products} trade={{ ...trade, p1: 1050 }} cost={cost} onSave={onSave} />);
    rerender(<PriceBook products={products} trade={trade} cost={cost} onSave={onSave} />);
    await act(async () => finish());
    expect(price('Sencha').value).toBe('11.00');
    expect(screen.getByText('No changes')).toBeTruthy();
  });

  it('keeps the two bulk controls in one row that wraps', () => {
    draw();
    const row = screen.getByRole('slider').closest('.ui-form-row');
    expect(row?.contains(screen.getByRole('switch', { name: 'Changed only' }))).toBe(true);
  });

  it('shows loading, a load error with retry, late data and nothing to price', () => {
    const onRetry = vi.fn();
    const onSave = async () => {};
    const { rerender } = draw({ loading: true, products: [] });
    expect(screen.getByRole('status').textContent).toBe('Loading');
    rerender(<PriceBook products={[]} trade={{}} cost={{}} onSave={onSave} error="Could not load prices." onRetry={onRetry} />);
    expect(screen.getByText('Could not load prices.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
    rerender(<PriceBook products={[]} trade={{}} cost={{}} onSave={onSave} />);
    expect(screen.getByText('No products to price.')).toBeTruthy();
    rerender(<PriceBook products={products} trade={trade} cost={cost} onSave={onSave} />);
    expect(price('Sencha').value).toBe('11.00');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });
});
