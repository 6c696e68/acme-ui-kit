import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { applyMask, isCardNumber, isExpiry, parseMoney, passwordScore, writeMoney } from '../lib/mask';
import { useForm, type FormConfig, type SubmitProblem } from '../lib/useForm';
import { RegisterForm, SignInForm } from '../templates/AuthForms';
import { ProfileForm, WorkspaceForm } from '../templates/ExampleForms';
import { Checkbox, CheckboxGroup, Radio, RadioGroup, Switch } from './Choice';
import { ColorSwatches } from './ColorSwatches';
import { Combobox, TagInput } from './Combobox';
import { DatePicker, DateRangePicker, TimeInput } from './DatePicker';
import { Field } from './Field';
import { FileUpload } from './FileUpload';
import { Form, Repeater } from './Form';
import { Input, NumberInput, PasswordInput, Textarea } from './Input';
import { MaskedInput, MoneyInput } from './MaskedInput';
import { OtpInput } from './OtpInput';
import { Rating } from './Rating';
import { NativeSelect, Select } from './Select';
import { Slider } from './Slider';

const OPTIONS = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }];

/** Every control of the kit, and whether its field names a group. */
const CONTROLS: Array<[string, ReactNode, boolean?]> = [
  ['Input', <Input />],
  ['PasswordInput', <PasswordInput />],
  ['NumberInput', <NumberInput />],
  ['MaskedInput', <MaskedInput mask="####" />],
  ['MoneyInput', <MoneyInput />],
  ['Textarea', <Textarea />],
  ['NativeSelect', <NativeSelect options={OPTIONS} />],
  ['Select', <Select options={OPTIONS} />],
  ['Combobox', <Combobox options={OPTIONS} />],
  ['TagInput', <TagInput />],
  ['DatePicker', <DatePicker />],
  ['DateRangePicker', <DateRangePicker />],
  ['TimeInput', <TimeInput />],
  ['Slider', <Slider />],
  ['Checkbox', <Checkbox label="Yes" />, true],
  ['Switch', <Switch label="On" />, true],
  ['CheckboxGroup', <CheckboxGroup><Checkbox value="a" label="Alpha" /></CheckboxGroup>, true],
  ['RadioGroup', <RadioGroup><Radio value="a" label="Alpha" /></RadioGroup>, true],
  ['OtpInput', <OtpInput />, true],
  ['Rating', <Rating />, true],
  ['ColorSwatches', <ColorSwatches options={[{ value: 'ink', label: 'Ink', color: '#112233' }]} />, true],
  ['FileUpload', <FileUpload />, true],
];

const text = (ids: string | null) => (ids ?? '').split(' ').map((id) => document.getElementById(id)?.textContent ?? '').join(' ');

function Refused({ children, group, disabled }: { children: ReactNode; group?: boolean; disabled?: boolean }) {
  const form = useForm({ initial: { thing: '' }, validate: () => ({ thing: 'Not like this' }), onSubmit: () => undefined });
  return (
    <Form form={form}>
      <Field label="Thing" hint="Some help" error={form.errors.thing} group={group} disabled={disabled}>
        {children}
      </Field>
      <button type="submit">Send</button>
    </Form>
  );
}

describe.each(CONTROLS)('%s in a Field', (_, control, group) => {
  it('is named and described by it, and takes the focus when it is refused', () => {
    const { container } = render(<Refused group={group}>{control}</Refused>);
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    const focused = document.activeElement as HTMLElement;
    expect(container.querySelector('.ui-field-body')?.contains(focused)).toBe(true);
    const bearer = group ? (container.querySelector('.ui-field') as HTMLElement) : focused;
    expect(text(bearer.getAttribute('aria-describedby'))).toMatch(/Not like this.*Some help/);
    const label = container.querySelector<HTMLLabelElement>('.ui-field-label') as HTMLElement;
    const named = (bearer.getAttribute('aria-labelledby') ?? '').split(' ').includes(label.id) || (label as HTMLLabelElement).htmlFor === bearer.id;
    expect(named).toBe(true);
    if (!group && !(control as { type?: unknown })?.type?.toString().includes('Slider')) expect(focused.getAttribute('aria-invalid') ?? (focused.getAttribute('role') === 'slider' ? 'true' : null)).toBe('true');
  });

  it('is off when the field is', () => {
    const { container } = render(<Refused group={group} disabled>{control}</Refused>);
    const inside = [...container.querySelectorAll<HTMLElement>('.ui-field-body :is(input, select, textarea, button, [role=slider], [role=switch])')];
    expect(inside.length).toBeGreaterThan(0);
    expect(inside.filter((node) => !(node as HTMLInputElement).disabled && node.getAttribute('aria-disabled') !== 'true').map((node) => node.outerHTML)).toEqual([]);
  });
});

