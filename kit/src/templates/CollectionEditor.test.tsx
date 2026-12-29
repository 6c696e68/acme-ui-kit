import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { ThemeProvider } from '../components/Theme';
import { CollectionEditorDemo } from '../docs/pages/CollectionEditorDemo';
import { CollectionEditor, type CollectionEditorProps } from './CollectionEditor';
import type { Product } from './shop';

const products: Product[] = [
  { id: 'p1', name: 'Green tea, 100 g', category: 'Tea', price: 1250 },
  { id: 'p2', name: 'Smoked black tea, 100 g', category: 'Tea', price: 1490 },
  { id: 'p3', name: 'Mint from the garden, 50 g', category: 'Tea', price: 790 },
  { id: 'p4', name: 'Stoneware cup', category: 'Tableware', price: 2400 },
];
const shelves = [
  { id: 'morning', name: 'Morning', ids: ['p1', 'p4', 'p3'] },
  { id: 'evening', name: 'Evening', ids: ['p3', 'p2'] },
];

const show = (props: Partial<CollectionEditorProps> = {}) => {
  const onSave = vi.fn(async () => {});
  const view = render(<CollectionEditor products={products} shelves={shelves} onSave={onSave} {...props} />);
  return { onSave, ...view };
};

const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name });
const press = (name: string | RegExp) => fireEvent.click(button(name));
const order = () => within(screen.getByRole('list', { name: 'Preview' })).getAllByRole('listitem').map((item) => item.textContent);
const shelf = (name: string) => screen.getByRole('treeitem', { name: new RegExp(name) });
const combobox = () => screen.getByRole<HTMLInputElement>('combobox', { name: 'Find a product' });
const type = (text: string) => fireEvent.change(combobox(), { target: { value: text } });

