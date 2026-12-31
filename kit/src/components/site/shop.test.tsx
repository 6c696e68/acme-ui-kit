import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import { Button } from '../Button';
import { Countdown, type CountdownUnit } from './Countdown';
import { Price } from './Price';
import { ProductCard } from './ProductCard';

describe('Price', () => {
  it('writes integer minor units with formatCurrency, the unit and the From mark', () => {
    render(<Price amount={2400} was={3000} per="per month" from currency="EUR" size="lg" />);
    const price = screen.getByText('€24.00').closest('.ui-price') as HTMLElement;
    expect(price.getAttribute('data-size')).toBe('lg');
    expect(price.textContent).toContain('From');
    expect(price.textContent).toContain('per month');
    const was = screen.getByText('€30.00');
    expect(was.tagName).toBe('S');
    expect(was.textContent).toBe('Was €30.00');
    expect(price.textContent).not.toMatch(/%/);
  });

  it('shows the old price only when it is higher than the amount', () => {
    const { rerender } = render(<Price amount={1200} was={1500} />);
    expect(screen.getByText('$15.00').textContent).toBe('Was $15.00');
    rerender(<Price amount={1200} was={1200} />);
    expect(screen.queryByText(/Was/)).toBeNull();
    rerender(<Price amount={1200} was={900} />);
    expect(screen.queryByText(/Was/)).toBeNull();
    rerender(<Price amount={1200} was={Number.NaN} />);
    expect(screen.queryByText(/Was/)).toBeNull();
  });

  it.each([Number.NaN, Infinity, -1, 1.5, Number.MAX_SAFE_INTEGER + 1])('shows the unknown text for %s', (amount) => {
    const { rerender } = render(<Price amount={amount} />);
    expect(screen.getByText('Price on request')).toBeTruthy();
    rerender(<Price amount={amount} unknown="Ask us" />);
    expect(screen.getByText('Ask us')).toBeTruthy();
  });

  it('shows Free for zero only when freeLabel is given', () => {
    const { rerender } = render(<Price amount={0} />);
    expect(screen.getByText('$0.00')).toBeTruthy();
    expect(screen.queryByText('Free')).toBeNull();
    rerender(<Price amount={0} freeLabel="Free" />);
    expect(screen.getByText('Free')).toBeTruthy();
    rerender(<Price amount={1200} freeLabel="Free" />);
    expect(screen.getByText('$12.00')).toBeTruthy();
    expect(screen.queryByText('Free')).toBeNull();
    rerender(<Price amount={0} freeLabel={false} />);
    expect(screen.getByText('$0.00')).toBeTruthy();
    rerender(<Price amount={0} freeLabel={null} />);
    expect(screen.getByText('$0.00')).toBeTruthy();
  });

  it('writes negative zero as zero', () => {
    render(<Price amount={-0} />);
    expect(screen.getByText('$0.00')).toBeTruthy();
  });
});

describe('ProductCard', () => {
  const longName = 'First flush Darjeeling, signed by the grower and packed the same week it is picked';
  const card = (props: Partial<Parameters<typeof ProductCard>[0]> = {}) =>
    render(
      <ProductCard
        name={longName}
        href="#tea"
        art={<span data-art="" />}
        badge="Tea"
        rating={{ value: 4.8, count: 128 }}
        note="Light and floral."
        price={<Price amount={2400} />}
        action={<Button>Add to basket</Button>}
        {...props}
      />,
    );

  it('is an article with one covering name link and its action as a separate control', () => {
    card();
    const article = screen.getByRole('article');
    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(1);
    const link = screen.getByRole('link', { name: longName });
    expect(link.getAttribute('href')).toBe('#tea');
    expect(link.closest('.ui-product-name')?.className).toContain('ui-product-name');
    const action = screen.getByRole('button', { name: 'Add to basket' });
    expect(action.closest('.ui-product-action')).toBeTruthy();
    expect(article.contains(action)).toBe(true);
  });

  it('keeps the full long name in the document and honours the heading level', () => {
    card({ level: 2 });
    const heading = screen.getByRole('heading', { level: 2, name: longName });
    expect(heading.textContent).toBe(longName);
    expect(heading.className).toContain('ui-product-name');
  });

  it('writes Sold out and marks the art as muted', () => {
    card({ soldOut: true });
    const article = screen.getByRole('article');
    expect(article.hasAttribute('data-sold-out')).toBe(true);
    expect(within(article).getByText('Sold out')).toBeTruthy();
    expect(screen.getByRole('img', { name: '4.8 out of 5 stars' })).toBeTruthy();
    expect(screen.getByText('128 reviews')).toBeTruthy();
  });

  it('draws no badge for a false or null badge', () => {
    const { unmount } = card({ badge: false });
    expect(document.querySelector('.ui-badge')).toBeNull();
    unmount();
    card({ badge: null });
    expect(document.querySelector('.ui-badge')).toBeNull();
  });

  it('writes the review count through formatNumber', () => {
    card({ rating: { value: 4.5, count: 1234 } });
    expect(screen.getByText('1,234 reviews')).toBeTruthy();
  });
});

