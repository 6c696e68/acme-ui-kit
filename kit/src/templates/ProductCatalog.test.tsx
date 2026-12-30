import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { ToastProvider } from '../components/Toast';
import { ProductCatalog, type ProductCatalogProps } from './ProductCatalog';

const tea = { id: 'p1', name: 'Green tea', category: 'Tea', price: 1250, stock: 10, tags: ['Tea'] };
const cup = { id: 'p4', name: 'Cup', category: 'Tableware', price: 2400, stock: 4, tags: ['Tableware'] };
const products = [tea, cup];

const show = (props: Partial<ProductCatalogProps> = {}) => {
  const onSave = vi.fn<ProductCatalogProps['onSave']>().mockResolvedValue(undefined);
  const all: ProductCatalogProps = { products, onSave, ...props };
  const page = (next: Partial<ProductCatalogProps>) => (
    <ToastProvider>
      <ProductCatalog {...all} {...next} />
    </ToastProvider>
  );
  const view = render(page({}));
  const leave = () => view.rerender(<ToastProvider>{null}</ToastProvider>);
  return { onSave: all.onSave as typeof onSave, leave, update: (next: Partial<ProductCatalogProps>) => view.rerender(page(next)) };
};
const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement;
const actions = (name = 'Green tea') => button(`Actions for ${name}`);
const search = () => screen.getByRole('searchbox', { name: 'Search products' }) as HTMLInputElement;
const field = (name: string) => screen.getByRole('textbox', { name }) as HTMLInputElement;
const type = (input: HTMLInputElement, value: string) => fireEvent.change(input, { target: { value } });
const titles = () => screen.queryAllByRole('heading', { level: 3 }).map((heading) => heading.textContent);
const drawer = () => screen.queryByRole('dialog', { name: 'Edit product' });
const open = (name = 'Green tea') => {
  actions(name).focus();
  fireEvent.click(actions(name));
  fireEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
};
const press = async (name: string) => {
  await act(async () => {
    fireEvent.click(button(name));
  });
};
const deferred = () => {
  let resolve!: () => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<void>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
};

