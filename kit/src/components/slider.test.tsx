import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ColorSwatches } from './ColorSwatches';
import { OtpInput } from './OtpInput';
import { Rating } from './Rating';
import { RangeSlider, Slider, snap } from './Slider';

describe('Slider', () => {
  it('steps with the arrows, takes ten steps with PageUp, and goes to the ends with Home and End', () => {
    const onChange = vi.fn();
    render(<Slider aria-label="Volume" defaultValue={40} step={5} onChange={onChange} />);
    const thumb = screen.getByRole('slider', { name: 'Volume' });
    fireEvent.keyDown(thumb, { key: 'ArrowRight' });
    expect(thumb.getAttribute('aria-valuenow')).toBe('45');
    fireEvent.keyDown(thumb, { key: 'ArrowDown' });
    expect(thumb.getAttribute('aria-valuenow')).toBe('40');
    fireEvent.keyDown(thumb, { key: 'PageUp' });
    expect(thumb.getAttribute('aria-valuenow')).toBe('90');
    fireEvent.keyDown(thumb, { key: 'PageUp' });
    expect(thumb.getAttribute('aria-valuenow')).toBe('100');
    fireEvent.keyDown(thumb, { key: 'Home' });
    expect(thumb.getAttribute('aria-valuenow')).toBe('0');
    fireEvent.keyDown(thumb, { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith(100);
  });

  it('snaps to its steps without binary noise and stays in its range', () => {
    expect(snap(0.30000000000000004, 0, 1, 0.1)).toBe(0.3);
    expect(snap(7.4, 0, 10, 5)).toBe(5);
    expect(snap(140, 0, 100, 1)).toBe(100);
    expect(snap(-3, 10, 20, 2)).toBe(10);
  });

  it('writes its value for assistive technology and does nothing while disabled', () => {
    const onChange = vi.fn();
    render(<Slider aria-label="Opacity" defaultValue={50} format={(value) => `${value}%`} disabled onChange={onChange} />);
    const thumb = screen.getByRole('slider', { name: 'Opacity' });
    expect(thumb.getAttribute('aria-valuetext')).toBe('50%');
    fireEvent.keyDown(thumb, { key: 'ArrowRight' });
    expect(onChange).not.toHaveBeenCalled();
    expect(thumb.tabIndex).toBe(-1);
  });
});

describe('RangeSlider', () => {
  it('gives the formatter only the value, never the place of the thumb', () => {
    const format = vi.fn((value: number) => `${value} kg`);
    const { container } = render(<RangeSlider defaultValue={[20, 80]} format={format} showValue />);
    expect(container.querySelector('output')?.textContent).toBe('20 kg – 80 kg');
    expect(format.mock.calls.every((call) => call.length === 1)).toBe(true);
  });

  it('does not let its thumbs cross', () => {
    const onChange = vi.fn();
    render(<RangeSlider defaultValue={[40, 45]} step={5} onChange={onChange} />);
    const low = screen.getByRole('slider', { name: 'Minimum' });
    const high = screen.getByRole('slider', { name: 'Maximum' });
    fireEvent.keyDown(low, { key: 'ArrowRight' });
    expect(low.getAttribute('aria-valuenow')).toBe('45');
    fireEvent.keyDown(low, { key: 'ArrowRight' });
    expect(low.getAttribute('aria-valuenow')).toBe('45');
    fireEvent.keyDown(low, { key: 'End' });
    expect(low.getAttribute('aria-valuenow')).toBe('45');
    fireEvent.keyDown(high, { key: 'Home' });
    expect(high.getAttribute('aria-valuenow')).toBe('45');
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('keeps the gap it was given', () => {
    render(<RangeSlider defaultValue={[20, 60]} minGap={10} />);
    const low = screen.getByRole('slider', { name: 'Minimum' });
    fireEvent.keyDown(low, { key: 'End' });
    expect(low.getAttribute('aria-valuenow')).toBe('50');
  });
});

describe('Rating', () => {
  it('changes with the arrow keys and stops at one star', () => {
    const onChange = vi.fn();
    render(<Rating aria-label="Rating" defaultValue={2} onChange={onChange} />);
    const group = screen.getByRole('radiogroup', { name: 'Rating' });
    fireEvent.keyDown(group, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(3);
    expect(screen.getByRole('radio', { name: '3 stars' }).getAttribute('aria-checked')).toBe('true');
    fireEvent.keyDown(group, { key: 'Home' });
    expect(onChange).toHaveBeenLastCalledWith(1);
    fireEvent.keyDown(group, { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith(1);
  });

  it('can go to no stars when it is clearable', () => {
    const onChange = vi.fn();
    render(<Rating aria-label="Rating" defaultValue={1} clearable onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('radiogroup'), { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith(0);
    expect(screen.getAllByRole('radio').every((star) => star.getAttribute('aria-checked') === 'false')).toBe(true);
    fireEvent.click(screen.getByRole('radio', { name: '4 stars' }));
    fireEvent.click(screen.getByRole('radio', { name: '4 stars' }));
    expect(onChange).toHaveBeenLastCalledWith(0);
  });

  it('shows part of a star when it only displays', () => {
    render(<Rating readOnly value={3.5} />);
    const image = screen.getByRole('img', { name: '3.5 out of 5 stars' });
    const fills = Array.from(image.querySelectorAll<HTMLElement>('.ui-rating-star')).map((star) => star.style.getPropertyValue('--_fill'));
    expect(fills).toEqual(['100%', '100%', '100%', '50%', '0%']);
  });
});

describe('OtpInput', () => {
  const cells = () => screen.getAllByRole('textbox') as HTMLInputElement[];

  it('fills its cells from a pasted code with spaces and dashes', () => {
    const onComplete = vi.fn();
    const onChange = vi.fn();
    render(<OtpInput aria-label="Code" onComplete={onComplete} onChange={onChange} />);
    fireEvent.paste(cells()[0] as HTMLInputElement, { clipboardData: { getData: () => '12 34-56' } });
    expect(cells().map((cell) => cell.value)).toEqual(['1', '2', '3', '4', '5', '6']);
    expect(onChange).toHaveBeenLastCalledWith('123456');
    expect(onComplete).toHaveBeenCalledWith('123456');
    expect(document.activeElement).toBe(cells()[5]);
  });

  it('moves on as digits are typed and ignores other characters', () => {
    const onComplete = vi.fn();
    render(<OtpInput aria-label="Code" length={4} onComplete={onComplete} />);
    fireEvent.input(cells()[0] as HTMLInputElement, { target: { value: '7' } });
    expect(document.activeElement).toBe(cells()[1]);
    fireEvent.input(cells()[1] as HTMLInputElement, { target: { value: 'x' } });
    expect(cells()[1]?.value).toBe('');
    expect(document.activeElement).toBe(cells()[1]);
    fireEvent.input(cells()[1] as HTMLInputElement, { target: { value: '8' } });
    fireEvent.input(cells()[2] as HTMLInputElement, { target: { value: '9' } });
    fireEvent.input(cells()[3] as HTMLInputElement, { target: { value: '0' } });
    expect(onComplete).toHaveBeenCalledWith('7890');
  });

  it('typed over when full, it completes once, at the last cell', () => {
    const onComplete = vi.fn();
    render(<OtpInput aria-label="Code" length={3} defaultValue="111" onComplete={onComplete} />);
    ['1', '2', '1'].forEach((digit, index) => {
      expect(onComplete).not.toHaveBeenCalled();
      fireEvent.input(cells()[index] as HTMLInputElement, { target: { value: digit } });
      expect(document.activeElement).toBe(cells()[Math.min(index + 1, 2)]);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith('121');
  });

  it('moves back with Backspace in an empty cell and removes that character', () => {
    render(<OtpInput aria-label="Code" defaultValue="12" />);
    const third = cells()[2] as HTMLInputElement;
    third.focus();
    fireEvent.keyDown(third, { key: 'Backspace' });
    expect(cells().map((cell) => cell.value).join('')).toBe('1');
    expect(document.activeElement).toBe(cells()[1]);
  });

  it('names every cell', () => {
    render(<OtpInput aria-label="Code" length={3} />);
    expect(screen.getByRole('group', { name: 'Code' })).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Character 2 of 3' })).toBeTruthy();
  });
});

describe('ColorSwatches', () => {
  const options = [
    { value: 'sand', label: 'Sand', color: '#d8c7a8' },
    { value: 'moss', label: 'Moss', color: '#5d7052', disabled: true },
    { value: 'ink', label: 'Ink', color: '#1d2433' },
  ];

  it('chooses on click and with the arrow keys, skipping a disabled colour', () => {
    const onChange = vi.fn();
    render(<ColorSwatches aria-label="Colour" options={options} onChange={onChange} />);
    const sand = screen.getByRole('radio', { name: 'Sand' });
    expect(sand.tabIndex).toBe(0);
    fireEvent.click(sand);
    expect(onChange).toHaveBeenLastCalledWith('sand');
    fireEvent.keyDown(sand, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('ink');
    expect(screen.getByRole('radio', { name: 'Ink' }).getAttribute('aria-checked')).toBe('true');
  });

  it('takes the colour of a preset from its tokens and leaves a plain colour as it is', () => {
    render(<ColorSwatches aria-label="Accent" options={[{ value: 'teal', label: 'Teal', accent: 'teal' }, options[0]!]} />);
    const teal = screen.getByRole('radio', { name: 'Teal' });
    expect(teal.getAttribute('data-accent')).toBe('teal');
    expect(teal.style.getPropertyValue('--_color')).toBe('var(--ui-accent-solid)');
    const sand = screen.getByRole('radio', { name: 'Sand' });
    expect(sand.hasAttribute('data-accent')).toBe(false);
    expect(sand.style.getPropertyValue('--_color')).toBe('#d8c7a8');
  });
});
