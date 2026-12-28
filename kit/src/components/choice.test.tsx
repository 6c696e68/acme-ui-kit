import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Checkbox, CheckboxGroup, ChoiceCard, Radio, RadioGroup, Switch } from './Choice';
import { Field } from './Field';
import { Segmented } from './Segmented';

describe('Checkbox', () => {
  it('reports ticks and keeps its own state', () => {
    const onChange = vi.fn();
    render(<Checkbox label="Send me updates" onChange={onChange} />);
    const box = screen.getByRole('checkbox', { name: 'Send me updates' }) as HTMLInputElement;
    fireEvent.click(box);
    expect(box.checked).toBe(true);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('shows "some of them" as mixed', () => {
    render(<Checkbox label="All orders" indeterminate />);
    const box = screen.getByRole('checkbox', { name: 'All orders' }) as HTMLInputElement;
    expect(box.indeterminate).toBe(true);
    expect(box.getAttribute('aria-checked')).toBe('mixed');
  });

  it('shares a list of values in a group', () => {
    const onChange = vi.fn();
    render(
      <CheckboxGroup defaultValue={['email']} onChange={onChange}>
        <Checkbox value="email" label="Email" />
        <Checkbox value="push" label="Push" />
      </CheckboxGroup>,
    );
    fireEvent.click(screen.getByRole('checkbox', { name: 'Push' }));
    expect(onChange).toHaveBeenLastCalledWith(['email', 'push']);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Email' }));
    expect(onChange).toHaveBeenLastCalledWith(['push']);
  });
});

describe('RadioGroup', () => {
  const group = (onChange = vi.fn()) =>
    render(
      <Field label="Plan" group>
        <RadioGroup defaultValue="free" onChange={onChange}>
          <Radio value="free" label="Free" />
          <Radio value="team" label="Team" disabled />
          <Radio value="business" label="Business" />
        </RadioGroup>
      </Field>,
    );

  it('takes its name from the field', () => {
    group();
    expect(screen.getByRole('radiogroup', { name: 'Plan' })).toBeTruthy();
  });

  it('moves and chooses with the arrow keys, skipping a disabled option and wrapping', () => {
    const onChange = vi.fn();
    group(onChange);
    const free = screen.getByRole('radio', { name: 'Free' }) as HTMLInputElement;
    const business = screen.getByRole('radio', { name: 'Business' }) as HTMLInputElement;
    free.focus();
    fireEvent.keyDown(free, { key: 'ArrowDown' });
    expect(onChange).toHaveBeenLastCalledWith('business');
    expect(business.checked).toBe(true);
    expect(document.activeElement).toBe(business);
    fireEvent.keyDown(business, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('free');
    fireEvent.keyDown(free, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith('business');
  });

  it('chooses on click', () => {
    const onChange = vi.fn();
    group(onChange);
    fireEvent.click(screen.getByRole('radio', { name: 'Business' }));
    expect(onChange).toHaveBeenCalledWith('business');
    expect((screen.getByRole('radio', { name: 'Free' }) as HTMLInputElement).checked).toBe(false);
  });
});

describe('Switch', () => {
  it('toggles on click and says its state', () => {
    const onChange = vi.fn();
    render(<Switch label="Dark mode" onChange={onChange} />);
    const control = screen.getByRole('switch', { name: 'Dark mode' });
    expect(control.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(control);
    expect(control.getAttribute('aria-checked')).toBe('true');
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('is a button, so Space and Enter press it', () => {
    render(<Switch aria-label="Sync" />);
    const control = screen.getByRole('switch', { name: 'Sync' });
    expect(control.tagName).toBe('BUTTON');
    expect(control.getAttribute('type')).toBe('button');
  });

  it('does nothing while disabled', () => {
    const onChange = vi.fn();
    render(<Switch label="Sync" disabled onChange={onChange} />);
    fireEvent.click(screen.getByRole('switch', { name: 'Sync' }));
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('ChoiceCard', () => {
  it('is a radio in a radio group', () => {
    const onChange = vi.fn();
    render(
      <RadioGroup aria-label="Shipping" defaultValue="standard" onChange={onChange}>
        <ChoiceCard value="standard" title="Standard" description="3 to 5 days" end="Free" />
        <ChoiceCard value="express" title="Express" description="Next day" end="$12" />
      </RadioGroup>,
    );
    const express = screen.getByRole('radio', { name: /Express/ }) as HTMLInputElement;
    fireEvent.click(express);
    expect(onChange).toHaveBeenCalledWith('express');
    expect(express.closest('.ui-choice-card')?.hasAttribute('data-checked')).toBe(true);
    expect(screen.getByRole('radio', { name: /Standard/ }).closest('.ui-choice-card')?.hasAttribute('data-checked')).toBe(false);
  });

  it('is a checkbox on its own', () => {
    const onChange = vi.fn();
    render(<ChoiceCard type="checkbox" value="backup" title="Daily backup" onChange={onChange} />);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Daily backup' }));
    expect(onChange).toHaveBeenCalledWith(true);
  });
});

describe('Segmented', () => {
  const options = [
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'Week', disabled: true },
    { value: 'month', label: 'Month' },
  ];

  it('chooses the first enabled option by default and has one tab stop', () => {
    render(<Segmented aria-label="Range" options={options} />);
    const radios = screen.getAllByRole('radio');
    expect(radios.map((radio) => radio.getAttribute('aria-checked'))).toEqual(['true', 'false', 'false']);
    expect(radios.map((radio) => radio.tabIndex)).toEqual([0, -1, -1]);
  });

  it('moves with the arrow keys, skipping the disabled option and wrapping', () => {
    const onChange = vi.fn();
    render(<Segmented aria-label="Range" options={options} onChange={onChange} />);
    const day = screen.getByRole('radio', { name: 'Day' });
    day.focus();
    fireEvent.keyDown(day, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('month');
    const month = screen.getByRole('radio', { name: 'Month' });
    expect(document.activeElement).toBe(month);
    fireEvent.keyDown(month, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('day');
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Day' }), { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith('month');
  });

  it('keeps the chosen option in view when the bar does not fit', () => {
    // A bar 100px wide with options of 80px each.
    const edges = (left: number, width: number) => ({ left, right: left + width, width, top: 0, bottom: 36, height: 36, x: left, y: 0, toJSON: () => '' });
    const box = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const bar = this.closest<HTMLElement>('[role="radiogroup"]');
      if (!bar || this === bar) return edges(0, 100);
      return edges(Array.from(bar.querySelectorAll('[role="radio"]')).indexOf(this) * 80 - bar.scrollLeft, 80);
    });
    const full = vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(options.length * 80);
    const seen = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(100);
    try {
      render(<Segmented aria-label="Range" options={options} defaultValue="month" />);
      const bar = screen.getByRole('radiogroup');
      expect(bar.scrollLeft).toBe(options.length * 80 - 100);
      expect(bar.hasAttribute('data-fits')).toBe(false);
      const month = screen.getByRole('radio', { name: 'Month' });
      month.focus();
      fireEvent.keyDown(month, { key: 'ArrowRight' });
      expect(bar.scrollLeft).toBe(0);
    } finally {
      box.mockRestore();
      full.mockRestore();
      seen.mockRestore();
    }
  });

  it('does not clip a bar that fits', () => {
    render(<Segmented aria-label="Range" options={options} />);
    expect(screen.getByRole('radiogroup').hasAttribute('data-fits')).toBe(true);
  });

  it('names an option that is only an icon', () => {
    render(<Segmented aria-label="View" options={[{ value: 'list', icon: 'list', title: 'List' }, { value: 'grid', icon: 'grid', title: 'Grid' }]} />);
    expect(screen.getByRole('radio', { name: 'Grid' })).toBeTruthy();
  });

  it('renders nothing chosen for an empty list without throwing', () => {
    render(<Segmented aria-label="Empty" options={[]} />);
    expect(screen.getByRole('radiogroup', { name: 'Empty' }).querySelectorAll('[role="radio"]')).toHaveLength(0);
  });
});
