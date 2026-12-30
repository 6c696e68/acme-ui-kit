import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Combobox, TagInput } from './Combobox';
import { Field } from './Field';
import { NativeSelect, Select, type Option } from './Select';

const PEOPLE: Option[] = [
  { value: 'an', label: 'Nguyễn Văn An' },
  { value: 'bea', label: 'Béatrice Dupont' },
  { value: 'chi', label: 'Chidi Okafor', disabled: true },
  { value: 'dag', label: 'Dagny Østergård' },
];

describe('NativeSelect', () => {
  it('reports the chosen value', () => {
    const onChange = vi.fn();
    render(<NativeSelect aria-label="Owner" options={PEOPLE} placeholder="Choose" onChange={onChange} />);
    const select = screen.getByLabelText('Owner') as HTMLSelectElement;
    expect(select.value).toBe('');
    fireEvent.change(select, { target: { value: 'bea' } });
    expect(onChange).toHaveBeenCalledWith('bea');
    expect(select.value).toBe('bea');
  });
});

describe('Select', () => {
  it('is named by its field and its value', () => {
    render(
      <Field label="Owner">
        <Select options={PEOPLE} defaultValue="bea" />
      </Field>,
    );
    expect(screen.getByRole('combobox', { name: 'Owner Béatrice Dupont' })).toBeTruthy();
  });

  it('opens with ArrowDown on the chosen option, skips a disabled one, and chooses with Enter', () => {
    const onChange = vi.fn();
    render(<Select aria-label="Owner" options={PEOPLE} defaultValue="bea" onChange={onChange} />);
    const button = screen.getByRole('combobox', { name: 'Owner' });
    button.focus();
    fireEvent.keyDown(button, { key: 'ArrowDown' });
    const list = screen.getByRole('listbox');
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(button.getAttribute('aria-activedescendant')).toBe(list.querySelector('[aria-selected="true"]')?.id);
    fireEvent.keyDown(button, { key: 'ArrowDown' });
    expect(document.getElementById(button.getAttribute('aria-activedescendant') ?? '')?.textContent).toBe('Dagny Østergård');
    fireEvent.keyDown(button, { key: 'ArrowDown' });
    expect(document.getElementById(button.getAttribute('aria-activedescendant') ?? '')?.textContent).toBe('Nguyễn Văn An');
    fireEvent.keyDown(button, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('an');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(button.textContent).toBe('Nguyễn Văn An');
    expect(document.activeElement).toBe(button);
  });

  it('chooses by typing while closed, ignoring accents', () => {
    const onChange = vi.fn();
    render(<Select aria-label="Owner" options={PEOPLE} onChange={onChange} />);
    const button = screen.getByRole('combobox', { name: 'Owner' });
    fireEvent.keyDown(button, { key: 'b' });
    expect(onChange).toHaveBeenLastCalledWith('bea');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('does not choose a disabled option on click', () => {
    const onChange = vi.fn();
    render(<Select aria-label="Owner" options={PEOPLE} onChange={onChange} />);
    fireEvent.click(screen.getByRole('combobox', { name: 'Owner' }));
    fireEvent.click(screen.getByRole('option', { name: 'Chidi Okafor' }));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole('listbox')).not.toBeNull();
  });

  it('says so when there are no options', () => {
    render(<Select aria-label="Owner" options={[]} emptyText="Nobody yet" />);
    const button = screen.getByRole('combobox', { name: 'Owner' });
    fireEvent.click(button);
    expect(screen.getByText('Nobody yet')).toBeTruthy();
    fireEvent.keyDown(button, { key: 'ArrowDown' });
    fireEvent.keyDown(button, { key: 'Enter' });
    expect(screen.queryAllByRole('option')).toHaveLength(0);
  });

  it('collects several values and stays open', () => {
    const onChange = vi.fn();
    render(<Select multiple aria-label="Owners" name="owners" options={PEOPLE} defaultValue={['an']} onChange={onChange} />);
    fireEvent.click(screen.getByRole('combobox', { name: 'Owners' }));
    fireEvent.click(screen.getByRole('option', { name: 'Dagny Østergård' }));
    expect(onChange).toHaveBeenLastCalledWith(['an', 'dag']);
    expect(screen.getByRole('listbox').getAttribute('aria-multiselectable')).toBe('true');
    fireEvent.click(screen.getByRole('option', { name: 'Nguyễn Văn An' }));
    expect(onChange).toHaveBeenLastCalledWith(['dag']);
    expect((document.querySelector('input[name="owners"]') as HTMLInputElement).value).toBe('dag');
  });
});

describe('Combobox', () => {
  it('filters without regard to case and accents', () => {
    render(<Combobox aria-label="Owner" options={PEOPLE} />);
    const input = screen.getByRole('combobox', { name: 'Owner' });
    fireEvent.change(input, { target: { value: 'nguyen' } });
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Nguyễn Văn An']);
    fireEvent.change(input, { target: { value: 'OSTERG' } });
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Dagny Østergård']);
  });

  it('takes the active option with Enter', () => {
    const onChange = vi.fn();
    render(<Combobox aria-label="Owner" options={PEOPLE} onChange={onChange} />);
    const input = screen.getByRole('combobox', { name: 'Owner' }) as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'd' } });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('dag');
    expect(input.value).toBe('Dagny Østergård');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('puts the last choice back on Escape', () => {
    const onChange = vi.fn();
    render(<Combobox aria-label="Owner" options={PEOPLE} defaultValue="bea" onChange={onChange} />);
    const input = screen.getByRole('combobox', { name: 'Owner' }) as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'zzz' } });
    expect(screen.getByText('No results')).toBeTruthy();
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input.value).toBe('Béatrice Dupont');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('shows the empty text for no options and does not throw on keys', () => {
    render(<Combobox aria-label="Owner" options={[]} emptyText="Nobody yet" />);
    const input = screen.getByRole('combobox', { name: 'Owner' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(screen.getByText('Nobody yet')).toBeTruthy();
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.queryAllByRole('option')).toHaveLength(0);
  });

  it('leaves the matching to the parent when it asks for the query', () => {
    const onQuery = vi.fn();
    render(<Combobox aria-label="Owner" options={PEOPLE} onQuery={onQuery} loading />);
    fireEvent.change(screen.getByRole('combobox', { name: 'Owner' }), { target: { value: 'xyz' } });
    expect(onQuery).toHaveBeenCalledWith('xyz');
    expect(screen.getAllByRole('option')).toHaveLength(4);
    expect(screen.getByRole('listbox').getAttribute('aria-busy')).toBe('true');
  });

  it('clears the choice', () => {
    const onChange = vi.fn();
    render(<Combobox aria-label="Owner" options={PEOPLE} defaultValue="bea" clearable onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(onChange).toHaveBeenCalledWith(null);
    expect((screen.getByRole('combobox', { name: 'Owner' }) as HTMLInputElement).value).toBe('');
  });
});

describe('Combobox in a disabled Field', () => {
  it('offers no clear button', () => {
    render(
      <Field label="Owner" disabled>
        <Combobox options={PEOPLE} defaultValue="bea" clearable />
      </Field>,
    );
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
  });
});

describe('TagInput', () => {
  const setup = (props: Partial<Parameters<typeof TagInput>[0]> = {}) => {
    const onChange = vi.fn();
    const onReject = vi.fn();
    render(<TagInput aria-label="Tags" onChange={onChange} onReject={onReject} {...props} />);
    return { onChange, onReject, input: screen.getByLabelText('Tags') as HTMLInputElement };
  };

  it('adds on Enter and on a comma', () => {
    const { onChange, input } = setup();
    fireEvent.change(input, { target: { value: 'design' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith(['design']);
    expect(input.value).toBe('');
    fireEvent.change(input, { target: { value: 'research' } });
    fireEvent.keyDown(input, { key: ',' });
    expect(onChange).toHaveBeenLastCalledWith(['design', 'research']);
  });

  it('removes the last tag with Backspace in the empty field, and any tag with its button', () => {
    const { onChange, input } = setup({ defaultValue: ['a', 'b', 'c'] });
    fireEvent.keyDown(input, { key: 'Backspace' });
    expect(onChange).toHaveBeenLastCalledWith(['a', 'b']);
    fireEvent.click(screen.getByRole('button', { name: 'Remove a' }));
    expect(onChange).toHaveBeenLastCalledWith(['b']);
  });

  it('hands the focus of a removed tag to the field, and leaves a focus elsewhere alone', () => {
    const { input } = setup({ defaultValue: ['a', 'b'] });
    const button = screen.getByRole('button', { name: 'Remove a' });
    button.focus();
    fireEvent.click(button);
    expect(document.activeElement).toBe(input);
    input.blur();
    fireEvent.click(screen.getByRole('button', { name: 'Remove b' }));
    expect(document.activeElement).toBe(document.body);
  });

  it('forgets a refusal once a tag is removed with its button', () => {
    const { input } = setup({ defaultValue: ['a'] });
    fireEvent.change(input, { target: { value: 'a' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.getByRole('status').textContent).toContain('already in the list');
    fireEvent.click(screen.getByRole('button', { name: 'Remove a' }));
    expect(screen.getByRole('status').textContent).toBe('');
  });

  it('refuses a duplicate and a value that fails the rule, and says why', () => {
    const { onChange, onReject, input } = setup({ defaultValue: ['Design'], validate: (tag) => (tag.length <= 8 ? true : 'longer than 8 letters') });
    fireEvent.change(input, { target: { value: 'design' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onReject).toHaveBeenLastCalledWith('design', 'already in the list');
    expect(screen.getByRole('status').textContent).toContain('already in the list');
    expect(input.value).toBe('design');
    fireEvent.change(input, { target: { value: 'typography' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onReject).toHaveBeenLastCalledWith('typography', 'longer than 8 letters');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('splits pasted text into tags', () => {
    const { onChange, input } = setup();
    fireEvent.paste(input, { clipboardData: { getData: () => 'a, b;c' } });
    expect(onChange).toHaveBeenLastCalledWith(['a', 'b', 'c']);
  });

  it('stops at the most it takes', () => {
    const { onChange, onReject, input } = setup({ defaultValue: ['a'], max: 2 });
    fireEvent.paste(input, { clipboardData: { getData: () => 'b, c' } });
    expect(onChange).toHaveBeenLastCalledWith(['a', 'b']);
    expect(onReject).toHaveBeenLastCalledWith('c', 'no more than 2 allowed');
  });
});
