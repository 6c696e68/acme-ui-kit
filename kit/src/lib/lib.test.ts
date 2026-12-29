import { act, render, waitFor } from '@testing-library/react';
import { createElement, useRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { cx } from './cx';
import { addMonths, clampDate, day, isSameDay, monthGrid, orderRange, parseISODate, toISODate, weekdayNames } from './dates';
import { foldText, formatBytes, formatCompact, formatCurrency, formatDate, formatNumber, formatRelative, hashIndex, initials } from './format';
import { edgeIndex, moveIndex, rovingKey } from './roving';
import { computePosition } from './usePosition';
import { usePill } from './usePill';

describe('cx', () => {
  it('joins the names that are set', () => {
    expect(cx('a', false, 'b', null, undefined, '')).toBe('a b');
    expect(cx()).toBe('');
  });
});

describe('dates', () => {
  it('builds six weeks of seven days that hold the whole month', () => {
    const grid = monthGrid(2024, 1, 1);
    expect(grid).toHaveLength(6);
    expect(grid.every((week) => week.length === 7)).toBe(true);
    expect(grid.flat().some((d) => isSameDay(d, day(2024, 1, 29)))).toBe(true);
    expect(grid[0]?.[0]?.getDay()).toBe(1);
    expect(monthGrid(2024, 1, 0)[0]?.[0]?.getDay()).toBe(0);
  });

  it('keeps the last day when the next month is shorter', () => {
    expect(toISODate(addMonths(day(2024, 0, 31), 1))).toBe('2024-02-29');
    expect(toISODate(addMonths(day(2023, 0, 31), 1))).toBe('2023-02-28');
    expect(toISODate(addMonths(day(2024, 0, 15), -1))).toBe('2023-12-15');
  });

  it('clamps to the bounds', () => {
    const min = day(2024, 4, 10);
    const max = day(2024, 4, 20);
    expect(toISODate(clampDate(day(2024, 4, 1), min, max))).toBe('2024-05-10');
    expect(toISODate(clampDate(day(2024, 4, 30), min, max))).toBe('2024-05-20');
    expect(toISODate(clampDate(day(2024, 4, 15), min, max))).toBe('2024-05-15');
    expect(toISODate(clampDate(day(2024, 4, 15)))).toBe('2024-05-15');
  });

  it('reads real ISO days only', () => {
    expect(toISODate(parseISODate('2024-02-29') as Date)).toBe('2024-02-29');
    expect(parseISODate('2024-02-30')).toBeNull();
    expect(parseISODate('2023-02-29')).toBeNull();
    expect(parseISODate('24-2-3')).toBeNull();
    expect(parseISODate('')).toBeNull();
  });

  it('orders a range picked backwards', () => {
    const [from, to] = orderRange(day(2024, 5, 20), day(2024, 5, 3));
    expect([toISODate(from), toISODate(to)]).toEqual(['2024-06-03', '2024-06-20']);
  });

  it('names weekdays from the first day of the week', () => {
    expect(weekdayNames(1)[0]).toBe('Mon');
    expect(weekdayNames(0)[0]).toBe('Sun');
    expect(weekdayNames(1)[6]).toBe('Sun');
  });
});

describe('format', () => {
  it('formats numbers and money from minor units', () => {
    expect(formatNumber(1284500)).toBe('1,284,500');
    expect(formatCurrency(1284500000, 'USD')).toBe('$12,845,000.00');
    expect(formatCurrency(0)).toBe('$0.00');
    expect(formatCompact(0)).toBe('0');
    expect(formatCompact(1284500)).toBe('1.3M');
  });

  it('formats dates and distances in time', () => {
    const now = new Date(2026, 2, 10, 12, 0, 0);
    expect(formatDate(day(2026, 2, 4))).toBe('Mar 4, 2026');
    expect(formatDate(day(2026, 2, 4), true)).toBe('March 4, 2026');
    expect(formatRelative(new Date(2026, 2, 10, 11, 59, 40), now)).toBe('just now');
    expect(formatRelative(new Date(2026, 2, 10, 11, 55, 0), now)).toBe('5 min ago');
    expect(formatRelative(new Date(2026, 2, 10, 9, 0, 0), now)).toBe('3 h ago');
    expect(formatRelative(new Date(2026, 2, 9, 9, 0, 0), now)).toBe('yesterday');
    expect(formatRelative(new Date(2026, 2, 7, 9, 0, 0), now)).toBe('3 d ago');
    expect(formatRelative(new Date(2026, 1, 1, 9, 0, 0), now)).toBe('Feb 1, 2026');
  });

  it('formats file sizes', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(48 * 1024 * 1024)).toBe('48 MB');
  });

  it('makes initials, also from an empty or accented name', () => {
    expect(initials('')).toBe('?');
    expect(initials('   ')).toBe('?');
    expect(initials('mira')).toBe('M');
    expect(initials('Nguyễn Thị Phương Thảo')).toBe('NT');
    expect(initials('Đặng Văn')).toBe('ĐV');
  });

  it('folds accents for matching', () => {
    expect(foldText('Nguyễn Thị Phương Thảo')).toBe('nguyen thi phuong thao');
    expect(foldText('Đặng')).toBe('dang');
    expect(foldText('Zoë')).toBe('zoe');
  });

  it('hashes a name to a stable palette index', () => {
    expect(hashIndex('Mira', 7)).toBe(hashIndex('Mira', 7));
    expect(hashIndex('Mira', 7)).toBeLessThan(7);
    expect(hashIndex('', 7)).toBe(0);
    expect(hashIndex('Mira', 0)).toBe(0);
  });
});

