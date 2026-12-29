import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { niceTicks } from '../lib/scale';
import { BarChart, DonutChart, LineChart, Sparkline, foldParts } from './Charts';

describe('niceTicks', () => {
  it('takes round steps that cover the values', () => {
    expect(niceTicks(0, 87, 4)).toEqual([0, 25, 50, 75, 100]);
    expect(niceTicks(0, 0, 4)).toEqual([0, 1]);
    expect(niceTicks(0, 0.3, 3)).toEqual([0, 0.1, 0.2, 0.3]);
    expect(niceTicks(-30, 60, 4)).toEqual([-50, -25, 0, 25, 50, 75]);
    expect(niceTicks(Number.NaN, 5)).toEqual([0, 1]);
  });
});

const paths = (root: HTMLElement) => [...root.querySelectorAll('path')].map((node) => node.getAttribute('d') ?? '').join(' ');

describe('LineChart', () => {
  it('says that it has no data', () => {
    render(<LineChart label="Orders" categories={[]} series={[{ label: 'Orders', values: [] }]} />);
    expect(screen.getByText('No data for Orders')).toBeTruthy();
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('draws a single point as a dot, and all zeros as a flat line', () => {
    const one = render(<LineChart label="One" categories={['Jan']} series={[{ label: 'A', values: [5] }]} />);
    expect(one.container.querySelectorAll('.ui-chart-dot')).toHaveLength(1);
    const flat = render(<LineChart label="Flat" categories={['Jan', 'Feb', 'Mar']} series={[{ label: 'A', values: [0, 0, 0] }]} />);
    const levels = new Set([...paths(flat.container).matchAll(/ ([\d.]+)(?=L|$)/g)].map((match) => match[1]));
    expect(levels.size).toBe(1);
    expect(one.container.innerHTML + flat.container.innerHTML).not.toMatch(/NaN|Infinity/);
  });

  it('leaves a gap for a missing value', () => {
    const { container } = render(<LineChart label="Gap" categories={['a', 'b', 'c', 'd', 'e']} series={[{ label: 'A', values: [1, 2, null, 3, 4] }]} />);
    expect(container.querySelectorAll('.ui-chart-line')).toHaveLength(2);
  });

  it('makes room for its labels again when the root size changes at the same width', async () => {
    const { container } = render(<LineChart label="Sized" categories={['Jan', 'Feb']} series={[{ label: 'A', values: [1000, 2000] }]} />);
    const plotFrom = () => Number(container.querySelector('.ui-chart-grid')?.getAttribute('x1'));
    const before = plotFrom();
    await act(async () => {
      document.documentElement.style.fontSize = '24px';
    });
    expect(plotFrom()).toBeCloseTo(before * 1.5);
  });

  it('marks a dashed series on its line and legend marker, and a solid series on neither', () => {
    const { container } = render(
      <LineChart
        label="Orders"
        categories={['Jan', 'Feb']}
        series={[
          { label: 'This period', values: [3, 4] },
          { label: 'The one before', values: [1, 2], dashed: true },
        ]}
      />,
    );
    const lines = [...container.querySelectorAll('.ui-chart-line')];
    expect(lines).toHaveLength(2);
    expect(lines[0]?.hasAttribute('data-dashed')).toBe(false);
    expect(lines[1]?.hasAttribute('data-dashed')).toBe(true);
    const markers = [...container.querySelectorAll('.ui-chart-legend i')];
    expect(markers).toHaveLength(2);
    expect(markers[0]?.hasAttribute('data-dashed')).toBe(false);
    expect(markers[1]?.hasAttribute('data-dashed')).toBe(true);
  });

  it('gives the numbers as a table, and one at a time to the keyboard', () => {
    render(<LineChart label="Orders" categories={['Jan', 'Feb']} series={[{ label: 'New', values: [3, 4] }, { label: 'Lost', values: [1, null] }]} />);
    expect(screen.getByRole('table', { name: 'Orders' }).textContent).toContain('Feb4–');
    fireEvent.keyDown(screen.getByRole('img', { name: 'Orders' }), { key: 'End' });
    expect(screen.getByRole('status').textContent).toBe('FebNew4Lost–');
  });
});

describe('the value axis', () => {
  const axis = (root: HTMLElement) => [...root.querySelectorAll('text.ui-chart-axis[text-anchor="end"]')].map((node) => node.textContent);

  it('gives every tick one number of decimals', () => {
    const small = render(<LineChart label="Small" categories={['a', 'b']} series={[{ label: 'A', values: [0, 0.3] }]} />);
    expect(axis(small.container)).toEqual(['0.0', '0.1', '0.2', '0.3']);
    const whole = render(<BarChart label="Whole" categories={['a']} series={[{ label: 'A', values: [1000] }]} />);
    expect(axis(whole.container)).toEqual(['0', '250', '500', '750', '1,000']);
  });

  it('writes a value in the tip and the table no coarser than the axis', () => {
    render(<LineChart label="Rate" categories={['a', 'b', 'c']} series={[{ label: 'A', values: [0, 0.25, 0.3] }]} />);
    expect(screen.getByRole('table', { name: 'Rate' }).textContent).toContain('a0.0b0.25c0.3');
    fireEvent.keyDown(screen.getByRole('img', { name: 'Rate' }), { key: 'End' });
    expect(screen.getByRole('status').textContent).toBe('cA0.3');
  });

  it('writes no more than two decimals beyond those of the axis', () => {
    render(<BarChart label="Share" categories={['a', 'b']} series={[{ label: 'A', values: [100 / 3, 0.1 + 0.2] }]} />);
    const cells = [...screen.getByRole('table', { name: 'Share' }).querySelectorAll('td')].map((cell) => cell.textContent);
    expect(cells).toEqual(['33.33', '0.3']);
  });

  it('keeps every digit of a large number', () => {
    render(<BarChart label="Stars" categories={['a']} series={[{ label: 'A', values: [1234567890123] }]} />);
    expect(screen.getByRole('table', { name: 'Stars' }).querySelector('td')?.textContent).toBe('1,234,567,890,123');
  });

  it('never writes a zero with a minus', () => {
    render(<BarChart label="Drift" categories={['a', 'b']} series={[{ label: 'A', values: [100, -0.004] }]} />);
    expect(screen.getByRole('table', { name: 'Drift' }).textContent).not.toContain('-0.00');
  });

  it('passes a formatter of your own the value and nothing else', () => {
    const format = vi.fn((value: number) => `${value} kg`);
    render(<LineChart label="Weight" categories={['a']} series={[{ label: 'A', values: [100] }]} format={format} />);
    expect(format.mock.calls.every((call) => call.length === 1)).toBe(true);
  });
});

describe('BarChart', () => {
  it('draws values below zero and leaves out empty bars', () => {
    const { container } = render(<BarChart label="Net" categories={['a', 'b', 'c']} series={[{ label: 'A', values: [4, -3, 0] }]} />);
    expect(container.querySelectorAll('.ui-chart-bar')).toHaveLength(2);
    expect(paths(container)).not.toMatch(/NaN/);
  });

  it('stacks up to the sum', () => {
    render(<BarChart stacked label="Sum" categories={['a']} series={[{ label: 'A', values: [60] }, { label: 'B', values: [60] }]} />);
    expect(screen.getByRole('img', { name: 'Sum' }).textContent).toMatch(/1[25]0/);
  });
});

describe('parts and trends', () => {
  it('adds up the parts that have no colour left', () => {
    const items = Array.from({ length: 9 }, (_, index) => ({ label: `P${index}`, value: 10 }));
    const folded = foldParts(items);
    expect(folded).toHaveLength(6);
    expect(folded[5]).toMatchObject({ label: 'Other', value: 40 });
  });

  it('names every part with its share, and copes with nothing', () => {
    render(<DonutChart label="Channels" items={[{ label: 'Web', value: 75 }, { label: 'Shop', value: 25 }]} />);
    expect(screen.getByRole('img', { name: 'Channels: Web 75%, Shop 25%' })).toBeTruthy();
    render(<DonutChart label="Nothing" items={[{ label: 'Web', value: 0 }]} />);
    expect(screen.getByText('No data for Nothing')).toBeTruthy();
    const { container } = render(<Sparkline label="Flat" values={[3, 3, 3]} />);
    expect(container.innerHTML).not.toMatch(/NaN/);
  });
});

describe('large text in a narrow chart', () => {
  it('gives the value names up to half the width, shrinks them to fit and keeps the last label inside', () => {
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(200);
    document.documentElement.style.fontSize = '32px';
    try {
      const { container } = render(<LineChart label="Stars" categories={['September']} series={[{ label: 'A', values: [1000000] }]} />);
      const value = container.querySelector<SVGTextElement>('text.ui-chart-axis[text-anchor="end"]');
      expect(Number(value?.getAttribute('x'))).toBe(92);
      expect(value?.style.fontSize).toMatch(/^calc\(var\(--font-size-12\) \* 0\.\d+\)$/);
      const last = [...container.querySelectorAll('text.ui-chart-axis')].at(-1);
      expect([last?.textContent, last?.getAttribute('x'), last?.getAttribute('text-anchor')]).toEqual(['September', '200', 'end']);
    } finally {
      width.mockRestore();
      document.documentElement.style.fontSize = '';
    }
  });

  it('measures the names again when the hidden copy reaches its new size', () => {
    const proto = SVGElement.prototype as unknown as { getComputedTextLength?: () => number };
    let measured = 40;
    proto.getComputedTextLength = () => measured;
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(120);
    try {
      const { container } = render(<LineChart label="Stars" categories={['Jan']} series={[{ label: 'A', values: [1000000] }]} />);
      const size = () => container.querySelector<SVGTextElement>('text.ui-chart-axis[text-anchor="end"]')?.style.fontSize;
      const before = size();
      measured = 80;
      const copy = container.querySelector('.ui-chart-sizer text') as Element;
      fireEvent.transitionEnd(copy, { propertyName: 'fill' });
      expect(size()).toBe(before);
      fireEvent.transitionEnd(copy, { propertyName: 'font-size' });
      expect(size()).not.toBe(before);
    } finally {
      width.mockRestore();
      delete proto.getComputedTextLength;
    }
  });

  it('ends a long last category at the edge of the chart', () => {
    const { container } = render(<LineChart label="Orders" categories={['Jan', 'The whole of September']} series={[{ label: 'A', values: [1, 2] }]} />);
    const last = [...container.querySelectorAll('text.ui-chart-axis')].at(-1);
    expect([last?.getAttribute('x'), last?.getAttribute('text-anchor')]).toEqual(['600', 'end']);
  });

  it('settles in a chart with no room for names, with the text measured as it is drawn', () => {
    const proto = SVGElement.prototype as unknown as { getComputedTextLength?: () => number };
    // As a browser does, the length follows the size the text is set in.
    proto.getComputedTextLength = function (this: SVGElement) {
      return 40 * Number(/\* ([\d.]+)\)/.exec(this.style.fontSize)?.[1] ?? 1);
    };
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get');
    try {
      for (const px of [0, 2, 8, 17, 30, 60]) {
        width.mockReturnValue(px);
        const { container, unmount } = render(<BarChart label="Tiny" categories={['Jan', 'Feb']} series={[{ label: 'A', values: [1, 1000000] }]} />);
        const size = container.querySelector<SVGTextElement>('text.ui-chart-axis[text-anchor="end"]')?.style.fontSize ?? '';
        expect(size).not.toMatch(/NaN|\* 0\)/);
        unmount();
      }
    } finally {
      width.mockRestore();
      delete proto.getComputedTextLength;
    }
  });
});

describe('a unit other than 1', () => {
  it('draws the chart and the sparkline that much larger', () => {
    document.documentElement.style.setProperty('--ui-unit', '1.5px');
    try {
      const { container } = render(<BarChart label="Big" categories={['a']} series={[{ label: 'A', values: [100] }]} height={200} />);
      const svg = container.querySelector('.ui-chart-svg');
      expect(svg?.getAttribute('height')).toBe('300');
      expect(svg?.getAttribute('viewBox')).toBe('0 0 600 300');
      // The bar is 24 units thick and its far end round by 4 of them, from 10 units below the top.
      expect(container.querySelector('.ui-chart-bar')?.getAttribute('d')).toMatch(/V21Q[\d.]+ 15 [\d.]+ 15H/);
      const spark = render(<Sparkline label="Trend" values={[1, 2]} />).container.querySelector('.ui-spark');
      expect([spark?.getAttribute('width'), spark?.getAttribute('height')]).toEqual(['180', '48']);
    } finally {
      document.documentElement.style.removeProperty('--ui-unit');
    }
  });
});
