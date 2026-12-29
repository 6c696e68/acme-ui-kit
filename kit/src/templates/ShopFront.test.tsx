import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { products } from '../demo/data';
import { ShopFront, type ShopFrontProps } from './ShopFront';

const season = { title: 'A tea flight', note: 'Compare green, smoked and mint teas.', href: '#/templates/tasting' };
const itemHref = (id: string) => `#/templates/item?id=${id}`;
const view = (props: Partial<ShopFrontProps> = {}) => <ShopFront products={products} season={season} itemHref={itemHref} {...props} />;

const count = () => screen.getByRole('status').textContent;
const names = () => screen.queryAllByRole('link', { name: /^View / }).map((link) => link.getAttribute('aria-label')!.slice(5));
const thumb = (name: string) => screen.getByRole('slider', { name });
const press = (name: string, key: string, times = 1) => {
  for (let index = 0; index < times; index += 1) fireEvent.keyDown(thumb(name), { key });
};
const category = (label: string) => {
  const option = screen.getByRole<HTMLOptionElement>('option', { name: label });
  fireEvent.change(screen.getByRole('combobox', { name: 'Category' }), { target: { value: option.value } });
};
const shownPrice = (name: string) => thumb(name).getAttribute('aria-valuetext');

describe('ShopFront', () => {
  it('shows the season, one h1 and every product with its link', () => {
    render(view());
    expect(screen.getByRole('heading', { level: 1, name: 'Tea shop' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'A tea flight' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'See times' }).getAttribute('href')).toBe('#/templates/tasting');
    expect(names()).toHaveLength(8);
    expect(screen.getByRole('link', { name: 'View Green tea, 100 g' }).getAttribute('href')).toBe('#/templates/item?id=p1');
    expect(count()).toBe('8 products');
  });

  it('keeps a category and both ends of a price range, in source order', () => {
    render(view());
    category('Tea');
    // $6.50 + 14 steps = $7.90, and 465 steps down from $59.00 = $12.50.
    press('Minimum price', 'ArrowRight', 14);
    press('Maximum price', 'ArrowLeft', 465);
    expect(shownPrice('Minimum price')).toBe('$7.90');
    expect(shownPrice('Maximum price')).toBe('$12.50');
    expect(names()).toEqual(['Green tea, 100 g', 'Mint from the garden, 50 g']);
    expect(count()).toBe('2 products');
    expect(screen.getByText('$7.90 – $12.50')).toBeTruthy();
  });

  it('steps by ten cents, jumps to the ends and holds equal bounds', () => {
    render(view());
    press('Minimum price', 'ArrowRight');
    expect(shownPrice('Minimum price')).toBe('$6.60');
    press('Minimum price', 'Home');
    press('Maximum price', 'Home');
    expect(shownPrice('Maximum price')).toBe('$6.50');
    expect(names()).toEqual(['Paper filters, 100']);
    expect(count()).toBe('1 product');
    press('Maximum price', 'End');
    expect(names()).toHaveLength(8);
  });

  it('keeps the dearest product when the prices are not whole steps apart', () => {
    render(view({ products: [products[0]!, { ...products[1]!, price: 1492 }] }));
    press('Maximum price', 'Home');
    press('Maximum price', 'End');
    expect(names()).toHaveLength(2);
  });

  it.each(['Minimum price', 'Maximum price'])('ends %s on the highest price itself, between two steps', (name) => {
    render(view({ products: [products[0]!, { ...products[1]!, price: 1492 }] }));
    press(name, 'Home');
    press(name, 'End');
    expect(shownPrice(name)).toBe('$14.92');
    expect(names()).toContain(products[1]!.name);
  });

  it('keeps both ends of the widest price range in the safe integers', () => {
    render(view({ products: [{ ...products[0]!, price: 0 }, { ...products[1]!, price: Number.MAX_SAFE_INTEGER }] }));
    press('Minimum price', 'End');
    expect(names()).toEqual([products[1]!.name]);
    press('Minimum price', 'Home');
    press('Maximum price', 'Home');
    expect(names()).toEqual([products[0]!.name]);
    press('Maximum price', 'End');
    expect(names()).toHaveLength(2);
    for (const name of ['Minimum price', 'Maximum price']) {
      for (const attribute of ['aria-valuemin', 'aria-valuemax', 'aria-valuenow']) {
        expect(Number.isSafeInteger(Number(thumb(name).getAttribute(attribute)))).toBe(true);
      }
    }
  });

  it('keeps a category named like a wildcard apart from all categories', () => {
    render(view({ products: [products[0]!, { ...products[1]!, category: '*' }] }));
    category('*');
    expect(names()).toEqual([products[1]!.name]);
    category('All categories');
    expect(names()).toHaveLength(2);
  });

  it('says when nothing matches, and clearing restores both filters', () => {
    render(view());
    category('Gifts');
    press('Maximum price', 'Home');
    expect(screen.getByText('No products in this range.')).toBeTruthy();
    expect(count()).toBe('0 products');
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(names()).toHaveLength(8);
    expect(shownPrice('Maximum price')).toBe('$59.00');
    expect(document.activeElement).toBe(screen.getByRole('combobox', { name: 'Category' }));
  });

  it('shows a single price as text', () => {
    render(view({ products: [products[0]!] }));
    expect(screen.queryByRole('slider')).toBeNull();
    expect(screen.getAllByText('$12.50').length).toBeGreaterThan(1);
  });

  it('starts the filters afresh for other goods', () => {
    const { rerender } = render(view());
    category('Tools');
    rerender(view({ products: products.slice(0, 3) }));
    expect(names()).toHaveLength(3);
    // The goods that left come back without the old filter.
    rerender(view());
    expect(names()).toHaveLength(8);
  });

  it('loads, fails with a retry, and then shows late data', () => {
    const onRetry = vi.fn();
    const { rerender } = render(view({ loading: true, products: [] }));
    expect(screen.getByRole('status').textContent).toBe('Loading');
    expect(screen.queryByText('The shop is empty.')).toBeNull();
    rerender(view({ error: 'Could not load the shop.', onRetry, products: [] }));
    expect(screen.getByRole('alert').textContent).toContain('Could not load the shop.');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
    rerender(view());
    expect(names()).toHaveLength(8);
  });

  it('says when the shop is empty', () => {
    render(view({ products: [] }));
    expect(screen.getByText('The shop is empty.')).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.queryByRole('slider')).toBeNull();
  });
});
