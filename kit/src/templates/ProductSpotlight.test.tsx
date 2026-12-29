import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { examples, productOf } from '../demo/examples';
import { ProductSpotlightDemo } from '../docs/pages/ProductSpotlightDemo';
import { ProductSpotlight, type ProductSpotlightProps } from './ProductSpotlight';

const props: ProductSpotlightProps = {
  product: productOf('p1'),
  available: 8,
  inBasket: 2,
  facts: [{ term: 'Category', value: 'Tea' }],
  care: ['Keep dry.', 'Seal after use.'],
  onAdd: async () => undefined,
  basketHref: '#/templates/basket',
  shopHref: '#/templates/shop',
};

const quantity = () => screen.getByRole<HTMLInputElement>('spinbutton', { name: 'Quantity' });
const addButton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Add to basket' });
const type = (text: string) => {
  fireEvent.input(quantity(), { target: { value: text } });
  fireEvent.blur(quantity());
};
const click = (element: HTMLElement) => act(async () => void fireEvent.click(element));
const deferred = () => {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => (resolve = done));
  return { promise, resolve };
};

describe('ProductSpotlight', () => {
  it('shows the price under the name and switches the view', () => {
    render(<ProductSpotlight {...props} />);
    expect(screen.getByRole('heading', { level: 1 }).nextElementSibling?.textContent).toBe('$12.50');
    fireEvent.click(screen.getByRole('radio', { name: 'Detail' }));
    expect(screen.getByRole('radio', { name: 'Detail' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('link', { name: 'View basket' }).getAttribute('href')).toBe('#/templates/basket');
    expect(screen.getByRole('link', { name: 'Back to shop' }).getAttribute('href')).toBe('#/templates/shop');
  });

  it('refuses too many, fractions, nothing and text, on blur and on Enter', async () => {
    const onAdd = vi.fn(async () => undefined);
    render(<ProductSpotlight {...props} onAdd={onAdd} />);
    for (const text of ['9', '1.5', '0', '-1', '', 'abc']) {
      type(text);
      expect(screen.getByText('Choose 1 to 8 whole units.')).toBeTruthy();
      await click(addButton());
      expect(document.activeElement).toBe(quantity());
      type('2');
      expect(screen.queryByText('Choose 1 to 8 whole units.')).toBeNull();
    }
    fireEvent.input(quantity(), { target: { value: 'two' } });
    fireEvent.keyDown(quantity(), { key: 'Enter' });
    expect(screen.getByText('Choose 1 to 8 whole units.')).toBeTruthy();
    expect(onAdd).not.toHaveBeenCalled();
    fireEvent.keyDown(quantity(), { key: 'ArrowUp' });
    await click(addButton());
    expect(onAdd).toHaveBeenCalledWith(3);
  });

  it('adds once on a double click and announces only what the props carry', async () => {
    const wait = deferred();
    const onAdd = vi.fn(() => wait.promise);
    const page = render(<ProductSpotlight {...props} onAdd={onAdd} />);
    fireEvent.click(addButton());
    fireEvent.click(addButton());
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(quantity().readOnly).toBe(true);
    await act(async () => wait.resolve());
    expect(screen.queryByText(/in basket\./)).toBeNull();
    page.rerender(<ProductSpotlight {...props} onAdd={onAdd} inBasket={3} available={7} />);
    expect(screen.getAllByText('3 in basket.')).toHaveLength(1);
    expect(screen.getAllByText('7 available to add')).toHaveLength(1);
  });

  it('refuses a unit that would take the line past a safe amount', async () => {
    const onAdd = vi.fn(async () => undefined);
    const product = { ...productOf('p1'), price: Number.MAX_SAFE_INTEGER };
    render(<ProductSpotlight {...props} product={product} inBasket={1} available={1} onAdd={onAdd} />);
    await click(addButton());
    expect(onAdd).not.toHaveBeenCalled();
    expect(screen.getByText('Choose 1 to 1 whole unit.')).toBeTruthy();
    expect(document.activeElement).toBe(quantity());
  });

  it('keeps the draft after a refusal and adds on retry', async () => {
    const onAdd = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
    render(<ProductSpotlight {...props} onAdd={onAdd} />);
    type('3');
    await click(addButton());
    expect(screen.getByText('Could not add to basket. Try again.')).toBeTruthy();
    expect(quantity().value).toBe('3');
    await click(screen.getByRole('button', { name: 'Try again' }));
    expect(onAdd).toHaveBeenLastCalledWith(3);
    expect(document.activeElement).toBe(addButton());
    expect(screen.queryByText('Could not add to basket. Try again.')).toBeNull();
  });

  it('replaces text that was not committed when new data arrives', () => {
    const page = render(<ProductSpotlight {...props} />);
    fireEvent.input(quantity(), { target: { value: 'abc' } });
    page.rerender(<ProductSpotlight {...props} available={5} />);
    expect(quantity().value).toBe('1');
    expect(screen.queryByText('Choose 1 to 5 whole units.')).toBeNull();
    fireEvent.input(quantity(), { target: { value: '4' } });
    page.rerender(<ProductSpotlight {...props} product={{ ...productOf('p1'), price: 1300 }} />);
    expect(quantity().value).toBe('1');
  });

  it('does not let a late answer touch another product', async () => {
    const wait = deferred();
    const other = vi.fn(async () => undefined);
    const page = render(<ProductSpotlight {...props} onAdd={() => wait.promise} />);
    fireEvent.click(addButton());
    page.rerender(<ProductSpotlight {...props} product={productOf('p2')} onAdd={other} />);
    type('4');
    await act(async () => wait.resolve());
    expect(quantity().value).toBe('4');
    expect(screen.queryByText('2 in basket.')).toBeNull();
    await click(addButton());
    expect(other).toHaveBeenCalledWith(4);
  });

  it('does not bring back text or take a late answer after the data went away and back', async () => {
    const wait = deferred();
    const onAdd = vi.fn().mockReturnValueOnce(wait.promise).mockResolvedValue(undefined);
    const page = render(<ProductSpotlight {...props} onAdd={onAdd} />);
    type('4');
    page.rerender(<ProductSpotlight {...props} available={5} onAdd={onAdd} />);
    page.rerender(<ProductSpotlight {...props} onAdd={onAdd} />);
    expect(quantity().value).toBe('1');
    fireEvent.click(addButton());
    page.rerender(<ProductSpotlight {...props} available={5} onAdd={onAdd} />);
    page.rerender(<ProductSpotlight {...props} onAdd={onAdd} />);
    type('3');
    await act(async () => wait.resolve());
    expect(quantity().value).toBe('3');
    expect(screen.queryByText('2 in basket.')).toBeNull();
    await click(addButton());
    expect(onAdd).toHaveBeenLastCalledWith(3);
  });

  it('counts one unit in the singular', () => {
    render(<ProductSpotlight {...props} available={1} />);
    type('2');
    expect(screen.getByText('Choose 1 to 1 whole unit.')).toBeTruthy();
  });

  it('covers loading, error, missing and sold out', () => {
    const onRetry = vi.fn();
    const page = render(<ProductSpotlight {...props} loading />);
    expect(screen.getByRole('status').textContent).toBe('Loading');
    page.rerender(<ProductSpotlight {...props} error="Could not load product." onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
    page.rerender(<ProductSpotlight {...props} product={null} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Product');
    expect(screen.getByText('Product not found.')).toBeTruthy();
    page.rerender(<ProductSpotlight {...props} available={0} />);
    expect(screen.getByText('Sold out.')).toBeTruthy();
    expect(addButton().disabled).toBe(true);
  });
});

describe('ProductSpotlightDemo', () => {
  it('merges into the basket until sold out, and reads it afresh on return', async () => {
    window.location.hash = '#/templates/item';
    const page = render(<ProductSpotlightDemo />);
    expect(screen.getByText('8 available to add')).toBeTruthy();
    type('9');
    expect(screen.getByText('Choose 1 to 8 whole units.')).toBeTruthy();
    type('8');
    addButton().focus();
    await click(addButton());
    expect(screen.getByText('10 in basket.')).toBeTruthy();
    expect(screen.getByText('Sold out.')).toBeTruthy();
    expect(document.activeElement).toBe(quantity());
    expect(examples.readBasket().filter((line) => line.product.id === 'p1').map((line) => line.count)).toEqual([10]);
    page.unmount();
    render(<ProductSpotlightDemo />);
    expect(screen.getByText('Sold out.')).toBeTruthy();
  });

  it('does not find an unknown id', () => {
    for (const id of ['nope', 'constructor']) {
      window.location.hash = `#/templates/item?id=${id}`;
      const page = render(<ProductSpotlightDemo />);
      expect(screen.getByText('Product not found.')).toBeTruthy();
      page.unmount();
    }
    window.location.hash = '';
  });
});