describe('Countdown', () => {
  const START = new Date('2027-01-01T12:00:00Z').getTime();

  afterEach(() => {
    vi.useRealTimers();
  });

  const useClock = (at = START) => {
    vi.useFakeTimers();
    vi.setSystemTime(at);
  };

  it('shows days, hours, minutes and seconds in a labelled timer with live updates off', () => {
    useClock();
    const target = START + ((2 * 24 + 3) * 3600 + 4 * 60 + 7) * 1000;
    render(<Countdown until={target} label="Offer ends in" />);
    const timer = screen.getByRole('timer', { name: 'Offer ends in' });
    expect(timer.getAttribute('aria-live')).toBe('off');
    expect(within(timer).getByText('02')).toBeTruthy();
    expect(within(timer).getByText('03')).toBeTruthy();
    expect(within(timer).getByText('04')).toBeTruthy();
    expect(within(timer).getByText('07')).toBeTruthy();
    for (const label of ['Days', 'Hours', 'Minutes', 'Seconds']) expect(within(timer).getByText(label)).toBeTruthy();
    expect(timer.querySelectorAll('.ui-countdown-value')).toHaveLength(4);

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(within(timer).getByText('06')).toBeTruthy();
  });

  it('shows only the chosen units', () => {
    useClock();
    const units: CountdownUnit[] = ['hours', 'minutes'];
    render(<Countdown until={START + (3600 + 2 * 60) * 1000} label="Closing in" units={units} />);
    const timer = screen.getByRole('timer', { name: 'Closing in' });
    expect(within(timer).getByText('Hours')).toBeTruthy();
    expect(within(timer).getByText('Minutes')).toBeTruthy();
    expect(within(timer).queryByText('Days')).toBeNull();
    expect(within(timer).queryByText('Seconds')).toBeNull();
  });

  it('carries left-out larger units into the largest shown unit', () => {
    useClock();
    const { unmount } = render(<Countdown until={START + (50 * 3600 + 30 * 60) * 1000} label="Closing in" units={['hours', 'minutes']} />);
    const timer = screen.getByRole('timer', { name: 'Closing in' });
    expect(within(timer).getByText('50')).toBeTruthy();
    expect(within(timer).getByText('30')).toBeTruthy();
    expect(within(timer).queryByText('Days')).toBeNull();
    unmount();
    render(<Countdown until={START + (2 * 3600 + 15 * 60) * 1000} label="Closing in" units={['minutes']} />);
    const minutesOnly = screen.getByRole('timer', { name: 'Closing in' });
    expect(within(minutesOnly).getByText('135')).toBeTruthy();
    render(<Countdown until={START + (2 * 86400 + 3 * 3600 + 4 * 60) * 1000} label="Closing in" units={['days', 'minutes']} />);
    const gap = screen.getAllByRole('timer', { name: 'Closing in' })[1] as HTMLElement;
    expect(within(gap).getByText('02')).toBeTruthy();
    expect(within(gap).getByText('184')).toBeTruthy();
  });

  it('shows doneText at zero and calls onDone once', () => {
    useClock();
    const onDone = vi.fn();
    render(<Countdown until={START + 3000} label="Offer ends in" doneText="The offer has ended." onDone={onDone} />);
    expect(onDone).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByText('The offer has ended.')).toBeTruthy();
    expect(onDone).toHaveBeenCalledTimes(1);
    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('shows no negative figures when it reaches or passes zero', () => {
    useClock();
    const onDone = vi.fn();
    render(<Countdown until={START + 1000} label="Offer ends in" doneText="Ended" onDone={onDone} />);
    const timer = screen.getByRole('timer', { name: 'Offer ends in' });
    expect(within(timer).getByText('01')).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(screen.getByText('Ended')).toBeTruthy();
    expect(timer.textContent).not.toContain('-');
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('shows doneText without calling onDone for an invalid date', () => {
    useClock();
    const onDone = vi.fn();
    render(<Countdown until="not-a-date" label="Offer ends in" doneText="No date" onDone={onDone} />);
    expect(screen.getByText('No date')).toBeTruthy();
    expect(onDone).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('ends the timer on unmount', () => {
    useClock();
    const onDone = vi.fn();
    const { unmount } = render(<Countdown until={START + 10000} label="Offer ends in" doneText="Ended" onDone={onDone} />);
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    act(() => {
      vi.advanceTimersByTime(20000);
    });
    expect(onDone).not.toHaveBeenCalled();
  });

  it('corrects itself after a sleeping tab', () => {
    useClock();
    const onDone = vi.fn();
    render(<Countdown until={START + 10000} label="Offer ends in" doneText="Ended" onDone={onDone} />);
    vi.setSystemTime(START + 10000);
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(screen.getByText('Ended')).toBeTruthy();
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('removes the visibility listener on unmount', () => {
    useClock();
    const removeSpy = vi.spyOn(document, 'removeEventListener');
    const onDone = vi.fn();
    const { unmount } = render(<Countdown until={START + 10000} label="Offer ends in" doneText="Ended" onDone={onDone} />);
    unmount();
    expect(removeSpy).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    vi.setSystemTime(START + 20000);
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(onDone).not.toHaveBeenCalled();
    removeSpy.mockRestore();
  });
});
