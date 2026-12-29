import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { examples, productOf } from '../demo/examples';
import { ShopBasketDemo } from '../docs/pages/ShopBasketDemo';
import { ShopBasket, type ShopBasketProps } from './ShopBasket';
import type { OrderLine } from './shop';

const line = (id: string, count: number): OrderLine => ({ product: productOf(id), count });
const lines = [line('p1', 2), line('p3', 1)];

const props: ShopBasketProps = {
  lines,
  stock: examples.stock,
  fee: 490,
  freeAt: 5000,
  shopHref: '#/templates/shop',
  checkoutHref: '#/forms/examples',
  onSave: async () => undefined,
};

const quantity = (name: string) => screen.getByRole<HTMLInputElement>('spinbutton', { name: `Quantity of ${name}` });
const first = () => quantity(productOf('p1').name);
const type = (field: HTMLInputElement, text: string) => {
  fireEvent.input(field, { target: { value: text } });
  fireEvent.blur(field);
};
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
const remove = (id: string) => fireEvent.click(button(`Remove ${productOf(id).name}`));
const click = (element: HTMLElement) => act(async () => void fireEvent.click(element));
const checkout = () => screen.queryByRole('link', { name: 'Checkout' });
const terms = () => [...document.querySelectorAll('.ui-sums dd')].map((cell) => cell.textContent);
const deferred = () => {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => (resolve = done));
  return { promise, resolve };
};

