import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ChangeHistoryDemo } from '../docs/pages/ChangeHistoryDemo';
import { exampleShop } from '../demo/exampleShop';
import { formatCurrency, formatDate } from '../lib/format';
import { ChangeHistory, type ChangeHistoryProps } from './ChangeHistory';

const events = exampleShop.A9.events;
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const inspects = () => screen.queryAllByRole('button', { name: /^Inspect e/, hidden: true }).map((node) => node.textContent);
const days = () => screen.queryAllByRole('heading', { level: 2 }).filter((node) => /change/.test(node.textContent ?? '') && node.querySelector('button'));
const search = () => screen.getByRole('searchbox', { name: 'Search changes' });
const find = (value: string) => fireEvent.change(search(), { target: { value } });

const page = (props: Partial<ChangeHistoryProps> = {}) => {
  const onInspect = vi.fn();
  return { onInspect, ...render(<ChangeHistory events={events} onInspect={onInspect} {...props} />) };
};

describe('ChangeHistory', () => {
  afterEach(() => {
    window.location.hash = '';
  });

  it('waits, retries, takes data that comes late, and says when there is none', () => {
    const onRetry = vi.fn();
    const view = page({ loading: true, events: [] });
    expect(screen.getByText('Loading')).toBeTruthy();
    view.rerender(<ChangeHistory error="Could not load changes." onRetry={onRetry} events={[]} onInspect={view.onInspect} />);
    fireEvent.click(button('Try again'));
    expect(onRetry).toHaveBeenCalledOnce();
    view.rerender(<ChangeHistory events={[]} onInspect={view.onInspect} />);
    expect(screen.getByText('No changes recorded.')).toBeTruthy();
    view.rerender(<ChangeHistory events={events} onInspect={view.onInspect} />);
    expect(button(new RegExp(formatDate(events[0]!.at))).getAttribute('aria-expanded')).toBe('true');
  });

  it('groups six days with the newest one open', () => {
    page();
    expect(days()).toHaveLength(6);
    expect(days().map((node) => node.querySelector('button')!.getAttribute('aria-expanded'))).toEqual(['true', 'false', 'false', 'false', 'false', 'false']);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('filters by product, by field and by member, and clears the filters', () => {
    page();
    fireEvent.change(screen.getByRole('combobox', { name: 'Product' }), { target: { value: 'p8' } });
    expect(inspects()).toEqual(['Inspect e5', 'Inspect e10']);
    fireEvent.change(screen.getByRole('combobox', { name: 'Product' }), { target: { value: '' } });
    for (const [field, ids] of [
      ['Stock', ['e1', 'e3', 'e5', 'e7', 'e9']],
      ['Price', ['e2', 'e4', 'e6', 'e8', 'e10']],
      ['Name', ['e11', 'e12']],
    ] as const) {
      find(field);
      expect(inspects()).toEqual(ids.map((id) => `Inspect ${id}`));
    }
    const actor = events[1]!.actor;
    find(actor);
    expect(inspects()).toEqual(['e2', 'e5', 'e8', 'e11'].map((id) => `Inspect ${id}`));
    expect(days()[0]!.querySelector('button')!.getAttribute('aria-expanded')).toBe('true');
    find('nothing at all');
    expect(screen.getByText('No changes match.')).toBeTruthy();
    fireEvent.click(button('Clear filters'));
    expect(days()).toHaveLength(6);
    expect(document.activeElement).toBe(search());
    find('Name');
    fireEvent.keyDown(search(), { key: 'Escape' });
    expect((search() as HTMLInputElement).value).toBe('');
  });

  it('inspects once, compares in three ways and returns the focus', () => {
    const { onInspect } = page();
    expect(screen.getByText('Select a change.')).toBeTruthy();
    fireEvent.click(button('Inspect e2'));
    expect(onInspect).toHaveBeenCalledExactlyOnceWith('e2');
    expect(screen.getByText('Viewing e2.')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Field change' }));
    const before = () => screen.queryByText(formatCurrency(1390));
    const after = () => screen.queryByText(formatCurrency(1490));
    expect(before() && after()).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Before' }));
    expect([before() !== null, after() !== null]).toEqual([true, false]);
    fireEvent.click(screen.getByRole('radio', { name: 'After' }));
    expect([before() !== null, after() !== null]).toEqual([false, true]);
    fireEvent.click(screen.getByRole('radio', { name: 'Both' }));
    expect([before() !== null, after() !== null]).toEqual([true, true]);
    fireEvent.click(button('Back'));
    expect(document.activeElement).toBe(button('Inspect e2'));
    expect(screen.getByText('Select a change.')).toBeTruthy();
  });

  it('drops a selection the filters hide, for good', () => {
    page();
    fireEvent.click(button('Inspect e1'));
    find('Price');
    expect(screen.getByText('Select a change.')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Field change' })).toBeNull();
    find('');
    expect(screen.getByText('Select a change.')).toBeTruthy();
  });

  it('lets go of a pick and a product that newer records no longer hold', () => {
    const view = page();
    const again = (next: typeof events) => view.rerender(<ChangeHistory events={next} onInspect={view.onInspect} />);
    fireEvent.click(button('Inspect e1'));
    again([...events]);
    expect(screen.getByText('Viewing e1.')).toBeTruthy();
    again(events.map((event) => ({ ...event, after: `${event.after}!` })));
    expect(screen.getByText('Select a change.')).toBeTruthy();
    fireEvent.change(screen.getByRole('combobox', { name: 'Product' }), { target: { value: 'p8' } });
    again(events.filter((event) => event.product.id !== 'p8'));
    expect((screen.getByRole('combobox', { name: 'Product' }) as HTMLSelectElement).value).toBe('');
    expect(days().length).toBeGreaterThan(0);
  });

  it('does not filter by a product again when its records return', () => {
    const view = page();
    const again = (next: typeof events) => view.rerender(<ChangeHistory events={next} onInspect={view.onInspect} />);
    const product = () => screen.getByRole('combobox', { name: 'Product' }) as HTMLSelectElement;
    fireEvent.change(product(), { target: { value: 'p8' } });
    again(events.filter((event) => event.product.id !== 'p8'));
    again(events);
    expect(product().value).toBe('');
    expect(inspects()).toHaveLength(events.length);
  });

  it('does not show a change again without Inspect when its record returns', () => {
    const view = page();
    const again = (next: typeof events) => view.rerender(<ChangeHistory events={next} onInspect={view.onInspect} />);
    fireEvent.click(button('Inspect e1'));
    again(events.filter((event) => event.id !== 'e1'));
    again(events);
    expect(screen.getByText('Select a change.')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Field change' })).toBeNull();
  });

  it('opens the newest day when newer records hold none of the opened ones', () => {
    const view = page();
    fireEvent.click(button(new RegExp(formatDate(events[2]!.at))));
    const older = events.map((event) => ({ ...event, at: new Date(event.at.getTime() - 30 * 86_400_000) }));
    view.rerender(<ChangeHistory events={older} onInspect={view.onInspect} />);
    expect(days().map((node) => node.querySelector('button')!.getAttribute('aria-expanded'))).toEqual(['true', 'false', 'false', 'false', 'false', 'false']);
  });

  it('labels its filters and prompts for a change without calling the history empty', () => {
    page();
    expect(screen.getByText('Product', { selector: 'label' })).toBeTruthy();
    expect(screen.getByText('Search changes', { selector: 'label' })).toBeTruthy();
    expect(screen.getByText('The old and the new value show here.')).toBeTruthy();
    expect(screen.queryByText('Nothing inspected')).toBeNull();
  });

  it('draws the edit icon for a field whose name every object has', () => {
    const icons = (field: string) => {
      const view = page({ events: [{ ...events[0]!, field }] });
      fireEvent.click(button('Inspect e1'));
      const drawn = [...view.container.querySelectorAll('.ui-history svg')].map((svg) => svg.innerHTML);
      view.unmount();
      return drawn;
    };
    expect(icons('constructor')).toEqual(icons('Other'));
  });

  it('shows no actors to someone who is denied', () => {
    window.location.hash = '#/templates/audit?state=denied';
    render(<ChangeHistoryDemo />);
    for (const { actor } of events) expect(screen.queryByText(new RegExp(actor))).toBeNull();
    expect(screen.queryByRole('button', { name: /^Inspect/ })).toBeNull();
  });
});
