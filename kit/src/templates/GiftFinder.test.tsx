import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { products } from '../demo/data';
import { GiftFinder, type GiftFinderProps } from './GiftFinder';

const choices = products.map((product) => ({ product, kind: product.category }));
const kinds: GiftFinderProps['kinds'] = [
  { value: 'Tea', label: 'Tea', icon: 'cup' },
  { value: 'Tableware', label: 'Tableware', icon: 'box' },
  { value: 'Tools', label: 'Tools', icon: 'wand' },
  { value: 'Gifts', label: 'Gifts', icon: 'heart' },
];
const itemHref = (id: string) => `#/templates/item?id=${id}`;
const view = (props: Partial<GiftFinderProps> = {}) => <GiftFinder choices={choices} kinds={kinds} limits={[1300, 2500, 4000]} itemHref={itemHref} onMatch={() => {}} {...props} />;

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const radio = (name: string) => screen.getByRole('radio', { name });
const search = (kind: string, limit: string) => {
  fireEvent.click(radio(kind));
  click('Next');
  fireEvent.click(radio(`Up to ${limit}`));
  click('Find gift');
};

describe('GiftFinder', () => {
  it('asks for an option before it goes on, and infers none', () => {
    render(view());
    expect(screen.getByRole('heading', { level: 1, name: 'Find a gift' })).toBeTruthy();
    expect(screen.getByText('Step 1 of 2')).toBeTruthy();
    expect(screen.queryAllByRole('radio', { checked: true })).toHaveLength(0);
    click('Next');
    expect(screen.getByText('Choose an option.')).toBeTruthy();
    expect(document.activeElement).toBe(radio('Tea'));
    fireEvent.click(radio('Tea'));
    expect(screen.queryByText('Choose an option.')).toBeNull();
    click('Next');
    click('Find gift');
    expect(screen.getByText('Choose an option.')).toBeTruthy();
  });

  it('moves the focus to each new question and keeps the choices on the way back', () => {
    render(view());
    fireEvent.click(radio('Tools'));
    click('Next');
    expect(screen.getByText('Step 2 of 2')).toBeTruthy();
    expect(document.activeElement).toBe(radio('Up to $13.00'));
    fireEvent.click(radio('Up to $25.00'));
    click('Back');
    expect(document.activeElement).toBe(radio('Tools'));
    click('Next');
    expect(document.activeElement).toBe(radio('Up to $25.00'));
  });

  it('matches at the cap, links to the product and reports once', () => {
    const onMatch = vi.fn();
    const { rerender } = render(view({ limits: [1250], onMatch }));
    search('Tea', '$12.50');
    expect(screen.getByRole('heading', { name: 'Your match' })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('Green tea, 100 g is the closest Tea within $12.50.');
    expect(screen.getByRole('link', { name: 'View product' }).getAttribute('href')).toBe('#/templates/item?id=p1');
    expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Your match' }));
    rerender(view({ limits: [1250], onMatch }));
    expect(onMatch.mock.calls).toEqual([['p1']]);
  });

  it('takes the lowest id among equal prices, whatever the order', () => {
    const onMatch = vi.fn();
    const tie = ['p10', 'p9'].map((id) => ({ kind: 'Tea', product: { ...products[0]!, id } }));
    render(view({ choices: tie, onMatch }));
    search('Tea', '$13.00');
    expect(onMatch).toHaveBeenCalledWith('p9');
  });

  it('says when nothing fits and goes back to the budget', () => {
    const onMatch = vi.fn();
    render(view({ onMatch }));
    search('Gifts', '$13.00');
    expect(screen.getByRole('heading', { name: 'Nothing fits this budget.' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'View product' })).toBeNull();
    click('Change budget');
    expect(screen.getByText('Step 2 of 2')).toBeTruthy();
    expect(document.activeElement).toBe(radio('Up to $13.00'));
    fireEvent.click(radio('Up to $40.00'));
    click('Find gift');
    expect(onMatch.mock.calls).toEqual([[null], ['p8']]);
  });

  it('starts over with nothing chosen', () => {
    render(view());
    search('Tea', '$13.00');
    click('Start over');
    expect(screen.getByText('Step 1 of 2')).toBeTruthy();
    expect(screen.queryAllByRole('radio', { checked: true })).toHaveLength(0);
    expect(document.activeElement).toBe(radio('Tea'));
  });

  it('starts afresh when the goods change', () => {
    const { rerender } = render(view());
    search('Tea', '$13.00');
    rerender(view({ choices: choices.slice(1) }));
    expect(screen.getByText('Step 1 of 2')).toBeTruthy();
    // The product that left comes back without the old search.
    rerender(view());
    expect(screen.queryAllByRole('radio', { checked: true })).toHaveLength(0);
  });

  it.each([{ choices: [] }, { kinds: [] }, { limits: [] }])('says when input is missing: %o', (props) => {
    render(view(props));
    expect(screen.getByText('No gifts available.')).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
  });

  it('loads, fails with a retry, and then shows late data', () => {
    const onRetry = vi.fn();
    const { rerender } = render(view({ loading: true, choices: [] }));
    expect(screen.getByRole('status').textContent).toBe('Loading');
    expect(screen.queryByText('No gifts available.')).toBeNull();
    rerender(view({ error: 'Could not load gifts.', onRetry, choices: [] }));
    click('Try again');
    expect(onRetry).toHaveBeenCalledOnce();
    rerender(view());
    expect(radio('Tea')).toBeTruthy();
  });
});