describe('ShopBasket', () => {
  it('adds goods and shipping, free from the limit on', () => {
    const product = { ...productOf('p1'), price: 4999 };
    const page = render(<ShopBasket {...props} />);
    expect(terms()).toEqual(['$32.90', '$4.90', '$37.80']);
    page.rerender(<ShopBasket {...props} lines={[{ product, count: 1 }]} />);
    expect(terms()).toEqual(['$49.99', '$4.90', '$54.89']);
    expect(screen.getByText('$0.01 to free shipping')).toBeTruthy();
    page.rerender(<ShopBasket {...props} lines={[{ product: { ...product, price: 5000 }, count: 1 }]} />);
    expect(terms()).toEqual(['$50.00', 'Free', '$50.00']);
    expect(screen.getByText('Shipping is free')).toBeTruthy();
    page.rerender(<ShopBasket {...props} lines={[...lines, line('p4', 1)]} />);
    expect(terms()).toEqual(['$56.90', 'Free', '$56.90']);
  });

  it('suppresses totals, save and checkout for counts that are not whole stock', () => {
    render(<ShopBasket {...props} />);
    for (const text of ['11', '1.5', '0', '-1', '', 'abc']) {
      type(first(), text);
      expect(screen.getByText('Enter 1 to 10 whole units.')).toBeTruthy();
      expect(terms()).toEqual(['—', '—', '—']);
      expect(screen.queryByRole('progressbar')).toBeNull();
      expect(button('Save basket').disabled).toBe(true);
      expect(checkout()?.getAttribute('href') ?? null).toBeNull();
      type(first(), '3');
    }
    expect(terms()).toEqual(['$45.40', '$4.90', '$50.30']);
  });

  it('does not let two wrong counts add up', () => {
    render(<ShopBasket {...props} lines={[line('p1', 1.5), line('p3', 0.5)]} />);
    expect(terms()).toEqual(['—', '—', '—']);
  });

  it('keeps a changed basket from checkout until it is saved', async () => {
    const onSave = vi.fn(async () => undefined);
    render(<ShopBasket {...props} onSave={onSave} />);
    expect(checkout()?.getAttribute('href')).toBe('#/forms/examples');
    fireEvent.keyDown(first(), { key: 'ArrowUp' });
    expect(checkout()?.getAttribute('aria-disabled')).toBe('true');
    expect(checkout()?.getAttribute('href')).toBeNull();
    await click(button('Save basket'));
    expect(onSave).toHaveBeenCalledWith([line('p1', 3), line('p3', 1)]);
    expect(screen.getByText('Basket saved.')).toBeTruthy();
    expect(checkout()?.getAttribute('href')).toBe('#/forms/examples');
  });

  it('has no checkout without an address', () => {
    render(<ShopBasket {...props} checkoutHref={undefined} />);
    expect(screen.queryByText('Checkout')).toBeNull();
  });

  it('moves the focus on remove and restores place and focus on undo', () => {
    render(<ShopBasket {...props} />);
    remove('p1');
    expect(document.activeElement).toBe(quantity(productOf('p3').name));
    remove('p3');
    expect(document.activeElement).toBe(button('Undo'));
    expect(screen.getByText('Your basket is empty.')).toBeTruthy();
    expect(checkout()).toBeNull();
    fireEvent.click(button('Undo'));
    expect(document.activeElement).toBe(quantity(productOf('p3').name));
    fireEvent.click(button('Undo'));
    expect(document.activeElement).toBe(first());
    expect(screen.getAllByRole('spinbutton')[0]).toBe(first());
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
  });

  it('saves a deliberate clear', async () => {
    const onSave = vi.fn(async () => undefined);
    const page = render(<ShopBasket {...props} lines={[line('p1', 1)]} onSave={onSave} />);
    remove('p1');
    await click(button('Save basket'));
    expect(onSave).toHaveBeenCalledWith([]);
    page.rerender(<ShopBasket {...props} lines={[]} onSave={onSave} />);
    expect(screen.getByText('Basket saved.')).toBeTruthy();
    expect(screen.getByText('Your basket is empty.')).toBeTruthy();
    expect(terms()).toEqual(['$0.00', '$0.00', '$0.00']);
  });

  it('keeps the draft after a refusal and saves on retry', async () => {
    const onSave = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
    render(<ShopBasket {...props} onSave={onSave} />);
    type(first(), '4');
    await click(button('Save basket'));
    expect(screen.getByText('Basket not saved. Try again.')).toBeTruthy();
    expect(first().value).toBe('4');
    await click(button('Try again'));
    expect(onSave).toHaveBeenCalledTimes(2);
    expect(document.activeElement).toBe(button('Save basket'));
    expect(screen.getByText('Basket saved.')).toBeTruthy();
  });

  it('replaces text and undo history when new lines arrive', () => {
    const page = render(<ShopBasket {...props} />);
    remove('p3');
    fireEvent.input(first(), { target: { value: '7' } });
    page.rerender(<ShopBasket {...props} lines={[line('p1', 5)]} />);
    expect(first().value).toBe('5');
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
  });

  it('starts over when lines arrive that no save has sent, even ones equal to the draft', async () => {
    const onSave = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('offline'));
    const page = render(<ShopBasket {...props} onSave={onSave} />);
    await click(button('Save basket'));
    remove('p3');
    page.rerender(<ShopBasket {...props} lines={[line('p1', 2)]} onSave={onSave} />);
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
    type(first(), '4');
    await click(button('Save basket'));
    page.rerender(<ShopBasket {...props} lines={[line('p1', 4)]} onSave={onSave} />);
    expect(screen.queryByText('Basket not saved. Try again.')).toBeNull();
    // The refused lines were never saved: their arrival is news, not an answer.
    remove('p1');
    onSave.mockRejectedValueOnce(new Error('offline'));
    await click(button('Save basket'));
    page.rerender(<ShopBasket {...props} lines={[]} onSave={onSave} />);
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
  });

  it('keeps the undo history when the saved lines arrive after the save resolved', async () => {
    const page = render(<ShopBasket {...props} />);
    remove('p3');
    await click(button('Save basket'));
    page.rerender(<ShopBasket {...props} lines={[line('p1', 2)]} />);
    expect(screen.getByText('Basket saved.')).toBeTruthy();
    expect(button('Undo')).toBeTruthy();
  });

  it('blocks a product listed twice until one row is removed', () => {
    const errors = vi.spyOn(console, 'error');
    render(<ShopBasket {...props} lines={[line('p1', 6), line('p1', 6)]} />);
    expect(screen.getAllByText('Listed more than once. Remove one.')).toHaveLength(2);
    expect(terms()).toEqual(['—', '—', '—']);
    expect(button('Save basket').disabled).toBe(true);
    expect(checkout()?.getAttribute('href') ?? null).toBeNull();
    expect(errors).not.toHaveBeenCalled();
    const fields = () => screen.getAllByRole<HTMLInputElement>('spinbutton');
    fireEvent.click(screen.getAllByRole('button', { name: `Remove ${productOf('p1').name}` })[0] as HTMLElement);
    expect(document.activeElement).toBe(fields()[0]);
    expect(screen.queryByText('Listed more than once. Remove one.')).toBeNull();
    expect(button('Save basket').disabled).toBe(false);
    fireEvent.click(button('Undo'));
    expect(fields()).toHaveLength(2);
    expect(document.activeElement).toBe(fields()[0]);
    errors.mockRestore();
  });

  it('refuses stock that is not a safe whole number', () => {
    const page = render(<ShopBasket {...props} />);
    for (const p1 of [2.5, Infinity, Number.NaN]) {
      page.rerender(<ShopBasket {...props} stock={{ ...examples.stock, p1 }} />);
      expect(terms()).toEqual(['—', '—', '—']);
      expect(button('Save basket').disabled).toBe(true);
      expect(checkout()?.getAttribute('href') ?? null).toBeNull();
    }
  });

  it('does not let a late save touch newer lines or their lock', async () => {
    const old = deferred();
    const next = deferred();
    const onSave = vi.fn().mockReturnValueOnce(old.promise).mockReturnValueOnce(next.promise);
    const page = render(<ShopBasket {...props} onSave={onSave} />);
    fireEvent.click(button('Save basket'));
    fireEvent.click(button('Save basket'));
    expect(onSave).toHaveBeenCalledTimes(1);
    page.rerender(<ShopBasket {...props} lines={[line('p1', 5)]} onSave={onSave} />);
    fireEvent.click(button('Save basket'));
    await act(async () => old.resolve());
    expect(first().value).toBe('5');
    expect(screen.queryByText('Basket saved.')).toBeNull();
    fireEvent.click(button('Save basket'));
    expect(onSave).toHaveBeenCalledTimes(2);
    await act(async () => next.resolve());
    expect(screen.getByText('Basket saved.')).toBeTruthy();
  });

  it('ignores a save that resolves after the lines went away and back', async () => {
    const wait = deferred();
    const page = render(<ShopBasket {...props} onSave={() => wait.promise} />);
    fireEvent.click(button('Save basket'));
    page.rerender(<ShopBasket {...props} lines={[line('p1', 5)]} />);
    page.rerender(<ShopBasket {...props} />);
    await act(async () => wait.resolve());
    expect(screen.queryByText('Basket saved.')).toBeNull();
    expect(button('Save basket').getAttribute('aria-disabled')).toBeNull();
  });

  it('does not bring back typed text when the stock returns', () => {
    const page = render(<ShopBasket {...props} />);
    fireEvent.input(first(), { target: { value: 'abc' } });
    page.rerender(<ShopBasket {...props} stock={{ ...examples.stock, p1: 1 }} />);
    expect(screen.getByText('Enter 1 to 1 whole unit.')).toBeTruthy();
    page.rerender(<ShopBasket {...props} />);
    expect(first().value).toBe('2');
    expect(screen.queryByText('Enter 1 to 10 whole units.')).toBeNull();
  });

  it('covers loading, error and empty', () => {
    const onRetry = vi.fn();
    const page = render(<ShopBasket {...props} loading />);
    expect(screen.getByRole('status').textContent).toBe('Loading');
    page.rerender(<ShopBasket {...props} error="Could not load basket." onRetry={onRetry} />);
    fireEvent.click(button('Try again'));
    expect(onRetry).toHaveBeenCalled();
    page.rerender(<ShopBasket {...props} lines={[]} />);
    expect(screen.getByText('Your basket is empty.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Save basket' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Shop more' }).getAttribute('href')).toBe('#/templates/shop');
  });
});

describe('ShopBasketDemo', () => {
  it('saves into the basket the next visit reads', async () => {
    const page = render(<ShopBasketDemo />);
    expect(terms()).toEqual(['$32.90', '$4.90', '$37.80']);
    type(first(), '3');
    await click(button('Save basket'));
    page.unmount();
    render(<ShopBasketDemo />);
    expect(first().value).toBe('3');
  });
});
