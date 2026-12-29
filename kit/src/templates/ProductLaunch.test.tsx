import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { ProductLaunch, type ProductLaunchProps } from './ProductLaunch';
import type { SiteLinks } from './SiteFrame';

const links: SiteLinks = { home: '#/home', pricing: '#/pricing', blog: '#/blog', login: '#/login', register: '#/register', article: (slug) => `#/a/${slug}` };
const props: ProductLaunchProps = {
  plans: [{ name: 'Free', monthly: 0 }, { name: 'Team', monthly: 600 }],
  features: [
    { icon: 'users', title: 'Rooms', text: 'Organize a room.' },
    { icon: 'search', title: 'Search', text: 'Find a message.' },
    { icon: 'plug', title: 'Tools', text: 'Read updates in chat.' },
  ],
  people: ['Maya', 'Jonas', 'Priya', 'Sofia'],
  links,
  onConsent: () => {},
};
const show = (more: Partial<ProductLaunchProps> = {}) => {
  const onConsent = vi.fn();
  return { onConsent, ...render(<ProductLaunch {...props} onConsent={onConsent} {...more} />) };
};
const slider = () => screen.getByRole('slider', { name: 'Team size' });
const titles = () => within(screen.getByRole('tabpanel')).getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);

describe('ProductLaunch', () => {
  it('shows one h1 and the links to register and prices', () => {
    show();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Start free' }).getAttribute('href')).toBe('#/register');
    expect(screen.getByRole('link', { name: 'Start free' }).getAttribute('data-size')).toBe('md');
    expect(screen.getByRole('link', { name: 'Compare plans' }).getAttribute('href')).toBe('#/pricing');
    expect(screen.getByRole('link', { name: 'See plans' }).getAttribute('href')).toBe('#/pricing');
    expect(screen.getByRole('link', { name: 'See plans' }).getAttribute('data-size')).toBe('md');
    expect(screen.getByRole('group', { name: 'Example team' })).toBeTruthy();
  });

  it('puts each tab first in the preview, by press and by arrows', () => {
    show();
    expect(titles()).toEqual(['Rooms', 'Search', 'Tools']);
    fireEvent.click(screen.getByRole('tab', { name: 'Tools' }));
    expect(titles()).toEqual(['Tools', 'Rooms', 'Search']);
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Tools' }), { key: 'ArrowRight' });
    expect(titles()).toEqual(['Rooms', 'Search', 'Tools']);
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Rooms' }), { key: 'ArrowRight' });
    expect(titles()).toEqual(['Search', 'Rooms', 'Tools']);
  });

  it('prices 1, 4 and 50 seats and announces a change', () => {
    show();
    expect(screen.getByText('$24.00')).toBeTruthy();
    fireEvent.keyDown(slider(), { key: 'Home' });
    expect(screen.getByText('$6.00')).toBeTruthy();
    expect(screen.getByText('1 person')).toBeTruthy();
    expect(screen.getByText('$6.00 per month')).toBeTruthy();
    fireEvent.keyDown(slider(), { key: 'End' });
    expect(screen.getByText('$300.00')).toBeTruthy();
    expect(screen.getByText('$300.00 per month')).toBeTruthy();
  });

  it.each([[[]], [[{ name: 'Team', monthly: 1.5 }]], [[{ name: 'Team', monthly: -1 }]]])('gives no estimate without a whole Team rate: %j', (plans) => {
    show({ plans });
    expect(screen.getByText('Team price unavailable.')).toBeTruthy();
    fireEvent.keyDown(slider(), { key: 'End' });
    expect(screen.queryByText(/per month/)).toBeNull();
  });

  it.each([['Allow', true], ['No, thanks', false]])('reports "%s" once, closes and keeps the focus', (name, accepted) => {
    const { onConsent } = show();
    fireEvent.click(screen.getByRole('button', { name }));
    expect(onConsent.mock.calls).toEqual([[accepted]]);
    expect(screen.queryByRole('button', { name })).toBeNull();
    expect(screen.getByText('Preference noted.')).toBe(document.activeElement);
  });

  it('covers load, error with retry, late data and empty', () => {
    const onRetry = vi.fn();
    const { rerender } = show({ loading: true });
    expect(screen.queryByRole('slider')).toBeNull();
    rerender(<ProductLaunch {...props} error="Could not load the tour." onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    rerender(<ProductLaunch {...props} />);
    expect(screen.getByText('$24.00')).toBeTruthy();
    rerender(<ProductLaunch {...props} features={[]} />);
    expect(screen.getByText('Tour unavailable.')).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('starts again with new people', () => {
    const { rerender } = show();
    fireEvent.keyDown(slider(), { key: 'End' });
    rerender(<ProductLaunch {...props} people={['Maya', 'Jonas']} />);
    expect(slider().getAttribute('aria-valuenow')).toBe('2');
    expect(screen.getByText('$12.00')).toBeTruthy();
  });
});