describe('roving', () => {
  it('moves, wraps and skips disabled items', () => {
    const isDisabled = (i: number) => i === 1;
    expect(moveIndex(0, 1, { count: 3, isDisabled })).toBe(2);
    expect(moveIndex(2, 1, { count: 3, isDisabled })).toBe(0);
    expect(moveIndex(2, 1, { count: 3, isDisabled, loop: false })).toBe(2);
    expect(moveIndex(0, -1, { count: 3 })).toBe(2);
    expect(moveIndex(0, 1, { count: 0 })).toBe(-1);
    expect(moveIndex(0, 1, { count: 2, isDisabled: () => true })).toBe(0);
  });

  it('finds the edges', () => {
    expect(edgeIndex('first', { count: 3, isDisabled: (i) => i === 0 })).toBe(1);
    expect(edgeIndex('last', { count: 3, isDisabled: (i) => i === 2 })).toBe(1);
    expect(edgeIndex('first', { count: 0 })).toBe(-1);
  });

  it('maps keys by orientation', () => {
    expect(rovingKey('ArrowRight', { count: 3, index: 0 })).toBe(1);
    expect(rovingKey('ArrowDown', { count: 3, index: 0 })).toBeNull();
    expect(rovingKey('ArrowDown', { count: 3, index: 0, orientation: 'vertical' })).toBe(1);
    expect(rovingKey('ArrowUp', { count: 3, index: 0, orientation: 'both' })).toBe(2);
    expect(rovingKey('Home', { count: 3, index: 2 })).toBe(0);
    expect(rovingKey('End', { count: 3, index: 0 })).toBe(2);
    expect(rovingKey('a', { count: 3, index: 0 })).toBeNull();
  });
});

