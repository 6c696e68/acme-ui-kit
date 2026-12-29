import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { VoucherStudioDemo } from '../docs/pages/VoucherStudioDemo';
import { VoucherStudio, type VoucherStudioProps } from './VoucherStudio';

const rule = { code: 'LEAF', minimum: 3000, off: 500 };
const props = (more: Partial<VoucherStudioProps> = {}): VoucherStudioProps => ({ rule, subtotal: 3290, fee: 490, freeAt: 5000, onSave: vi.fn(async () => {}), ...more });

const field = (name: string) => screen.getByRole('textbox', { name }) as HTMLInputElement;
const type = (name: string, value: string) => {
  fireEvent.change(field(name), { target: { value } });
  fireEvent.blur(field(name));
};
const save = () => act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Save voucher' })));
const reset = () => fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
const verdict = () => screen.getByText(/^(Not eligible|Eligible)$/).closest('.ui-alert')!.textContent;
const shipping = () => screen.getByText('Shipping').closest('.ui-stat')!.querySelector('.ui-stat-value')!.textContent;
const face = () => screen.getByRole('group', { name: 'Voucher preview' }).textContent;

afterEach(() => {
  window.location.hash = '';
});

describe('VoucherStudio', () => {
  it('takes the discount off from the minimum up, once', () => {
    render(<VoucherStudio {...props()} />);
    expect(verdict()).toBe('EligibleBasket after discount: $27.90');
    type('Test basket', '29.99');
    expect(verdict()).toBe('Not eligibleBasket stays at $29.99');
    type('Test basket', '30');
    expect(verdict()).toBe('EligibleBasket after discount: $25.00');
    type('Test basket', '32.90');
    expect(verdict()).toBe('EligibleBasket after discount: $27.90');
  });

  it('charges shipping on the subtotal before the discount, and nothing for an empty basket', () => {
    render(<VoucherStudio {...props()} />);
    for (const [basket, cost] of [['49.99', '$4.90'], ['50', '$0.00'], ['50.01', '$0.00'], ['0', '$0.00']] as const) {
      type('Test basket', basket);
      expect(shipping(), basket).toBe(cost);
    }
    type('Test basket', '');
    expect(shipping()).toBe('—');
    expect(verdict()).toBe('Not eligible');
    expect(screen.getByText('Enter a nonnegative subtotal.')).toBeTruthy();
  });

  it('follows a field once it is left, and also on Enter', () => {
    render(<VoucherStudio {...props()} />);
    fireEvent.change(field('Discount'), { target: { value: '7' } });
    expect(face()).toContain('$5.00 off');
    fireEvent.blur(field('Discount'));
    expect(face()).toContain('$7.00 off');
    fireEvent.change(field('Test basket'), { target: { value: '40' } });
    fireEvent.keyDown(field('Test basket'), { key: 'Enter' });
    expect(verdict()).toBe('EligibleBasket after discount: $33.00');
  });

  it('refuses a blank code and a discount over the minimum', async () => {
    const onSave = vi.fn(async () => {});
    render(<VoucherStudio {...props({ onSave })} />);
    type('Code', '   ');
    type('Discount', '30.01');
    expect(verdict()).toBe('Not eligibleBasket stays at $32.90');
    await save();
    expect(screen.getByText('Enter a code.')).toBeTruthy();
    expect(screen.getByText('Discount must be positive and no more than minimum.')).toBeTruthy();
    expect(onSave).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(field('Code'));
    type('Code', 'A');
    type('Discount', '0');
    await save();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('sends the trimmed rule without the test fields, even with a blank test basket', async () => {
    const onSave = vi.fn(async () => {});
    render(<VoucherStudio {...props({ onSave })} />);
    type('Test basket', '');
    type('Code', '  TEA  ');
    type('Discount', '30');
    await save();
    expect(onSave.mock.calls).toEqual([[{ code: 'TEA', minimum: 3000, off: 3000 }]]);
    expect(screen.getByText('Voucher saved.')).toBeTruthy();
  });

  it('saves once while a save is on its way', async () => {
    let done = () => {};
    const onSave = vi.fn(() => new Promise<void>((resolve) => (done = resolve)));
    render(<VoucherStudio {...props({ onSave })} />);
    await save();
    await save();
    expect(onSave).toHaveBeenCalledTimes(1);
    expect((screen.getByRole('button', { name: 'Reset' }) as HTMLButtonElement).disabled).toBe(true);
    await act(async () => done());
    expect(screen.getByText('Voucher saved.')).toBeTruthy();
  });

  it('keeps the draft when the save is refused', async () => {
    const onSave = vi.fn().mockRejectedValueOnce(new Error('no')).mockResolvedValue(undefined);
    render(<VoucherStudio {...props({ onSave })} />);
    type('Code', 'TEA');
    await save();
    expect(screen.getByRole('alert').textContent).toContain('Voucher not saved. Try again.');
    expect(field('Code').value).toBe('TEA');
    await save();
    expect(screen.queryByText('Voucher not saved. Try again.')).toBeNull();
    expect(screen.getByText('Voucher saved.')).toBeTruthy();
  });

  it('goes back to the rule and the test basket on Reset', async () => {
    render(<VoucherStudio {...props()} />);
    type('Code', 'TEA');
    type('Test basket', '10');
    reset();
    expect(field('Code').value).toBe('LEAF');
    expect(field('Test basket').value).toBe('32.90');
    expect(verdict()).toBe('EligibleBasket after discount: $27.90');
    type('Code', 'TEA');
    await save();
    type('Code', 'X');
    reset();
    expect(field('Code').value).toBe('TEA');
  });

  it('keeps the message when the saved rule comes back, and drops drafts for another one', async () => {
    const { rerender } = render(<VoucherStudio {...props()} />);
    type('Code', 'TEA');
    await save();
    rerender(<VoucherStudio {...props({ rule: { ...rule, code: 'TEA' } })} />);
    expect(screen.getByText('Voucher saved.')).toBeTruthy();
    rerender(<VoucherStudio {...props({ rule: { code: 'MINT', minimum: 2000, off: 200 } })} />);
    expect(field('Code').value).toBe('MINT');
    expect(face()).toContain('$2.00 off');
    expect(screen.queryByText('Voucher saved.')).toBeNull();
  });

  it('replaces text that was not committed when another rule arrives, and keeps the focus', () => {
    const { rerender } = render(<VoucherStudio {...props()} />);
    act(() => field('Discount').focus());
    fireEvent.change(field('Discount'), { target: { value: '7.' } });
    rerender(<VoucherStudio {...props({ rule: { code: 'MINT', minimum: 2000, off: 200 } })} />);
    expect(field('Discount').value).toBe('2.00');
    expect(document.activeElement).toBe(field('Discount'));
    act(() => field('Test basket').focus());
    fireEvent.change(field('Test basket'), { target: { value: '7.' } });
    rerender(<VoucherStudio {...props({ rule: { code: 'MINT', minimum: 2000, off: 200 }, subtotal: 4000 })} />);
    expect(field('Test basket').value).toBe('40.00');
  });

  it('leaves newer data and its save alone when an older save resolves late', async () => {
    const answers: Array<() => void> = [];
    const onSave = vi.fn(() => new Promise<void>((resolve) => answers.push(resolve)));
    const mint = { code: 'MINT', minimum: 2000, off: 200 };
    const { rerender } = render(<VoucherStudio {...props({ onSave })} />);
    const busy = (name: string) => screen.getByRole('button', { name }).getAttribute('aria-busy');
    const locked = () => (screen.getByRole('button', { name: 'Reset' }) as HTMLButtonElement).disabled;
    type('Code', 'TEA');
    await save();
    await act(async () => rerender(<VoucherStudio {...props({ onSave, rule: mint })} />));
    expect(field('Code').value).toBe('MINT');
    expect(locked()).toBe(false);
    expect(busy('Save voucher')).toBeNull();
    await save();
    expect(onSave).toHaveBeenCalledTimes(2);
    await act(async () => answers[0]!());
    expect(locked()).toBe(true);
    expect(screen.queryByText('Voucher saved.')).toBeNull();
    await act(async () => answers[1]!());
    expect(screen.getByText('Voucher saved.')).toBeTruthy();
    type('Code', 'X');
    reset();
    expect(field('Code').value).toBe('MINT');
  });

  it('keeps the message when the saved rule comes back before the answer', async () => {
    let done = () => {};
    const onSave = vi.fn(() => new Promise<void>((resolve) => (done = resolve)));
    const { rerender } = render(<VoucherStudio {...props({ onSave })} />);
    type('Code', 'TEA');
    await save();
    rerender(<VoucherStudio {...props({ onSave, rule: { ...rule, code: 'TEA' } })} />);
    await act(async () => done());
    expect(screen.getByText('Voucher saved.')).toBeTruthy();
  });

  it('drops the save that is on its way when the rule it sends comes and goes again', async () => {
    let done = () => {};
    const onSave = vi.fn(() => new Promise<void>((resolve) => (done = resolve)));
    const { rerender } = render(<VoucherStudio {...props({ onSave })} />);
    type('Code', 'TEA');
    await save();
    rerender(<VoucherStudio {...props({ onSave, rule: { ...rule, code: 'TEA' } })} />);
    await act(async () => rerender(<VoucherStudio {...props({ onSave })} />));
    expect(field('Code').value).toBe('LEAF');
    expect((screen.getByRole('button', { name: 'Reset' }) as HTMLButtonElement).disabled).toBe(false);
    await act(async () => done());
    expect(screen.queryByText('Voucher saved.')).toBeNull();
    type('Code', 'X');
    reset();
    expect(field('Code').value).toBe('LEAF');
  });

  it('goes blank when the rule is taken away', () => {
    const { rerender } = render(<VoucherStudio {...props()} />);
    rerender(<VoucherStudio {...props({ rule: null })} />);
    expect(field('Code').value).toBe('');
    expect(field('Minimum').value).toBe('');
    expect(field('Discount').value).toBe('');
  });

  it('goes blank when the rule is taken away after a save came back, and stays so on the late answer', async () => {
    let done = () => {};
    const onSave = vi.fn(() => new Promise<void>((resolve) => (done = resolve)));
    const { rerender } = render(<VoucherStudio {...props({ onSave })} />);
    type('Code', 'TEA');
    await save();
    rerender(<VoucherStudio {...props({ onSave, rule: { ...rule, code: 'TEA' } })} />);
    await act(async () => rerender(<VoucherStudio {...props({ onSave, rule: null })} />));
    expect(field('Code').value).toBe('');
    await act(async () => done());
    expect(field('Code').value).toBe('');
    expect(screen.queryByText('Voucher saved.')).toBeNull();
    type('Code', 'X');
    reset();
    expect(field('Code').value).toBe('');
  });

  it('shows no shipping cost for amounts that are not whole cents', () => {
    const { rerender } = render(<VoucherStudio {...props({ fee: 490.5 })} />);
    expect(shipping()).toBe('—');
    expect(screen.getByText('Shipping amounts are not valid.')).toBeTruthy();
    rerender(<VoucherStudio {...props({ freeAt: Number.NaN })} />);
    expect(shipping()).toBe('—');
    expect(screen.getByText('Shipping amounts are not valid.')).toBeTruthy();
    rerender(<VoucherStudio {...props({ fee: -1 })} />);
    expect(shipping()).toBe('—');
    rerender(<VoucherStudio {...props()} />);
    expect(shipping()).toBe('$4.90');
  });

  it('opens blank without a rule', () => {
    render(<VoucherStudio {...props({ rule: null })} />);
    expect(screen.getByText('Create your first voucher.')).toBeTruthy();
    expect(field('Code').value).toBe('');
    expect(verdict()).toContain('Not eligible');
  });

  it('shows loading and errors in place of the page, then the late data', () => {
    const onRetry = vi.fn();
    const { rerender } = render(<VoucherStudio {...props({ loading: true, rule: null })} />);
    expect(screen.getByText('Loading')).toBeTruthy();
    rerender(<VoucherStudio {...props({ error: 'Could not load voucher.', onRetry })} />);
    expect(screen.getByText('Could not load voucher.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
    rerender(<VoucherStudio {...props()} />);
    expect(field('Code').value).toBe('LEAF');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('answers the states of its demo address', () => {
    window.location.hash = '#/templates/voucher?state=empty';
    const empty = render(<VoucherStudioDemo />);
    expect(field('Code').value).toBe('');
    empty.unmount();
    window.location.hash = '#/templates/voucher?state=denied';
    const denied = render(<VoucherStudioDemo />);
    expect(screen.queryByRole('textbox', { name: 'Code' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Go to the start' })).toBeTruthy();
    denied.unmount();
    window.location.hash = '#/templates/voucher?state=error';
    render(<VoucherStudioDemo />);
    expect(screen.getByText('Could not load voucher.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(window.location.hash).toBe('#/templates/voucher');
  });
});