type Values = { name: string; email: string };
function Sample({ onSubmit }: { onSubmit: FormConfig<Values>['onSubmit'] }) {
  const form = useForm<Values>({ initial: { name: 'Maya', email: 'a@b.co' }, validate: ({ name, email }) => ({ name: name ? '' : 'Enter a name', email: email ? '' : 'Enter an email' }), onSubmit });
  return (
    <Form form={form}>
      <Field label="Name" error={form.errors.name}><Input {...form.bind('name')} /></Field>
      <Field label="Email" error={form.errors.email}><Input {...form.bind('email')} /></Field>
      <button type="submit">Send</button>
      <output>{[form.dirty && 'dirty', form.submitting && 'busy', form.saved && 'saved'].filter(Boolean).join(' ')}</output>
    </Form>
  );
}
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const send = (name = 'Send') => fireEvent.click(screen.getByRole('button', { name }));

describe('useForm', () => {
  it('sends once, however often the button is pressed, and knows what is saved', async () => {
    let finish = () => {};
    const onSubmit = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
    render(<Sample onSubmit={onSubmit} />);
    const state = () => screen.getByRole('status').textContent;
    type('Name', 'Mia');
    expect(state()).toBe('dirty');
    send();
    send();
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith({ name: 'Mia', email: 'a@b.co' });
    await act(async () => finish());
    expect(state()).toBe('saved');
    type('Name', 'Maya');
    expect(state()).toBe('dirty');
  });

  it('marks nothing before a submit, and takes marks away one by one', () => {
    render(<Sample onSubmit={() => undefined} />);
    type('Name', '');
    expect(screen.queryByText('Enter a name')).toBeNull();
    type('Email', '');
    send();
    expect(document.activeElement).toBe(screen.getByLabelText('Name'));
    type('Name', 'M');
    expect(screen.queryByText('Enter a name')).toBeNull();
    expect(screen.getByText('Enter an email')).toBeTruthy();
  });

  it('keeps what the server refused until that field changes', async () => {
    render(<Sample onSubmit={async () => ({ errors: { email: 'Taken' }, message: 'Not saved' })} />);
    send();
    await screen.findByText('Taken');
    expect(screen.getByRole('alert').textContent).toContain('Not saved');
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Email')));
    type('Name', 'Other');
    expect(screen.getByText('Taken')).toBeTruthy();
    type('Email', 'c@d.co');
    expect(screen.queryByText('Taken')).toBeNull();
  });

  it('says so when the server cannot be reached, and can be sent again', async () => {
    const onSubmit = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(undefined);
    render(<Sample onSubmit={onSubmit} />);
    send();
    await screen.findByRole('alert');
    send();
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('saved'));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  const maya: Values = { name: 'Maya', email: 'a@b.co' };
  const omar: Values = { name: 'Omar', email: 'o@b.co' };

  it.each(['works', 'is refused', 'fails'])('stays with the values it was reset to when what was sent before %s', async (outcome) => {
    let answer = () => {};
    const sending = new Promise<{ message: string } | undefined>((resolve, reject) => {
      answer = () => (outcome === 'fails' ? reject(new Error('offline')) : resolve(outcome === 'works' ? undefined : { message: 'Refused' }));
    });
    const { result } = renderHook(() => useForm<Values>({ initial: maya, onSubmit: () => sending }));
    act(() => void result.current.submit());
    act(() => result.current.reset(omar));
    await act(async () => answer());
    expect(result.current).toMatchObject({ values: omar, dirty: false, message: null, submitting: false });
    act(() => result.current.reset());
    expect(result.current.values).toEqual(omar);
  });

  it('keeps nothing of what was sent when it is emptied on success', async () => {
    const empty: Values = { name: '', email: '' };
    const { result } = renderHook(() => {
      const form = useForm<Values>({ initial: empty, onSubmit: async () => { form.reset(empty); } });
      return form;
    });
    act(() => result.current.set('name', 'secret'));
    await act(() => result.current.submit());
    expect(result.current.dirty).toBe(false);
    act(() => result.current.reset());
    expect(result.current.values).toEqual(empty);
  });

  describe('when a field changes while a submit is on its way', () => {
    const refuseAfterEdit = async (problem: SubmitProblem<Values>) => {
      let answer = () => {};
      const { result } = renderHook(() => useForm<Values>({ initial: maya, onSubmit: () => new Promise<SubmitProblem<Values>>((resolve) => { answer = () => resolve(problem); }) }));
      act(() => void result.current.submit());
      act(() => result.current.set('name', 'Mia'));
      await act(async () => answer());
      return result.current;
    };

    it('marks only the fields that still hold what was refused', async () => {
      const form = await refuseAfterEdit({ errors: { name: 'Taken', email: 'Unknown' } });
      expect(form.errors).toEqual({ email: 'Unknown' });
      expect(form).toMatchObject({ message: null, refusals: 1 });
    });

    it('says that nothing was saved when no mark is left', async () => {
      const form = await refuseAfterEdit({ errors: { name: 'Taken' } });
      expect(form.errors).toEqual({});
      expect(form).toMatchObject({ message: 'Your last change was not sent yet. Check it and send again.', saved: false, dirty: true });
    });

    it('keeps the words of the server for the whole form', async () => {
      const form = await refuseAfterEdit({ errors: { name: 'Taken' }, message: 'Not saved' });
      expect(form.errors).toEqual({});
      expect(form.message).toBe('Not saved');
    });
  });

  it('still knows what the server has after an undo on the way', async () => {
    let finish = () => {};
    const { result } = renderHook(() => useForm<Values>({ initial: maya, onSubmit: () => new Promise<void>((resolve) => { finish = resolve; }) }));
    act(() => result.current.set('name', 'Mia'));
    act(() => void result.current.submit());
    act(() => result.current.reset());
    await act(async () => finish());
    expect(result.current).toMatchObject({ values: maya, dirty: true });
  });

  it('is not saved any more once a later submit is refused', async () => {
    const onSubmit = vi.fn().mockResolvedValueOnce(undefined).mockResolvedValueOnce({ message: 'Refused' });
    const { result } = renderHook(() => useForm<Values>({ initial: maya, onSubmit }));
    await act(() => result.current.submit());
    expect(result.current.saved).toBe(true);
    await act(() => result.current.submit());
    expect(result.current).toMatchObject({ saved: false, message: 'Refused' });
  });
});

describe('masks and money', () => {
  it('groups digits and keeps only them', () => {
    const onChange = vi.fn();
    render(<MaskedInput aria-label="Card" mask="#### ####" onChange={onChange} />);
    const box = screen.getByRole('textbox', { name: 'Card' }) as HTMLInputElement;
    fireEvent.change(box, { target: { value: '4242-42x429999' } });
    expect(onChange).toHaveBeenLastCalledWith('42424242');
    expect(box.value).toBe('4242 4242');
    expect(applyMask('1', '## / ##')).toBe('1');
    expect(applyMask('123', '## / ##')).toBe('12 / 3');
  });

  it('takes the digit when only the space before it was deleted', () => {
    const onChange = vi.fn();
    render(<MaskedInput aria-label="Card" mask="#### ####" defaultValue="42424" onChange={onChange} />);
    const box = screen.getByRole('textbox', { name: 'Card' }) as HTMLInputElement;
    box.focus();
    fireEvent.change(box, { target: { value: '42424', selectionStart: 4, selectionEnd: 4 } });
    expect(onChange).toHaveBeenLastCalledWith('4244');
  });

  it('reads money as whole cents', () => {
    expect(['19.99', '1,234.5', '.5', '7', '0.07', '-3', 'abc', '', '1.234'].map(parseMoney)).toEqual([1999, 123450, 50, 700, 7, -300, null, null, null]);
    expect([0, 7, 123450, -300, 100000000].map(writeMoney)).toEqual(['0.00', '0.07', '1,234.50', '-3.00', '1,000,000.00']);
    const onChange = vi.fn();
    render(<MoneyInput aria-label="Price" onChange={onChange} />);
    const box = screen.getByRole('textbox', { name: 'Price' }) as HTMLInputElement;
    fireEvent.change(box, { target: { value: '12.5' } });
    fireEvent.change(box, { target: { value: '12.5x' } });
    fireEvent.blur(box);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(box.value).toBe('12.50');
  });

  it('knows a card number, a date and a weak password', () => {
    expect([isCardNumber('4242424242424242'), isCardNumber('4242424242424241'), isCardNumber('0000000000000000')]).toEqual([true, false, false]);
    const today = new Date(2026, 11, 28);
    expect(['1226', '1126', '1327', '0127', '12'].map((digits) => isExpiry(digits, today))).toEqual([true, false, false, true, false]);
    expect([passwordScore(''), passwordScore('abc'), passwordScore('aaaaaaaaaaaa')]).toEqual([0, 1, 1]);
    expect(passwordScore('correct horse battery')).toBeGreaterThan(passwordScore('password'));
  });
});

describe('Repeater', () => {
  it('moves the focus to a new row, and never goes below its minimum', () => {
    function Rows() {
      const form = useForm({ initial: { rows: ['one'] }, onSubmit: () => undefined });
      return <Repeater label="Guest" {...form.bind('rows')} create={() => ''} min={1}>{(row, update, index) => <Input aria-label={`Name ${index + 1}`} value={row} onChange={update} />}</Repeater>;
    }
    render(<Rows />);
    expect((screen.getByRole('button', { name: 'Remove guest 1' }) as HTMLButtonElement).disabled).toBe(true);
    send('Add guest');
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Name 2' }));
    send('Remove guest 1');
    expect((screen.getByRole('textbox', { name: 'Name 1' }) as HTMLInputElement).value).toBe('');
  });
});

describe('a group of fields', () => {
  it('gives no control the id of the group, and turns the rows off with it', () => {
    const { container } = render(
      <Field group disabled label="Guests">
        <Repeater label="Guest" value={['a', 'b']} onChange={() => undefined} create={() => ''}>
          {(row, update, index) => <Input aria-label={`Name ${index + 1}`} value={row} onChange={update} />}
        </Repeater>
      </Field>,
    );
    const ids = [...container.querySelectorAll('[id]')].map((node) => node.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...container.querySelectorAll('input, button')].every((node) => (node as HTMLInputElement).disabled)).toBe(true);
  });
});

