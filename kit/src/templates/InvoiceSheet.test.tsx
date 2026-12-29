import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { InvoiceSheet, type InvoiceSheetProps } from './InvoiceSheet';

const invoice = { id: 'inv-1', buyer: 'Ines Moreau', due: new Date(2027, 0, 12), sent: false, lines: [{ name: 'Sencha', count: 3, price: 1100 }] };

const original = window.matchMedia;
afterEach(() => {
  window.matchMedia = original;
  vi.unstubAllGlobals();
});

const phone = () => {
  window.matchMedia = ((query: string) => ({ matches: true, media: query, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;
};

const draw = (props: Partial<InvoiceSheetProps> = {}) => {
  const onSend = vi.fn<InvoiceSheetProps['onSend']>(async () => {});
  const view = render(<InvoiceSheet invoice={invoice} onSend={onSend} {...props} />);
  return { onSend, ...view };
};

const write = (label: string, text: string, index = 0) => {
  const input = screen.getAllByRole(label === 'Units' ? 'spinbutton' : 'textbox', { name: label })[index]!;
  fireEvent.change(input, { target: { value: text } });
  fireEvent.keyDown(input, { key: 'Enter' });
};
const total = () => screen.queryByText('Total')?.nextElementSibling?.textContent ?? null;
const send = () => screen.getByRole('button', { name: 'Send' });
const copy = () => screen.queryByRole('button', { name: 'Copy invoice' });

describe('InvoiceSheet', () => {
  it('computes the total as the lines change', () => {
    draw();
    expect(total()).toBe('$33.00');
    write('Units', '4');
    expect(total()).toBe('$44.00');
  });

  it('holds back the total, send and copy until every line is complete', () => {
    draw();
    fireEvent.click(screen.getByRole('button', { name: 'Add line' }));
    expect(screen.getByText('Enter an item, whole positive units and a positive price.')).toBeTruthy();
    expect(total()).toBeNull();
    expect(send()).toHaveProperty('disabled', true);
    expect(copy()).toBeNull();
    write('Item', 'Mint', 1);
    write('Unit price', '7', 1);
    expect(total()).toBe('$40.00');
    expect(copy()).toBeTruthy();
    for (const units of ['1.5', '0', '-1']) {
      write('Units', units, 1);
      expect(total()).toBeNull();
    }
    fireEvent.click(screen.getByRole('button', { name: 'Remove line 2' }));
    expect(total()).toBe('$33.00');
    fireEvent.click(screen.getByRole('button', { name: 'Remove line 1' }));
    expect(screen.getByText('Add a line to send.')).toBeTruthy();
    expect(send()).toHaveProperty('disabled', true);
    expect(copy()).toBeNull();
  });

  it('keeps the error for units that are not a number, after Enter and after leaving', () => {
    draw();
    for (const leave of [(input: Element) => fireEvent.keyDown(input, { key: 'Enter' }), (input: Element) => fireEvent.blur(input)]) {
      write('Units', '3');
      const units = screen.getByRole('spinbutton', { name: 'Units' });
      fireEvent.change(units, { target: { value: 'three' } });
      leave(units);
      expect(screen.getByText('Enter an item, whole positive units and a positive price.')).toBeTruthy();
      expect(send()).toHaveProperty('disabled', true);
      fireEvent.blur(units);
      expect(total()).toBeNull();
    }
    write('Units', '2');
    expect(total()).toBe('$22.00');
  });

  it('holds back a total too large to count in cents', () => {
    draw();
    write('Units', '9007199254740');
    write('Unit price', '1000000');
    expect(total()).toBeNull();
    expect(send()).toHaveProperty('disabled', true);
  });

  it('moves the focus on when a line is removed', () => {
    draw();
    fireEvent.click(screen.getByRole('button', { name: 'Remove line 1' }));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Add line' }));
  });

  it('takes new data for the same invoice over the old draft and lock', async () => {
    const onSend = async () => {};
    const { rerender } = draw();
    write('Units', '4');
    fireEvent.click(send());
    await act(async () => fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Send' })));
    rerender(<InvoiceSheet invoice={{ ...invoice }} onSend={onSend} />);
    expect(screen.getByText('Sent')).toBeTruthy();
    rerender(<InvoiceSheet invoice={{ ...invoice, lines: [{ name: 'Mint', count: 2, price: 700 }] }} onSend={onSend} />);
    expect(screen.getByText('Draft')).toBeTruthy();
    expect(total()).toBe('$14.00');
    rerender(<InvoiceSheet invoice={{ ...invoice, id: 'inv-2' }} onSend={onSend} />);
    expect(total()).toBe('$33.00');
  });

  it('counts the sent flag and the buyer as new data', () => {
    const onSend = async () => {};
    const { rerender } = draw();
    write('Units', '4');
    rerender(<InvoiceSheet invoice={{ ...invoice, buyer: 'Theo Park' }} onSend={onSend} />);
    expect(total()).toBe('$33.00');
    const due = screen.getByRole('textbox', { name: 'Due date' }) as HTMLInputElement;
    const shown = due.value;
    fireEvent.change(due, { target: { value: 'half typed' } });
    rerender(<InvoiceSheet invoice={invoice} onSend={onSend} />);
    expect((screen.getByRole('textbox', { name: 'Due date' }) as HTMLInputElement).value).toBe(shown);
    write('Units', '4');
    rerender(<InvoiceSheet invoice={{ ...invoice, sent: true }} onSend={onSend} />);
    expect(within(screen.getByRole('table')).getAllByRole('row')[1]!.textContent).toBe('Sencha3$11.00$33.00');
  });

  const held = () => {
    const done: { resolve: () => void; reject: (reason: Error) => void }[] = [];
    const onSend = vi.fn<InvoiceSheetProps['onSend']>(() => new Promise<void>((resolve, reject) => done.push({ resolve, reject })));
    return { done, onSend };
  };
  const confirm = () => fireEvent.click(within(screen.getByRole('dialog', { name: 'Send invoice?' })).getByRole('button', { name: 'Send' }));
  const newer = { ...invoice, lines: [{ name: 'Mint', count: 2, price: 700 }] };

  it('closes the question when the invoice changes under it, and does not bring it back', () => {
    const { rerender, onSend } = draw();
    fireEvent.click(send());
    rerender(<InvoiceSheet invoice={newer} onSend={onSend} />);
    expect(screen.queryByRole('dialog')).toBeNull();
    rerender(<InvoiceSheet invoice={invoice} onSend={onSend} />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('lets an old send neither lock a newer version nor close its question', async () => {
    const { done, onSend } = held();
    const { rerender } = draw({ onSend });
    fireEvent.click(send());
    confirm();
    rerender(<InvoiceSheet invoice={newer} onSend={onSend} />);
    fireEvent.click(send());
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' })).toHaveProperty('disabled', false);
    await act(async () => done[0]!.resolve());
    expect(screen.getByText('Draft')).toBeTruthy();
    expect(screen.getByRole('dialog', { name: 'Send invoice?' })).toBeTruthy();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }));
    rerender(<InvoiceSheet invoice={invoice} onSend={onSend} />);
    expect(screen.getByText('Draft')).toBeTruthy();
  });

  it('ignores a late send when the invoice changed and changed back meanwhile', async () => {
    const { done, onSend } = held();
    const { rerender } = draw({ onSend });
    fireEvent.click(send());
    confirm();
    rerender(<InvoiceSheet invoice={newer} onSend={onSend} />);
    rerender(<InvoiceSheet invoice={invoice} onSend={onSend} />);
    await act(async () => done[0]!.resolve());
    expect(screen.getByText('Draft')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(send()).toHaveProperty('disabled', false);
  });

  it('moves the focus to Sent when the sent invoice comes back before the send is done', async () => {
    const { done, onSend } = held();
    const { rerender } = draw({ onSend });
    act(() => send().focus());
    fireEvent.click(send());
    confirm();
    rerender(<InvoiceSheet invoice={{ ...invoice, sent: true }} onSend={onSend} />);
    await act(async () => done[0]!.resolve());
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement?.textContent).toBe('Sent');
  });

  it('asks for a due date once it is cleared', () => {
    draw();
    const due = screen.getByRole('textbox', { name: 'Due date' });
    fireEvent.change(due, { target: { value: '' } });
    fireEvent.blur(due);
    expect(screen.getByText('Choose a due date.')).toBeTruthy();
    expect(total()).toBeNull();
    expect(send()).toHaveProperty('disabled', true);
    expect(copy()).toBeNull();
  });

  it('copies the invoice and says so, or that it could not', async () => {
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValue(new Error('no'));
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    draw();
    await act(async () => fireEvent.click(copy()!));
    expect(writeText).toHaveBeenCalledWith('Invoice inv-1\nBuyer: Ines Moreau\nDue: Jan 12, 2027\nSencha × 3 at $11.00 = $33.00\nTotal: $33.00');
    expect(screen.getByText('Copied')).toBeTruthy();
    await act(async () => fireEvent.click(copy()!));
    expect(screen.getByText('Could not copy')).toBeTruthy();
  });

  it('cancels, keeps the draft when sending fails, then sends exactly what is written', async () => {
    const onSend = vi.fn<InvoiceSheetProps['onSend']>().mockRejectedValueOnce(new Error('no')).mockResolvedValue();
    draw({ onSend });
    write('Units', '4');
    fireEvent.click(send());
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Send invoice?' })).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onSend).not.toHaveBeenCalled();

    fireEvent.click(send());
    const confirm = () => within(screen.getByRole('dialog')).getByRole('button', { name: 'Send' });
    await act(async () => fireEvent.click(confirm()));
    expect(within(screen.getByRole('dialog')).getByText('Invoice not sent. Try again.')).toBeTruthy();
    await act(async () => fireEvent.click(confirm()));
    expect(onSend).toHaveBeenLastCalledWith({ id: 'inv-1', buyer: 'Ines Moreau', due: invoice.due, lines: [{ name: 'Sencha', count: 4, price: 1100 }], total: 4400 });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('Sent')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Add line' })).toBeNull();
    expect(document.activeElement?.textContent).toBe('Sent');
  });

  it('shows a sent invoice as locked rows that can still be copied', () => {
    draw({ invoice: { ...invoice, sent: true } });
    const rows = within(screen.getByRole('table', { name: 'Invoice totals' })).getAllByRole('row');
    expect(rows[1]!.textContent).toBe('Sencha3$11.00$33.00');
    expect(screen.getByRole('textbox', { name: 'Due date' })).toHaveProperty('disabled', true);
    expect(screen.queryByRole('textbox', { name: 'Item' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull();
    expect(copy()).toBeTruthy();
  });

  it('keeps the actions of a phone in a sheet that closes before the question', () => {
    phone();
    draw();
    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull();
    const opener = screen.getByRole('button', { name: 'Actions' });
    opener.focus();
    fireEvent.click(opener);
    const sheet = screen.getByRole('dialog', { name: 'Actions' });
    expect(sheet.contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
    fireEvent.click(opener);
    fireEvent.click(send());
    expect(screen.queryByRole('dialog', { name: 'Actions' })).toBeNull();
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('shows loading, a load error with retry, late data and a missing invoice', () => {
    const onRetry = vi.fn();
    const onSend = async () => {};
    const { rerender } = draw({ loading: true, invoice: null });
    expect(screen.getByRole('status').textContent).toBe('Loading');
    rerender(<InvoiceSheet invoice={null} onSend={onSend} error="Could not load invoice." onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
    rerender(<InvoiceSheet invoice={null} onSend={onSend} />);
    expect(screen.getByText('Invoice not found.')).toBeTruthy();
    rerender(<InvoiceSheet invoice={invoice} onSend={onSend} />);
    expect(total()).toBe('$33.00');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });
});
