import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { plans, posts } from '../../demo/site';
import { BlogIndex } from '../../templates/Blog';
import { AnnouncementBar, CookieBar } from './Bars';
import { Newsletter } from './Closing';
import { bestSaving, PricingTable } from './Pricing';
import { SiteHeader } from './SiteHeader';

const LINKS = { home: '#h', pricing: '#p', blog: '#b', login: '#l', register: '#r', article: (slug: string) => `#${slug}` };

describe('PricingTable', () => {
  const table = () => render(<PricingTable plans={plans.map((plan) => ({ ...plan, action: (billing) => <a href="#x">{`${plan.name} ${billing}`}</a> }))} />);

  it('switches between the monthly and the yearly price, and tells the action which', () => {
    table();
    expect(screen.getByText('$4.80')).toBeTruthy();
    expect(screen.getByText('$57.60 paid once a year')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Team yearly' })).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Monthly' }));
    expect(screen.getByText('$6')).toBeTruthy();
    expect(screen.queryByText(/paid once a year/)).toBeNull();
    expect(screen.getByRole('link', { name: 'Team monthly' })).toBeTruthy();
  });

  it('marks one plan, and names the saving without rounding it up', () => {
    table();
    expect(screen.getAllByText('Most chosen')).toHaveLength(1);
    expect(screen.getByText('Yearly saves up to 20%')).toBeTruthy();
    expect(bestSaving([{ monthly: 0, yearly: 0 }])).toBe(0);
    expect(bestSaving([{ monthly: 1000, yearly: 834 }])).toBe(16);
  });
});

describe('Newsletter', () => {
  it('refuses a wrong address with a linked error, then thanks', async () => {
    const onSubmit = vi.fn();
    render(<Newsletter onSubmit={onSubmit} />);
    const field = screen.getByLabelText('Your email');
    fireEvent.change(field, { target: { value: 'maya@' } });
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe' }));
    const error = screen.getByText('This does not look like an email address.');
    expect(field.getAttribute('aria-describedby')?.split(' ').some((id) => document.getElementById(id)?.contains(error))).toBe(true);
    fireEvent.change(field, { target: { value: 'maya@example.com' } });
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Subscribe' })));
    expect(onSubmit).toHaveBeenCalledWith({ email: 'maya@example.com' });
    expect(screen.getByText('You are on the list')).toBeTruthy();
  });
});

describe('SiteHeader', () => {
  it('opens and closes its menu, also with Escape', () => {
    render(<SiteHeader brand="Acme" links={[{ label: 'Pricing', href: '#p' }]} />);
    const button = screen.getByRole('button', { name: 'Open the menu' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(document.getElementById(button.getAttribute('aria-controls') ?? '')).toBeTruthy();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(button);
  });
});

describe('bars', () => {
  it('CookieBar reports the answer and goes', () => {
    const onAccept = vi.fn();
    const onReject = vi.fn();
    const { unmount } = render(<CookieBar onAccept={onAccept} onReject={onReject} />);
    fireEvent.click(screen.getByRole('button', { name: 'Allow' }));
    expect(onAccept).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('region', { name: 'Cookies' })).toBeNull();
    unmount();
    render(<CookieBar onAccept={onAccept} onReject={onReject} />);
    fireEvent.click(screen.getByRole('button', { name: 'No, thanks' }));
    expect(onReject).toHaveBeenCalledTimes(1);
  });

  it('AnnouncementBar can be hidden only when somebody listens', () => {
    const { rerender } = render(<AnnouncementBar>News</AnnouncementBar>);
    expect(screen.queryByRole('button')).toBeNull();
    const onClose = vi.fn();
    rerender(<AnnouncementBar onClose={onClose}>News</AnnouncementBar>);
    fireEvent.click(screen.getByRole('button', { name: 'Hide the news' }));
    expect(onClose).toHaveBeenCalled();
    expect(screen.queryByText('News')).toBeNull();
  });
});

describe('BlogIndex', () => {
  it('shows the articles of one topic, newest first', () => {
    render(<BlogIndex posts={[...posts].reverse()} links={LINKS} onSubscribe={() => undefined} />);
    const titles = () => within(screen.getByRole('main')).getAllByRole('article').map((card) => within(card).getByRole('link').textContent);
    expect(titles()).toHaveLength(posts.length);
    expect(titles()[0]).toBe(posts[0]?.title);
    fireEvent.click(screen.getByRole('radio', { name: 'Product' }));
    expect(titles()).toEqual(posts.filter((post) => post.topic === 'Product').map((post) => post.title));
  });
});