describe('complete forms', () => {
  it('sign in: marks an empty submit, sends what was typed', async () => {
    const onSubmit = vi.fn();
    render(<SignInForm onSubmit={onSubmit} />);
    send('Sign in');
    expect(screen.getByText('Enter your email.')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
    type('Email', 'maya@example.com');
    type('Password', 'secret');
    await act(async () => send('Sign in'));
    expect(onSubmit).toHaveBeenCalledWith({ email: 'maya@example.com', password: 'secret', remember: true });
  });

  it('register: reports a short password and one that was not repeated right', () => {
    render(<RegisterForm onSubmit={() => undefined} />);
    type('Password', 'short');
    type('Repeat the password', 'shirt');
    send('Create account');
    expect(screen.getByText('Use at least 8 characters.')).toBeTruthy();
    expect(screen.getByText('The two passwords are not the same.')).toBeTruthy();
    type('Repeat the password', 'short');
    expect(screen.queryByText('The two passwords are not the same.')).toBeNull();
  });

  it('profile: Save waits for a change, Discard takes it back', () => {
    render(<ProfileForm initial={{ name: 'Maya', handle: 'maya', email: 'm@example.com', country: null, bio: '', news: false }} onSubmit={() => undefined} />);
    const save = screen.getByRole('button', { name: 'Save changes' }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    type('Full name', 'Mia');
    expect(save.disabled).toBe(false);
    send('Discard');
    expect((screen.getByLabelText('Full name') as HTMLInputElement).value).toBe('Maya');
    expect(save.disabled).toBe(true);
  });

  it('step by step: checks each step, and goes back to the one the server refused', async () => {
    render(<WorkspaceForm onSubmit={async () => ({ errors: { address: 'Taken' } })} />);
    send('Continue');
    expect(document.activeElement).toBe(screen.getByLabelText('Full name'));
    type('Full name', 'Maya');
    type('Work email', 'maya@example.com');
    send('Continue');
    expect(document.activeElement?.textContent).toBe('Your workspace');
    type('Workspace name', 'Shop');
    type('Address', 'shop');
    fireEvent.click(screen.getByRole('combobox', { name: /How many people/ }));
    fireEvent.click(screen.getByRole('option', { name: '11 to 50' }));
    send('Continue');
    send('Continue');
    expect(screen.getByText('acme.app/shop')).toBeTruthy();
    send('Create workspace');
    expect(await screen.findByText('Taken')).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Address')));
  });
});
