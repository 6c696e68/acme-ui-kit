import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { DataTable, sortRows, type Column } from './DataTable';
import { Table } from './Table';

type Row = { id: string; name: string; total: number | null };
const ROWS: Row[] = [
  { id: 'a', name: 'Item 10', total: 5 },
  { id: 'b', name: 'item 2', total: null },
  { id: 'c', name: 'Éclair', total: 40 },
  { id: 'd', name: 'Zest', total: 12 },
];
const COLUMNS: Column<Row>[] = [
  { key: 'name', header: 'Name', sortBy: (row) => row.name },
  { key: 'total', header: 'Total', sortBy: (row) => row.total, align: 'end' },
];
const table = (props: Partial<Parameters<typeof DataTable<Row>>[0]> = {}) => <DataTable label="Items" columns={COLUMNS} rows={ROWS} rowKey={(row) => row.id} rowLabel={(row) => row.name} {...props} />;
const names = () => screen.getAllByRole('row').slice(1).map((row) => within(row).getAllByRole('cell').find((cell) => !cell.querySelector('input'))?.textContent);

describe('Table', () => {
  it('names the table and keeps the rows it was given', () => {
    render(
      <Table label="Hours">
        <tbody>
          <tr>
            <th scope="row">Monday</th>
            <td>Open</td>
          </tr>
        </tbody>
      </Table>,
    );
    expect(within(screen.getByRole('table', { name: 'Hours' })).getByRole('rowheader', { name: 'Monday' })).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Hours, table' }).tabIndex).toBe(0);
  });
});

describe('sorting', () => {
  it('goes ascending, descending, back to the given order, and says so', () => {
    render(table());
    const header = () => screen.getByRole('columnheader', { name: 'Total' });
    const press = () => fireEvent.click(within(header()).getByRole('button'));
    expect(header().getAttribute('aria-sort')).toBe('none');
    press();
    expect(header().getAttribute('aria-sort')).toBe('ascending');
    expect(names()).toEqual(['Item 10', 'Zest', 'Éclair', 'item 2']);
    press();
    expect(header().getAttribute('aria-sort')).toBe('descending');
    expect(names()).toEqual(['Éclair', 'Zest', 'Item 10', 'item 2']);
    press();
    expect(names()).toEqual(ROWS.map((row) => row.name));
  });

  it('reads numbers inside names, and ignores case and accents', () => {
    expect(sortRows(ROWS, COLUMNS[0], 'asc').map((row) => row.id)).toEqual(['c', 'b', 'a', 'd']);
  });
});

describe('selection and pages', () => {
  it('selects the rows of this page only, and shows a part as mixed', () => {
    const onSelectedChange = vi.fn();
    render(table({ pageSize: 2, defaultSelected: ['d'], onSelectedChange }));
    const all = screen.getByRole('checkbox', { name: 'Select all on this page' }) as HTMLInputElement;
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select Item 10' }));
    expect(all.indeterminate).toBe(true);
    fireEvent.click(all);
    expect(onSelectedChange.mock.lastCall?.[0]).toEqual(['d', 'a', 'b']);
    fireEvent.click(all);
    expect(onSelectedChange.mock.lastCall?.[0]).toEqual(['d']);
  });

  it('offers selection as soon as there is something to do with it', () => {
    render(table({ bulkActions: (keys) => <button>Archive {keys.length}</button> }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select Zest' }));
    expect(screen.getByRole('button', { name: 'Archive 1' })).toBeTruthy();
  });

  it('starts again at the first page when the order or the rows change', () => {
    const { rerender } = render(table({ pageSize: 2 }));
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(screen.getByRole('status').textContent).toBe('3–4 of 4');
    fireEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(screen.getByRole('status').textContent).toBe('1–2 of 4');
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    rerender(table({ pageSize: 2, rows: ROWS.slice(0, 3) }));
    expect(screen.getByRole('status').textContent).toBe('1–2 of 3');
  });

  it('stays on its page when the same rows come in a new array', () => {
    const { rerender } = render(table({ pageSize: 2 }));
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    rerender(table({ pageSize: 2, rows: [...ROWS] }));
    expect(screen.getByRole('status').textContent).toBe('3–4 of 4');
  });
});

describe('states', () => {
  it('shows an empty state, the outline of rows, and an error with a way out', () => {
    const { rerender, container } = render(table({ rows: [] }));
    expect(screen.getByText('Nothing here yet')).toBeTruthy();
    rerender(table({ loading: true }));
    expect(container.querySelectorAll('.ui-table-loading').length).toBeGreaterThan(0);
    const onRetry = vi.fn();
    rerender(table({ error: 'The connection was lost.', onRetry }));
    expect(screen.getByRole('alert').textContent).toContain('The connection was lost.');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('column width', () => {
  it('follows --ui-unit as a number and is taken as written as a string', () => {
    render(<DataTable label="T" columns={[{ key: 'a', header: 'A', width: 120 }, { key: 'b', header: 'B', width: '30%' }]} rows={[]} rowKey={() => ''} />);
    expect(screen.getByRole('columnheader', { name: 'A' }).style.width).toBe('calc(120 * var(--ui-unit))');
    expect(screen.getByRole('columnheader', { name: 'B' }).style.width).toBe('30%');
  });
});