describe('computePosition', () => {
  const viewport = { width: 1000, height: 800 };
  const panel = { width: 200, height: 100 };

  it('places the panel under the anchor, aligned to its start', () => {
    const at = computePosition({ left: 100, top: 100, width: 80, height: 30 }, panel, viewport, 'bottom-start', 6);
    expect(at).toEqual({ left: 100, top: 136, placement: 'bottom-start' });
  });

  it('flips up when there is no room below', () => {
    const at = computePosition({ left: 100, top: 740, width: 80, height: 30 }, panel, viewport, 'bottom-start', 6);
    expect(at.placement).toBe('top-start');
    expect(at.top).toBe(740 - 100 - 6);
  });

  it('stays inside the viewport margin', () => {
    const at = computePosition({ left: 950, top: 100, width: 40, height: 30 }, panel, viewport, 'bottom-start', 6, 8);
    expect(at.left).toBe(1000 - 200 - 8);
    const centred = computePosition({ left: 0, top: 100, width: 20, height: 30 }, panel, viewport, 'top', 6, 8);
    expect(centred.left).toBe(8);
  });

  it('keeps the wanted side when neither side fits but it has more room', () => {
    const at = computePosition({ left: 100, top: 60, width: 80, height: 30 }, { width: 200, height: 760 }, viewport, 'bottom', 6);
    expect(at.placement).toBe('bottom');
  });

  it('keeps the safe area free where the panel fits inside it', () => {
    const safe = { inline: 50, block: 40 };
    const at = computePosition({ left: 0, top: 0, width: 20, height: 20 }, panel, viewport, 'bottom-start', 6, 8, undefined, safe);
    expect(at).toMatchObject({ left: 50, top: 40 });
    // Too wide and too tall to stay clear of it: the plain margin is all that is left.
    const large = computePosition({ left: 0, top: 0, width: 20, height: 20 }, { width: viewport.width - 60, height: viewport.height - 50 }, viewport, 'bottom-start', 6, 8, undefined, safe);
    expect(large).toMatchObject({ left: 8, top: 26 });
  });

  it('gives up the safe area of an axis rather than cover the anchor', () => {
    const anchor = { left: 100, top: viewport.height - panel.height - 6 - 30, width: 80, height: 20 };
    const above = { ...anchor, top: 20 };
    const safe = { inline: 0, block: 40 };
    expect(computePosition(anchor, panel, viewport, 'bottom-start', 6, 8, undefined, safe).placement).toBe('top-start');
    expect(computePosition(above, { ...panel, height: viewport.height - 100 }, viewport, 'bottom-start', 6, 8, undefined, safe).top).toBe(46);
  });

  // A TV at 1920 x 1080: 54px of safe area above and below, so 456px fit below the anchor, 494px at the margin.
  const tv = (height: number, kept: 'top' | 'bottom') =>
    computePosition({ left: 200, top: 530, width: 100, height: 40 }, { width: 300, height }, { width: 1920, height: 1080 }, 'bottom-start', 12, 16, kept, { inline: 96, block: 54 });

  it('keeps the side it is on while the panel fits there inside the safe area', () => {
    expect(tv(300, 'top')).toMatchObject({ placement: 'top-start', top: 218 });
    expect(tv(300, 'bottom')).toMatchObject({ placement: 'bottom-start', top: 582 });
  });

  it('keeps the side it is on at the plain margin rather than flip for the safe area', () => {
    // The other side would hold both of these inside the safe area.
    expect(tv(458, 'bottom')).toMatchObject({ placement: 'bottom-start', top: 582 });
    expect(tv(448, 'bottom')).toMatchObject({ placement: 'bottom-start', top: 582 });
  });
});


