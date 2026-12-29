import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { Field, FormRow } from './Field';
import { Input, NumberInput, PasswordInput, SearchInput, Textarea, clampNumber, roundTo } from './Input';

describe('Field', () => {
  it('links the label, the hint and the error to its control', () => {
    render(
      <Field label="Email" hint="We only use it to sign you in." error="Enter an email address." required>
        <Input />
      </Field>,
    );
    const input = screen.getByLabelText(/Email/) as HTMLInputElement;
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.required).toBe(true);
    const described = (input.getAttribute('aria-describedby') ?? '').split(' ').map((id) => document.getElementById(id)?.textContent);
    expect(described).toEqual(['Enter an email address.', 'We only use it to sign you in.']);
  });

  it('is quiet without an error', () => {
    render(
      <Field label="Name">
        <Input />
      </Field>,
    );
    const input = screen.getByLabelText('Name');
    expect(input.getAttribute('aria-invalid')).toBeNull();
    expect(input.getAttribute('aria-describedby')).toBeNull();
  });

  it('names a group of controls', () => {
    render(
      <Field label="Notify me about" group hint="Pick any.">
        <input type="checkbox" aria-label="Orders" />
      </Field>,
    );
    const group = screen.getByRole('group', { name: 'Notify me about' });
    expect(document.getElementById(group.getAttribute('aria-describedby') ?? '')?.textContent).toBe('Pick any.');
  });

  it('passes disabled down, and the control can still overrule it', () => {
    render(
      <Field label="Team" disabled>
        <Input />
        <Input aria-label="Other" disabled={false} />
      </Field>,
    );
    expect((screen.getByLabelText('Team') as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByLabelText('Other') as HTMLInputElement).disabled).toBe(false);
  });
});

describe('Input', () => {
  it('keeps its own value when it is not controlled', () => {
    const onChange = vi.fn();
    render(<Input aria-label="Name" defaultValue="Ada" onChange={onChange} />);
    const input = screen.getByLabelText('Name') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Ada L' } });
    expect(input.value).toBe('Ada L');
    expect(onChange).toHaveBeenCalledWith('Ada L');
  });

  it('shows the value of its parent when it is controlled', () => {
    function Upper() {
      const [value, setValue] = useState('');
      return <Input aria-label="Code" value={value} onChange={(next) => setValue(next.toUpperCase())} />;
    }
    render(<Upper />);
    const input = screen.getByLabelText('Code') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'ab' } });
    expect(input.value).toBe('AB');
  });

  it('empties the field with the clear button and keeps the focus', () => {
    render(<Input aria-label="Name" defaultValue="Ada" clearable />);
    const input = screen.getByLabelText('Name') as HTMLInputElement;
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(input.value).toBe('');
    expect(document.activeElement).toBe(input);
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
  });

  it('has no clear button while it is empty, disabled or read-only', () => {
    const { rerender } = render(<Input aria-label="Name" clearable />);
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
    rerender(<Input aria-label="Name" clearable value="Ada" disabled />);
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
    rerender(<Input aria-label="Name" clearable value="Ada" readOnly />);
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
  });
});

describe('PasswordInput', () => {
  it('shows and hides what was typed', () => {
    render(<PasswordInput aria-label="Password" defaultValue="hunter2" />);
    const input = screen.getByLabelText('Password') as HTMLInputElement;
    expect(input.type).toBe('password');
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(input.type).toBe('text');
    fireEvent.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(input.type).toBe('password');
  });
});

describe('SearchInput', () => {
  it('searches on Enter and empties on Escape', () => {
    const onSearch = vi.fn();
    render(<SearchInput onSearch={onSearch} />);
    const input = screen.getByRole('searchbox', { name: 'Search' }) as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'invoice' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSearch).toHaveBeenCalledWith('invoice');
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input.value).toBe('');
  });
});

describe('NumberInput', () => {
  it('clamps to max on blur', () => {
    const onChange = vi.fn();
    render(<NumberInput aria-label="Seats" defaultValue={3} min={1} max={10} onChange={onChange} />);
    const input = screen.getByLabelText('Seats') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '15' } });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.blur(input);
    expect(input.value).toBe('10');
    expect(onChange).toHaveBeenLastCalledWith(10);
  });

  it('steps without binary noise', () => {
    render(<NumberInput aria-label="Rate" defaultValue={0.1} step={0.1} />);
    const input = screen.getByLabelText('Rate') as HTMLInputElement;
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input.value).toBe('0.3');
    fireEvent.keyDown(input, { key: 'ArrowDown', shiftKey: true });
    expect(input.value).toBe('-0.7');
    expect(roundTo(0.1 + 0.2, 1)).toBe(0.3);
  });

  it('goes back to the last value when the text is not a number', () => {
    const onChange = vi.fn();
    render(<NumberInput aria-label="Seats" defaultValue={4} onChange={onChange} />);
    const input = screen.getByLabelText('Seats') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'four' } });
    fireEvent.blur(input);
    expect(input.value).toBe('4');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('reports an emptied field as null and steps from the edge', () => {
    const onChange = vi.fn();
    render(<NumberInput aria-label="Seats" defaultValue={4} min={2} max={6} onChange={onChange} />);
    const input = screen.getByLabelText('Seats') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenLastCalledWith(null);
    fireEvent.click(screen.getByRole('button', { name: 'Increase' }));
    expect(input.value).toBe('2');
    for (let i = 0; i < 8; i++) fireEvent.click(screen.getByRole('button', { name: 'Increase' }));
    expect(input.value).toBe('6');
    expect((screen.getByRole('button', { name: 'Increase' }) as HTMLButtonElement).disabled).toBe(true);
    expect(clampNumber(-3, 0, 5)).toBe(0);
  });
});

describe('Textarea', () => {
  it('grows again when the root size changes, and listens only when it grows', async () => {
    const observe = vi.spyOn(MutationObserver.prototype, 'observe');
    const height = vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(100);
    try {
      const fixed = render(<Textarea aria-label="Note" />);
      expect(observe).not.toHaveBeenCalled();
      fixed.unmount();
      render(<Textarea aria-label="Bio" autoGrow />);
      const control = screen.getByRole('textbox', { name: 'Bio' });
      expect(control.style.height).toBe('100px');
      height.mockReturnValue(120);
      await act(async () => {
        document.documentElement.style.fontSize = '18px';
      });
      expect(control.style.height).toBe('120px');
      height.mockReturnValue(130);
      // A change of theme ends a transition of every other property.
      fireEvent.transitionEnd(control, { propertyName: 'color' });
      expect(control.style.height).toBe('120px');
      fireEvent.transitionEnd(control, { propertyName: 'font-size' });
      expect(control.style.height).toBe('130px');
    } finally {
      height.mockRestore();
      observe.mockRestore();
    }
  });

  it('counts what was typed against the limit', () => {
    render(<Textarea aria-label="Bio" defaultValue="Hello there." maxLength={80} showCount />);
    expect(screen.getByText('12 / 80')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Bio'), { target: { value: 'Hi' } });
    expect(screen.getByText('2 / 80')).toBeTruthy();
  });
});

describe('FormRow', () => {
  it.each([
    [150, 'calc(150 * var(--ui-unit))'],
    ['12rem', '12rem'],
  ])('writes the minimum width %s', (minWidth, written) => {
    const { container } = render(<FormRow minWidth={minWidth}>x</FormRow>);
    expect((container.firstElementChild as HTMLElement).style.getPropertyValue('--_min')).toBe(written);
  });
});
