import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { ShopHelp, type ShopHelpProps } from './ShopHelp';

const answers = [
  { id: 'ship', topic: 'Delivery', question: 'When is delivery free?', answer: 'From $50.00 in goods.' },
  { id: 'sealed', topic: 'Returns', question: 'Can I return a sealed pack?', answer: 'Yes. We check the seal.' },
  { id: 'green', topic: 'Tea', question: 'How long should green tea steep?', answer: 'Two minutes.' },
];

const show = (props: Partial<ShopHelpProps> = {}) => {
  const onOpen = vi.fn();
  const onRate = vi.fn();
  const all: ShopHelpProps = { answers, onOpen, onRate, ...props };
  const view = render(<ShopHelp {...all} />);
  return { onOpen, onRate, update: (next: Partial<ShopHelpProps>) => view.rerender(<ShopHelp {...all} {...next} />) };
};
const question = (name: string) => screen.getByRole('button', { name });
const search = () => screen.getByRole('searchbox', { name: 'Search help' }) as HTMLInputElement;
const type = (value: string) => fireEvent.change(search(), { target: { value } });
const topic = (name: string) => screen.getByRole('radio', { name }) as HTMLInputElement;
const panel = (name: string) => within(document.getElementById(question(name).getAttribute('aria-controls')!)!);
const stars = (name: string, count: number) => panel(name).getByRole('radio', { name: `${count} ${count === 1 ? 'star' : 'stars'}` });

describe('ShopHelp', () => {
  it('finds a word that only the answer has, whatever its case, and counts in words', () => {
    show();
    expect(screen.getByText('3 answers')).toBeTruthy();
    type('SEAL.');
    expect(question('Can I return a sealed pack?')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'When is delivery free?' })).toBeNull();
    expect(screen.getByText('1 answer')).toBeTruthy();
  });

  it('empties the search on Escape and clears both filters with the focus on the search', () => {
    show();
    type('nothing like this');
    expect(screen.getByText('No answers match.')).toBeTruthy();
    fireEvent.keyDown(search(), { key: 'Escape' });
    expect(search().value).toBe('');
    fireEvent.click(topic('Tea'));
    type('delivery');
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(topic('All topics').checked).toBe(true);
    expect(screen.getByText('3 answers')).toBeTruthy();
    expect(document.activeElement).toBe(search());
  });

  it('moves between topics with the arrows and falls back when the topic goes', () => {
    const { update } = show();
    topic('All topics').focus();
    fireEvent.keyDown(topic('All topics'), { key: 'ArrowDown' });
    expect(topic('Delivery').checked).toBe(true);
    expect(screen.getByText('1 answer')).toBeTruthy();
    update({ answers: answers.slice(1) });
    expect(topic('All topics').checked).toBe(true);
    update({ answers });
    expect(topic('All topics').checked).toBe(true);
  });

  it('discloses one answer at a time with a real button and reports it', () => {
    const { onOpen } = show();
    const first = question('When is delivery free?');
    first.focus();
    // jsdom does not turn keys into a click: a real button does, as long as nothing prevents the key.
    expect(first.tagName).toBe('BUTTON');
    expect(document.activeElement).toBe(first);
    for (const key of ['Enter', ' ']) expect(fireEvent.keyDown(first, { key })).toBe(true);
    fireEvent.click(first);
    expect(first.getAttribute('aria-expanded')).toBe('true');
    expect(onOpen).toHaveBeenLastCalledWith('ship');
    fireEvent.click(question('Can I return a sealed pack?'));
    expect(first.getAttribute('aria-expanded')).toBe('false');
    expect(onOpen).toHaveBeenLastCalledWith('sealed');
    fireEvent.click(question('Can I return a sealed pack?'));
    expect(onOpen).toHaveBeenLastCalledWith(null);
  });

  it('reports null once when the open answer is filtered out, and keeps it shut after', () => {
    const { onOpen } = show();
    fireEvent.click(question('When is delivery free?'));
    fireEvent.click(topic('Tea'));
    expect(onOpen.mock.calls).toEqual([['ship'], [null]]);
    fireEvent.click(topic('All topics'));
    expect(question('When is delivery free?').getAttribute('aria-expanded')).toBe('false');
  });

  it('keeps ratings apart, by the arrows too, and drops those of changed words for good', () => {
    const { onRate, update } = show();
    fireEvent.click(question('When is delivery free?'));
    fireEvent.click(stars('When is delivery free?', 4));
    expect(onRate).toHaveBeenLastCalledWith('ship', 4);
    fireEvent.click(question('Can I return a sealed pack?'));
    expect(stars('Can I return a sealed pack?', 4).getAttribute('aria-checked')).toBe('false');
    stars('Can I return a sealed pack?', 1).focus();
    fireEvent.keyDown(stars('Can I return a sealed pack?', 1), { key: 'ArrowRight' });
    expect(onRate).toHaveBeenLastCalledWith('sealed', 1);
    expect(screen.getAllByText('Thanks for rating.')).toHaveLength(2);
    update({ answers: [{ ...answers[0]!, answer: 'New words.' }, ...answers.slice(1)] });
    update({ answers });
    expect(stars('When is delivery free?', 4).getAttribute('aria-checked')).toBe('false');
    expect(screen.getAllByText('Thanks for rating.')).toHaveLength(1);
  });

  it('keeps ratings through a reload of the same answers', () => {
    const { update } = show();
    fireEvent.click(question('When is delivery free?'));
    fireEvent.click(stars('When is delivery free?', 5));
    update({ answers: [], loading: true });
    update({});
    expect(stars('When is delivery free?', 5).getAttribute('aria-checked')).toBe('true');
  });

  it('shows loading, a failed load with retry, late data and no answers', () => {
    const onRetry = vi.fn();
    const { update } = show({ answers: [], loading: true });
    expect(screen.getByRole('status').textContent).toBe('Loading');
    update({ loading: false, error: 'Could not load answers.', onRetry });
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
    update({ loading: false });
    expect(screen.getByText('No answers published.')).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    update({ answers, loading: false });
    expect(screen.getByText('3 answers')).toBeTruthy();
  });
});