describe('ProductCatalog', () => {
  it('filters by low stock and by ID, name or tag, and clears both', () => {
    show();
    const low = screen.getByRole('tab', { name: /Low stock/ });
    fireEvent.keyDown(screen.getByRole('tab', { name: /All/ }), { key: 'ArrowRight' });
    expect(low.getAttribute('aria-selected')).toBe('true');
    expect(titles()).toEqual(['Cup']);
    expect(screen.getByText('1 product')).toBeTruthy();
    type(search(), 'p1');
    expect(screen.getByText('No products match.')).toBeTruthy();
    fireEvent.click(button('Clear filters'));
    expect(titles()).toEqual(['Green tea', 'Cup']);
    expect(document.activeElement).toBe(search());
    type(search(), 'TABLEW');
    expect(titles()).toEqual(['Cup']);
    type(search(), 'green');
    expect(titles()).toEqual(['Green tea']);
  });

  it('opens the editor from the menu button and from the context menu', () => {
    show();
    open();
    expect(field('Name').value).toBe('Green tea');
    fireEvent.click(button('Cancel'));
    expect(document.activeElement).toBe(actions());
    fireEvent.contextMenu(screen.getByRole('heading', { name: 'Cup' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
    expect(field('Name').value).toBe('Cup');
  });

  it('opens the editor from the menu by keyboard', () => {
    show();
    actions().focus();
    fireEvent.keyDown(actions(), { key: 'ArrowDown' });
    const item = screen.getByRole('menuitem', { name: 'Edit' });
    expect(document.activeElement).toBe(item);
    fireEvent.keyDown(item, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(item);
    fireEvent.click(item);
    expect(field('Name').value).toBe('Green tea');
    expect(drawer()!.contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(document.activeElement).toBe(actions());
  });

  it.each(['resolve', 'reject'] as const)('unlocks when the written record changes, and a late %s leaves the next save locked', async (end) => {
    const first = deferred();
    const second = deferred();
    const onSave = vi.fn<ProductCatalogProps['onSave']>().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const { update } = show({ onSave });
    open();
    type(field('Name'), 'Sencha');
    fireEvent.click(button('Save changes'));
    update({ products: [{ ...tea, stock: 2 }, cup] });
    open();
    type(field('Name'), 'Matcha');
    fireEvent.click(button('Save changes'));
    expect(onSave).toHaveBeenLastCalledWith({ ...tea, stock: 2, name: 'Matcha' });
    await act(async () => {
      if (end === 'resolve') first.resolve();
      else first.reject(new Error('no'));
    });
    expect(button('Cancel').disabled).toBe(true);
    expect(screen.queryByRole('alert')).toBeNull();
    await act(async () => second.resolve());
    expect(drawer()).toBeNull();
    expect(titles()).toEqual(['Matcha', 'Cup']);
  });

  it.each([1.5, -1, Number.MAX_SAFE_INTEGER + 1])('does not edit a product with a stock of %s, and says why on its card', (stock) => {
    const { onSave } = show({ products: [{ ...tea, stock }, cup] });
    const why = screen.getByText(/is not a valid count/);
    expect(why.textContent).toBe(`Stock reads ${stock}, which is not a valid count. Correct the count to edit this product.`);
    expect(actions().getAttribute('aria-describedby')).toBe(why.id);
    expect(actions('Cup').hasAttribute('aria-describedby')).toBe(false);
    expect(screen.getByText('Check stock')).toBeTruthy();
    expect(screen.getAllByRole('meter')).toHaveLength(1);
    fireEvent.click(actions());
    const item = () => screen.getByRole('menuitem', { name: 'Edit' });
    expect(item().getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(item());
    expect(drawer()).toBeNull();
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
    fireEvent.contextMenu(screen.getByRole('heading', { name: 'Green tea' }));
    expect(item().getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(item());
    expect(drawer()).toBeNull();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('moves the focus to the tag field when a tag is removed', () => {
    show();
    open();
    button('Remove Tea').focus();
    fireEvent.click(button('Remove Tea'));
    expect(document.activeElement).toBe(field('Tags'));
  });

  const pressUndo = async () => {
    button('Undo').focus();
    await press('Undo');
  };

  it('returns the focus to the menu after Undo, refused or done', async () => {
    const onSave = vi.fn<ProductCatalogProps['onSave']>().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('no')).mockResolvedValue(undefined);
    show({ onSave });
    open();
    type(field('Name'), 'Sencha');
    await press('Save changes');
    await pressUndo();
    expect(screen.getByText('Could not undo. Try again.')).toBeTruthy();
    expect(document.activeElement).toBe(actions('Sencha'));
    await pressUndo();
    expect(screen.getByText('Product restored.')).toBeTruthy();
    expect(document.activeElement).toBe(actions());
  });

  it('moves the focus to the search when Undo filters the card out', async () => {
    show();
    open();
    type(field('Name'), 'Sencha');
    await press('Save changes');
    type(search(), 'sencha');
    await pressUndo();
    expect(titles()).toEqual([]);
    expect(document.activeElement).toBe(search());
  });

  it('leaves the focus where it went while Undo was pending', async () => {
    const write = deferred();
    const onSave = vi.fn<ProductCatalogProps['onSave']>().mockResolvedValueOnce(undefined).mockReturnValueOnce(write.promise);
    show({ onSave });
    open();
    type(field('Name'), 'Sencha');
    await press('Save changes');
    await pressUndo();
    search().focus();
    await act(async () => write.resolve());
    expect(document.activeElement).toBe(search());
  });

  it('discards the draft on Escape and returns to the menu', () => {
    const { onSave } = show();
    open();
    type(field('Name'), 'Other');
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(drawer()).toBeNull();
    expect(document.activeElement).toBe(actions());
    open();
    expect(field('Name').value).toBe('Green tea');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('guards name, price and repeated tags', async () => {
    const { onSave } = show();
    open();
    type(field('Tags'), ' tea ');
    fireEvent.keyDown(field('Tags'), { key: 'Enter' });
    expect(screen.getByText('Tag already added.')).toBeTruthy();
    type(field('Name'), '  ');
    type(field('Price'), '0');
    await press('Save changes');
    expect(screen.getByText('Enter a name.')).toBeTruthy();
    expect(screen.getByText('Enter a positive price.')).toBeTruthy();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('keeps a refused draft and saves it on the next try', async () => {
    const onSave = vi.fn<ProductCatalogProps['onSave']>().mockRejectedValueOnce(new Error('no')).mockResolvedValue(undefined);
    show({ onSave });
    open();
    type(field('Name'), 'Sencha');
    await press('Save changes');
    expect(screen.getByRole('alert').textContent).toContain('Product not saved. Try again.');
    expect(field('Name').value).toBe('Sencha');
    await press('Save changes');
    expect(drawer()).toBeNull();
    expect(titles()).toContain('Sencha');
  });

  it('updates the card and undoes only the latest save', async () => {
    const { onSave } = show();
    open();
    type(field('Price'), '13.00');
    type(field('Tags'), 'Spring');
    fireEvent.keyDown(field('Tags'), { key: 'Enter' });
    await press('Save changes');
    expect(onSave).toHaveBeenLastCalledWith({ ...tea, price: 1300, tags: ['Tea', 'Spring'] });
    expect(screen.getByText('$13.00')).toBeTruthy();
    expect(screen.getByText('Spring')).toBeTruthy();
    expect(document.activeElement).toBe(actions());
    open('Cup');
    type(field('Name'), 'Mug');
    await press('Save changes');
    expect(screen.getAllByRole('button', { name: 'Undo' })).toHaveLength(1);
    await press('Undo');
    expect(onSave).toHaveBeenLastCalledWith(cup);
    expect(titles()).toEqual(['Green tea', 'Cup']);
    expect(screen.getByText('$13.00')).toBeTruthy();
    expect(screen.getByText('Product restored.')).toBeTruthy();
  });

  it('offers Undo again when it is refused', async () => {
    const onSave = vi.fn<ProductCatalogProps['onSave']>().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('no')).mockResolvedValue(undefined);
    show({ onSave });
    open();
    type(field('Name'), 'Sencha');
    await press('Save changes');
    await press('Undo');
    expect(screen.getByText('Could not undo. Try again.')).toBeTruthy();
    expect(titles()).toContain('Sencha');
    await press('Undo');
    expect(titles()).toContain('Green tea');
  });

  it('keeps Undo when the page above shows the saved record, and drops it on a change from outside', async () => {
    const { update } = show();
    open();
    type(field('Name'), 'Sencha');
    await press('Save changes');
    const saved = { ...tea, name: 'Sencha' };
    update({ products: [saved, cup] });
    expect(button('Undo')).toBeTruthy();
    update({ products: [{ ...saved, stock: 3 }, cup] });
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
    update({ products: [saved, cup] });
    expect(titles()).toEqual(['Sencha', 'Cup']);
  });

  it('forgets a saved card once the props change it, also when they change back', async () => {
    const { update } = show();
    open();
    type(field('Name'), 'Sencha');
    await press('Save changes');
    update({ products: [{ ...tea, price: 999 }, cup] });
    update({ products });
    expect(titles()).toEqual(['Green tea', 'Cup']);
  });

  it.each(['resolve', 'reject'] as const)('ignores a late %s after the record went A to B to A', async (end) => {
    const write = deferred();
    const { update } = show({ onSave: () => write.promise });
    open();
    type(field('Name'), 'Sencha');
    fireEvent.click(button('Save changes'));
    expect(button('Cancel').disabled).toBe(true);
    update({ products: [{ ...tea, stock: 2 }, cup] });
    expect(drawer()).toBeNull();
    update({ products });
    await act(async () => {
      if (end === 'resolve') write.resolve();
      else write.reject(new Error('no'));
    });
    expect(titles()).toEqual(['Green tea', 'Cup']);
    expect(screen.queryByText('Product updated.')).toBeNull();
    open();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('says nothing when the save ends after the page is gone', async () => {
    const write = deferred();
    const { leave } = show({ onSave: () => write.promise });
    open();
    type(field('Name'), 'Sencha');
    fireEvent.click(button('Save changes'));
    leave();
    await act(async () => write.resolve());
    expect(screen.queryByText('Product updated.')).toBeNull();
  });

  it('moves the focus to the search when the saved card is filtered out', async () => {
    show();
    type(search(), 'green');
    open();
    type(field('Name'), 'Sencha');
    await press('Save changes');
    expect(document.activeElement).toBe(search());
  });

  it('shows loading, a failed load with retry, late data and no products', () => {
    const onRetry = vi.fn();
    const { update } = show({ products: [], loading: true });
    expect(screen.getByRole('status').textContent).toBe('Loading');
    update({ loading: false, error: 'Could not load products.', onRetry });
    fireEvent.click(button('Try again'));
    expect(onRetry).toHaveBeenCalledOnce();
    update({ loading: false });
    expect(screen.getByText('No products yet.')).toBeTruthy();
    update({ loading: false, products });
    expect(within(screen.getByRole('tablist')).getAllByRole('tab')).toHaveLength(2);
    expect(titles()).toEqual(['Green tea', 'Cup']);
  });
});