describe('usePill', () => {
  const sizes = (element: Element, values: Record<string, unknown>) => {
    for (const [name, value] of Object.entries(values)) Object.defineProperty(element, name, { value, configurable: true, writable: true });
  };

  function Host() {
    const host = useRef<HTMLDivElement>(null);
    usePill(host, '[aria-checked="true"]');
    return createElement(
      'div',
      { ref: host },
      createElement('button', { role: 'radio', 'aria-checked': 'true' }),
      createElement('button', { role: 'radio', 'aria-checked': 'false' }),
    );
  }

  const choose = (host: HTMLElement, index: number) =>
    act(() => {
      host.querySelectorAll<HTMLElement>('[role=radio]').forEach((button, at) => button.setAttribute('aria-checked', String(at === index)));
    });

  it('scrolls only its host sideways when the chosen item is outside', async () => {
    const { container } = render(createElement(Host));
    const host = container.firstElementChild as HTMLElement;
    const scrollTo = vi.fn();
    sizes(host, { clientWidth: 120, scrollWidth: 400, scrollLeft: 0, scrollTo });
    sizes(host.querySelectorAll('[role=radio]')[1] as HTMLElement, { offsetLeft: 200, offsetWidth: 50 });
    await choose(host, 1);
    await waitFor(() => expect(scrollTo).toHaveBeenCalledWith({ left: 154, behavior: 'smooth' }));
  });

  it('does not scroll when everything fits', async () => {
    const { container } = render(createElement(Host));
    const host = container.firstElementChild as HTMLElement;
    const scrollTo = vi.fn();
    sizes(host, { clientWidth: 200, scrollWidth: 200, scrollLeft: 0, scrollTo });
    sizes(host.querySelectorAll('[role=radio]')[1] as HTMLElement, { offsetLeft: 10, offsetWidth: 50 });
    await choose(host, 1);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('clamps the scroll to the negative range in right-to-left', async () => {
    const { container } = render(createElement(Host));
    const host = container.firstElementChild as HTMLElement;
    host.style.direction = 'rtl';
    const scrollTo = vi.fn();
    sizes(host, { clientWidth: 120, scrollWidth: 400, scrollLeft: 0, scrollTo });
    const buttons = host.querySelectorAll<HTMLElement>('[role=radio]');
    sizes(buttons[1] as HTMLElement, { offsetLeft: -200, offsetWidth: 50 });
    await choose(host, 1);
    await waitFor(() => expect(scrollTo).toHaveBeenCalledWith({ left: -224, behavior: 'smooth' }));
    scrollTo.mockClear();
    host.scrollLeft = -280;
    sizes(buttons[0] as HTMLElement, { offsetLeft: 100, offsetWidth: 50 });
    await choose(host, 0);
    await waitFor(() => expect(scrollTo).toHaveBeenCalledWith({ left: 0, behavior: 'smooth' }));
  });

  it('scrolls at once on the first measure', () => {
    const scrollTo = vi.fn();
    function FirstHost() {
      const host = useRef<HTMLDivElement>(null);
      usePill(host, '[aria-checked="true"]');
      return createElement('div', {
        ref: (node: HTMLDivElement | null) => {
          host.current = node;
          if (!node) return;
          sizes(node, { clientWidth: 120, scrollWidth: 400, scrollLeft: 0, scrollTo });
          sizes(node.querySelector('[aria-checked="true"]') as HTMLElement, { offsetLeft: 200, offsetWidth: 50 });
        },
      }, createElement('button', { role: 'radio', 'aria-checked': 'true' }));
    }
    render(createElement(FirstHost));
    expect(scrollTo).toHaveBeenCalledWith({ left: 154, behavior: 'auto' });
  });

  it('brings the chosen item back when the host width changes, and leaves a scroll by hand alone', async () => {
    const { container } = render(createElement(Host));
    const host = container.firstElementChild as HTMLElement;
    const scrollTo = vi.fn();
    const second = host.querySelectorAll<HTMLElement>('[role=radio]')[1] as HTMLElement;
    sizes(host, { clientWidth: 400, scrollWidth: 400, scrollLeft: 0, scrollTo });
    sizes(second, { offsetLeft: 200, offsetWidth: 50 });
    await choose(host, 1);
    expect(scrollTo).not.toHaveBeenCalled();
    // Any mutation the hook watches measures again; here it stands in for the ResizeObserver.
    const remeasure = () => act(() => second.setAttribute('data-state', String(Math.random())));
    sizes(host, { clientWidth: 120 });
    await remeasure();
    expect(scrollTo).toHaveBeenCalledWith({ left: 154, behavior: 'auto' });
    scrollTo.mockClear();
    host.scrollLeft = 40;
    await remeasure();
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
