import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { toISODate } from '../lib/dates';
import { Calendar } from './Calendar';
import { DatePicker, DateRangePicker, RANGE_PRESETS, TimeInput } from './DatePicker';

const day = (year: number, month: number, date: number) => new Date(year, month - 1, date);
const focused = () => document.activeElement?.getAttribute('data-date');

describe('Calendar', () => {
  it('moves the focused day across a month boundary', () => {
    render(<Calendar defaultValue={day(2024, 2, 28)} today={day(2024, 2, 10)} />);
    const start = screen.getByRole('gridcell', { name: 'Wednesday, 28 February 2024' });
    start.focus();
    fireEvent.keyDown(start, { key: 'ArrowRight' });
    expect(focused()).toBe('2024-02-29');
    fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowRight' });
    expect(focused()).toBe('2024-03-01');
    expect(screen.getByText('March 2024')).toBeTruthy();
    fireEvent.keyDown(document.activeElement as Element, { key: 'PageUp', shiftKey: true });
    expect(focused()).toBe('2023-03-01');
  });

  it('goes to the ends of the week, starting on Monday', () => {
    render(<Calendar defaultValue={day(2024, 5, 15)} today={day(2024, 5, 1)} />);
    const start = screen.getByRole('gridcell', { name: 'Wednesday, 15 May 2024' });
    start.focus();
    fireEvent.keyDown(start, { key: 'Home' });
    expect(focused()).toBe('2024-05-13');
    fireEvent.keyDown(document.activeElement as Element, { key: 'End' });
    expect(focused()).toBe('2024-05-19');
  });

  it('moves between months with icon buttons', () => {
    render(<Calendar defaultMonth={day(2024, 5, 1)} today={day(2024, 5, 15)} />);
    const next = screen.getByRole('button', { name: 'Next month' });
    expect(next.classList.contains('ui-button')).toBe(true);
    fireEvent.click(next);
    expect(screen.getByText('June 2024')).toBeTruthy();
    const previous = screen.getByRole('button', { name: 'Previous month' });
    expect(previous.classList.contains('ui-button')).toBe(true);
    fireEvent.click(previous);
    expect(screen.getByText('May 2024')).toBeTruthy();
  });

  it('does not pick a day outside min and max or a disabled one', () => {
    const onChange = vi.fn();
    render(<Calendar defaultMonth={day(2024, 5, 1)} min={day(2024, 5, 10)} max={day(2024, 5, 20)} isDisabled={(date) => date.getDay() === 0} onChange={onChange} />);
    for (const name of ['Thursday, 9 May 2024', 'Tuesday, 21 May 2024', 'Sunday, 12 May 2024']) {
      const cell = screen.getByRole('gridcell', { name });
      expect(cell.getAttribute('aria-disabled')).toBe('true');
      fireEvent.click(cell);
    }
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('gridcell', { name: 'Friday, 10 May 2024' }));
    expect(toISODate(onChange.mock.calls[0]?.[0] as Date)).toBe('2024-05-10');
    expect((screen.getByRole('button', { name: 'Previous month' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('has days in every row it announces', () => {
    // February 2021 starts on a Monday and fills four rows of the six.
    render(<Calendar defaultMonth={day(2021, 2, 1)} today={day(2021, 2, 1)} />);
    const [names, ...weeks] = within(screen.getByRole('grid')).getAllByRole('row');
    expect(within(names as HTMLElement).getAllByRole('columnheader')).toHaveLength(7);
    expect(weeks.map((week) => within(week).queryAllByRole('gridcell').length)).toEqual([7, 7, 7, 7]);
  });

  it('stores a range picked backwards in order', () => {
    const onRangeChange = vi.fn();
    render(<Calendar mode="range" defaultMonth={day(2024, 5, 1)} onRangeChange={onRangeChange} />);
    fireEvent.click(screen.getByRole('gridcell', { name: 'Monday, 20 May 2024' }));
    fireEvent.click(screen.getByRole('gridcell', { name: 'Tuesday, 14 May 2024' }));
    const [first, last] = onRangeChange.mock.lastCall?.[0] as [Date, Date];
    expect([toISODate(first), toISODate(last)]).toEqual(['2024-05-14', '2024-05-20']);
  });
});

describe('DatePicker', () => {
  it('keeps Tab inside the calendar, whichever day has the focus', () => {
    render(<DatePicker aria-label="Due" defaultValue={day(2024, 5, 14)} today={day(2024, 5, 1)} />);
    fireEvent.click(screen.getByRole('button', { name: 'Choose date' }));
    expect(focused()).toBe('2024-05-14');
    fireEvent.keyDown(document.activeElement as Element, { key: 'Tab' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Previous month' }));
    fireEvent.keyDown(document.activeElement as Element, { key: 'Tab', shiftKey: true });
    expect(focused()).toBe('2024-05-14');
  });

  it('rejects a date that does not exist and keeps the last one', () => {
    const onChange = vi.fn();
    render(<DatePicker aria-label="Due" defaultValue={day(2024, 2, 1)} onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Due' }) as HTMLInputElement;
    fireEvent.change(input, { target: { value: '2024-02-30' } });
    fireEvent.blur(input);
    expect(onChange).not.toHaveBeenCalled();
    expect(input.value).toBe('2024-02-01');
    fireEvent.change(input, { target: { value: '2024-02-29' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input.value).toBe('2024-02-29');
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.blur(input);
    expect(onChange.mock.lastCall?.[0]).toBeNull();
  });

  it('marks its field as open while the calendar is', () => {
    render(<DatePicker aria-label="Due" defaultValue={day(2024, 2, 1)} />);
    const frame = screen.getByRole('textbox', { name: 'Due' }).closest('.ui-date');
    expect(frame?.hasAttribute('data-open')).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Choose date' }));
    expect(frame?.hasAttribute('data-open')).toBe(true);
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('gridcell', { name: 'Friday, 16 February 2024' }));
    expect(frame?.hasAttribute('data-open')).toBe(false);
  });

  it('picks from the calendar and closes it', () => {
    render(<DatePicker aria-label="Due" defaultValue={day(2024, 2, 1)} />);
    fireEvent.click(screen.getByRole('button', { name: 'Choose date' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('gridcell', { name: 'Friday, 16 February 2024' }));
    expect((screen.getByRole('textbox', { name: 'Due' }) as HTMLInputElement).value).toBe('2024-02-16');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('DateRangePicker', () => {
  it('reports only whole ranges, and takes a shortcut', () => {
    const onChange = vi.fn();
    render(<DateRangePicker aria-label="Period" today={day(2024, 5, 15)} presets={RANGE_PRESETS} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Period' }));
    fireEvent.click(screen.getByRole('gridcell', { name: 'Monday, 20 May 2024' }));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('gridcell', { name: 'Tuesday, 14 May 2024' }));
    expect((onChange.mock.lastCall?.[0] as Date[]).map(toISODate)).toEqual(['2024-05-14', '2024-05-20']);
    fireEvent.click(screen.getByRole('button', { name: 'Period' }));
    fireEvent.click(screen.getByRole('button', { name: 'Last 7 days' }));
    expect((onChange.mock.lastCall?.[0] as Date[]).map(toISODate)).toEqual(['2024-05-09', '2024-05-15']);
  });
});

describe('TimeInput', () => {
  it('is a time field', () => {
    render(<TimeInput aria-label="Starts" defaultValue="09:30" />);
    const input = screen.getByLabelText('Starts') as HTMLInputElement;
    expect([input.type, input.value]).toEqual(['time', '09:30']);
  });
});