const onSave = async () => {};
const morning = (ids: string[]) => [{ id: 'morning', name: 'Morning', ids }, shelves[1]!];
const firstOrder = ['Green tea, 100 g', 'Stoneware cup', 'Mint from the garden, 50 g'];
const choose = (name: string) => {
  type(name);
  fireEvent.keyDown(combobox(), { key: 'ArrowDown' });
  fireEvent.keyDown(combobox(), { key: 'Enter' });
};
/** A save that is answered by hand. */
const held = () => {
  let settle: (ok: boolean) => void = () => {};
  const save = () => new Promise<void>((resolve, reject) => (settle = (ok) => (ok ? resolve() : reject(new Error('no')))));
  return { save, answer: (ok: boolean) => act(async () => settle(ok)) };
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('CollectionEditor', () => {
  it('shows the loading and error states and mounts late data', () => {
    const onRetry = vi.fn();
    const onSave = vi.fn(async () => {});
    const view = render(<CollectionEditor loading products={[]} shelves={[]} onSave={onSave} />);
    expect(screen.getByText('Loading')).toBeTruthy();
    view.rerender(<CollectionEditor error="Could not load collections." onRetry={onRetry} products={[]} shelves={[]} onSave={onSave} />);
    expect(screen.getByText('Could not load collections.')).toBeTruthy();
    press('Try again');
    expect(onRetry).toHaveBeenCalledOnce();
    view.rerender(<CollectionEditor products={products} shelves={shelves} onSave={onSave} />);
    expect(order()).toEqual(['Green tea, 100 g', 'Stoneware cup', 'Mint from the garden, 50 g']);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('says what is missing when there is nothing', () => {
    const view = show({ shelves: [], products: [] });
    expect(screen.getByText('No shelves yet.')).toBeTruthy();
    view.rerender(<CollectionEditor products={[]} shelves={shelves} onSave={async () => {}} />);
    expect(screen.getByText('Add your first product.')).toBeTruthy();
  });

  it('keeps the members out of the search and tells both empty cases apart', () => {
    show();
    type('tea');
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Smoked black tea, 100 g']);
    type('green');
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    expect(screen.getByText('Already on this shelf.')).toBeTruthy();
    type('coffee');
    expect(screen.getByText('No products match.')).toBeTruthy();
  });

  it('adds with the keyboard and the button', () => {
    show();
    type('smoked');
    fireEvent.keyDown(combobox(), { key: 'ArrowDown' });
    fireEvent.keyDown(combobox(), { key: 'Enter' });
    expect(combobox().value).toBe('Smoked black tea, 100 g');
    press('Add');
    expect(order()).toHaveLength(4);
    expect(order()[3]).toBe('Smoked black tea, 100 g');
    expect(document.activeElement).toBe(combobox());
    expect(screen.getByText('Position 4 of 4')).toBeTruthy();
  });

  it('moves within the ends, follows with the focus and undoes', () => {
    show();
    expect(button('Move up Green tea, 100 g').disabled).toBe(true);
    expect(button('Move down Mint from the garden, 50 g').disabled).toBe(true);
    press('Move down Green tea, 100 g');
    expect(order()).toEqual(['Stoneware cup', 'Green tea, 100 g', 'Mint from the garden, 50 g']);
    expect(document.activeElement).toBe(button('Move down Green tea, 100 g'));
    expect(screen.getByText('Position 2 of 3')).toBeTruthy();
    press('Undo');
    expect(order()[0]).toBe('Green tea, 100 g');
    expect(document.activeElement).toBe(button('Move down Green tea, 100 g'));
    expect(button('Undo').disabled).toBe(true);
  });

  it('removes and brings the product back where it was', () => {
    show();
    press('Remove Stoneware cup');
    expect(order()).toEqual(['Green tea, 100 g', 'Mint from the garden, 50 g']);
    expect(document.activeElement).toBe(button('Remove Mint from the garden, 50 g'));
    press('Undo');
    expect(order()[1]).toBe('Stoneware cup');
    expect(document.activeElement).toBe(button('Remove Stoneware cup'));
  });

  it('keeps one draft for each shelf, chosen in the tree by Enter', () => {
    show();
    press('Move down Green tea, 100 g');
    fireEvent.keyDown(shelf('Morning'), { key: 'ArrowDown' });
    fireEvent.keyDown(shelf('Evening'), { key: 'Enter' });
    expect(order()).toEqual(['Mint from the garden, 50 g', 'Smoked black tea, 100 g']);
    expect(button('Save shelf').disabled).toBe(true);
    fireEvent.click(shelf('Morning'));
    expect(order()[0]).toBe('Stoneware cup');
  });

  it('shows the order that comes in after a save', async () => {
    const view = show();
    press('Move down Green tea, 100 g');
    await act(async () => press('Save shelf'));
    view.rerender(<CollectionEditor products={products} shelves={[{ id: 'morning', name: 'Morning', ids: ['p2'] }]} onSave={async () => {}} />);
    expect(order()).toEqual(['Smoked black tea, 100 g']);
  });

  it('drops the draft and the undo when other content comes in for the shelf', () => {
    const view = show();
    press('Move down Green tea, 100 g');
    const rest = { products, onSave: async () => {} };
    view.rerender(<CollectionEditor shelves={shelves.map((entry) => ({ ...entry, ids: [...entry.ids] }))} {...rest} />);
    expect(order()[0]).toBe('Stoneware cup');
    view.rerender(<CollectionEditor shelves={[{ id: 'morning', name: 'Morning', ids: ['p2', 'p4'] }]} {...rest} />);
    expect(order()).toEqual(['Smoked black tea, 100 g', 'Stoneware cup']);
    expect(button('Undo').disabled).toBe(true);
    expect(button('Save shelf').disabled).toBe(true);
  });

  it('keeps the undo when the saved order comes back, with the focus on it', async () => {
    const view = show();
    press('Move down Green tea, 100 g');
    button('Save shelf').focus();
    await act(async () => press('Save shelf'));
    expect(document.activeElement).toBe(button('Undo'));
    view.rerender(<CollectionEditor products={products} shelves={[{ id: 'morning', name: 'Morning', ids: ['p4', 'p1', 'p3'] }, shelves[1]!]} onSave={async () => {}} />);
    expect(screen.getByText('Shelf saved.')).toBeTruthy();
    expect(button('Undo').disabled).toBe(false);
  });

  it('keeps the draft after a refusal and saves the order on retry', async () => {
    let settle: (ok: boolean) => void = () => {};
    const onSave = vi.fn(() => new Promise<void>((resolve, reject) => (settle = (ok) => (ok ? resolve() : reject(new Error('no'))))));
    show({ onSave });
    press('Move up Stoneware cup');
    button('Save shelf').focus();
    press('Save shelf');
    expect(button('Remove Stoneware cup').disabled).toBe(true);
    press('Save shelf');
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith({ id: 'morning', ids: ['p4', 'p1', 'p3'] });
    await act(async () => settle(false));
    expect(screen.getByText('Shelf not saved. Try again.')).toBeTruthy();
    expect(order()[0]).toBe('Stoneware cup');
    expect(document.activeElement).toBe(button('Save shelf'));
    button('Try again').focus();
    press('Try again');
    await act(async () => settle(true));
    expect(document.activeElement).toBe(button('Undo'));
    expect(onSave).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Shelf saved.')).toBeTruthy();
    expect(order()[0]).toBe('Stoneware cup');
    expect(button('Save shelf').disabled).toBe(true);
  });

  it('does not bring a draft back after the shelf was gone or had other content', () => {
    const view = show();
    const rest = { products, onSave };
    for (const between of [[shelves[1]!], morning(['p2'])]) {
      press('Move down Green tea, 100 g');
      view.rerender(<CollectionEditor shelves={between} {...rest} />);
      view.rerender(<CollectionEditor shelves={shelves} {...rest} />);
      expect(order()).toEqual(firstOrder);
      expect(button('Undo').disabled).toBe(true);
    }
  });

  it('follows the data again once the saved order came in and then changed back', async () => {
    const view = show();
    press('Move down Green tea, 100 g');
    await act(async () => press('Save shelf'));
    view.rerender(<CollectionEditor products={products} shelves={morning(['p4', 'p1', 'p3'])} onSave={onSave} />);
    view.rerender(<CollectionEditor products={products} shelves={shelves} onSave={onSave} />);
    expect(order()).toEqual(firstOrder);
    expect(button('Undo').disabled).toBe(true);
  });

  it('keeps the outcome when the saved order comes in before the save is answered', async () => {
    const { save, answer } = held();
    const view = show({ onSave: save });
    press('Move down Green tea, 100 g');
    press('Save shelf');
    view.rerender(<CollectionEditor products={products} shelves={morning(['p4', 'p1', 'p3'])} onSave={save} />);
    await answer(true);
    expect(screen.getByText('Shelf saved.')).toBeTruthy();
    expect(button('Undo').disabled).toBe(false);
  });

  it('ignores the answer when the content went away and came back while saving', async () => {
    for (const ok of [true, false]) {
      const { save, answer } = held();
      const view = show({ onSave: save });
      press('Move down Green tea, 100 g');
      press('Save shelf');
      view.rerender(<CollectionEditor products={products} shelves={morning(['p2'])} onSave={save} />);
      view.rerender(<CollectionEditor products={products} shelves={shelves} onSave={save} />);
      await answer(ok);
      expect(order()).toEqual(firstOrder);
      expect(screen.queryByText('Shelf saved.')).toBeNull();
      expect(screen.queryByText('Shelf not saved. Try again.')).toBeNull();
      expect(button('Undo').disabled).toBe(true);
      expect(button('Save shelf').disabled).toBe(true);
      view.unmount();
    }
  });

  it('forgets the choice when the product or the content it was made for is gone', () => {
    const view = show();
    choose('smoked');
    view.rerender(<CollectionEditor products={products.filter((product) => product.id !== 'p2')} shelves={shelves} onSave={onSave} />);
    view.rerender(<CollectionEditor products={products} shelves={shelves} onSave={onSave} />);
    expect(combobox().value).toBe('');
    expect(button('Add').disabled).toBe(true);
    choose('smoked');
    view.rerender(<CollectionEditor products={products} shelves={morning(['p4'])} onSave={onSave} />);
    expect(combobox().value).toBe('');
    expect(button('Add').disabled).toBe(true);
  });

  it('keeps the choice when the same content comes in again or the saved order comes back', async () => {
    const view = show();
    press('Move down Green tea, 100 g');
    await act(async () => press('Save shelf'));
    choose('smoked');
    view.rerender(<CollectionEditor products={[...products]} shelves={morning(['p1', 'p4', 'p3'])} onSave={onSave} />);
    view.rerender(<CollectionEditor products={products} shelves={morning(['p4', 'p1', 'p3'])} onSave={onSave} />);
    expect(button('Add').disabled).toBe(false);
  });

  it('does not return to a chosen shelf that was gone', () => {
    const view = show();
    fireEvent.click(shelf('Evening'));
    view.rerender(<CollectionEditor products={products} shelves={[shelves[0]!]} onSave={onSave} />);
    view.rerender(<CollectionEditor products={products} shelves={shelves} onSave={onSave} />);
    expect(order()).toEqual(firstOrder);
  });

  it('takes a shelf whose id is an inherited object name', async () => {
    show({ shelves: [{ id: 'constructor', name: 'Morning', ids: ['p1', 'p4'] }] });
    press('Move down Green tea, 100 g');
    await act(async () => press('Save shelf'));
    expect(screen.getByText('Shelf saved.')).toBeTruthy();
  });

  it('drops the waiting save of the example when the page is left', () => {
    vi.useFakeTimers();
    const view = render(
      <ThemeProvider>
        <CollectionEditorDemo />
      </ThemeProvider>,
    );
    fireEvent.click(screen.getAllByRole('button', { name: /^Move down / })[0]!);
    const set = vi.spyOn(window, 'setTimeout');
    const clear = vi.spyOn(window, 'clearTimeout');
    press('Save shelf');
    const waiting = set.mock.results[set.mock.calls.findIndex((call) => call[1] === 600)]?.value;
    expect(waiting).toBeDefined();
    view.unmount();
    expect(clear).toHaveBeenCalledWith(waiting);
  });
});
