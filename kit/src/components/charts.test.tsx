import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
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

  it('gives the numbers as a table, and one at a time to the keyboard', () => {
    render(<LineChart label="Orders" categories={['Jan', 'Feb']} series={[{ label: 'New', values: [3, 4] }, { label: 'Lost', values: [1, null] }]} />);
    expect(screen.getByRole('table', { name: 'Orders' }).textContent).toContain('Feb4–');
    fireEvent.keyDown(screen.getByRole('img', { name: 'Orders' }), { key: 'End' });
    expect(screen.getByRole('status').textContent).toBe('FebNew4Lost–');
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
