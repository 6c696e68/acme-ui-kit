import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { FileUpload, matchesAccept } from './FileUpload';

const file = (name: string, type: string, size = 10) => new File(['x'.repeat(size)], name, { type });
const choose = (container: HTMLElement, files: File[]) => fireEvent.change(container.querySelector('input[type=file]') as Element, { target: { files } });

describe('FileUpload', () => {
  it('reads an accept list by extension, by family and by exact type', () => {
    expect(matchesAccept(file('A.PDF', ''), '.pdf,image/*')).toBe(true);
    expect(matchesAccept(file('a.png', 'image/png'), '.pdf, image/*')).toBe(true);
    expect(matchesAccept(file('a.csv', 'text/csv'), 'text/csv')).toBe(true);
    expect(matchesAccept(file('a.exe', ''), '.pdf,image/*')).toBe(false);
    expect(matchesAccept(file('a.exe', ''))).toBe(true);
  });

  it('refuses a large file and a wrong kind, each with its reason', () => {
    const onAdd = vi.fn();
    const { container } = render(<FileUpload accept=".pdf" maxSize={100} onAdd={onAdd} />);
    choose(container, [file('ok.pdf', 'application/pdf'), file('big.pdf', 'application/pdf', 101), file('photo.png', 'image/png')]);
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    const reasons = screen.getAllByRole('alert').map((node) => node.textContent);
    expect(reasons[0]).toMatch(/^Larger than/);
    expect(reasons[1]).toBe('This kind of file is not accepted.');
    expect((onAdd.mock.calls[0]?.[0] as { file: File }[]).map((item) => item.file.name)).toEqual(['ok.pdf']);
  });

  it('stops at maxFiles and removes a file from the list', () => {
    const { container } = render(<FileUpload maxFiles={1} />);
    choose(container, [file('a.txt', 'text/plain'), file('b.txt', 'text/plain')]);
    expect(screen.getByRole('alert').textContent).toBe('No more than 1 file.');
    const remove = screen.getByRole('button', { name: 'Remove a.txt' });
    expect(remove.classList.contains('ui-button')).toBe(true);
    fireEvent.click(remove);
    expect(screen.queryByText('a.txt')).toBeNull();
  });

  it('does not remove files while disabled', () => {
    render(<FileUpload disabled defaultValue={[{ id: 'a', file: file('a.txt', 'text/plain') }]} />);
    expect((screen.getByRole('button', { name: 'Remove a.txt' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('takes nothing while disabled', () => {
    const { container } = render(<FileUpload disabled />);
    fireEvent.drop(container.querySelector('.ui-dropzone') as Element, { dataTransfer: { files: [file('a.txt', 'text/plain')] } });
    expect(screen.queryByRole('listitem')).toBeNull();
  });
});
