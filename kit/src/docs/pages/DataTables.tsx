import { useState } from 'react';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { DataTable, type Column } from '../../components/DataTable';
import { Segmented } from '../../components/Segmented';
import { Table } from '../../components/Table';
import { formatCurrency, formatDate } from '../../lib/format';
import { DocPage, Example, Section } from '../Demo';

type Order = { id: string; customer: string; placed: Date; status: 'Paid' | 'Packing' | 'Refunded'; total: number };

const CUSTOMERS = ['Maya Osei', 'Jonas Weber', 'Linh Dang', 'Sofia Marin', 'Omar Haddad', 'Priya Nair', 'Elsa Lindqvist', 'Tom Baker'];
const STATUSES: Order['status'][] = ['Paid', 'Packing', 'Paid', 'Refunded', 'Paid'];
const ORDERS: Order[] = Array.from({ length: 23 }, (_, index) => ({
  id: String(4210 - index),
  customer: CUSTOMERS[(index * 3) % CUSTOMERS.length] as string,
  placed: new Date(2026, 11, 26 - index),
  status: STATUSES[index % STATUSES.length] as Order['status'],
  total: 1900 + ((index * 7919) % 48000),
}));
const TONES = { Paid: 'positive', Packing: 'warning', Refunded: 'neutral' } as const;

const COLUMNS: Column<Order>[] = [
  { key: 'id', header: 'Order', render: (row) => `#${row.id}`, sortBy: (row) => Number(row.id) },
  { key: 'customer', header: 'Customer', render: (row) => row.customer, sortBy: (row) => row.customer },
  { key: 'placed', header: 'Placed', render: (row) => formatDate(row.placed), sortBy: (row) => row.placed, optional: true },
  { key: 'status', header: 'Status', render: (row) => <Badge tone={TONES[row.status]}>{row.status}</Badge>, sortBy: (row) => row.status },
  { key: 'total', header: 'Total', render: (row) => formatCurrency(row.total), sortBy: (row) => row.total, align: 'end' },
];

const STATES = [
  { value: 'loading', label: 'Loading' },
  { value: 'empty', label: 'Empty' },
  { value: 'error', label: 'Error' },
];

export function DataTables() {
  const [orders, setOrders] = useState(ORDERS);
  const [state, setState] = useState('loading');

  return (
    <DocPage title="Tables" lead="Rows to compare, sort, select and act on. Less important columns leave first on a narrow screen.">
      <Section title="Sort, select, page" note="A header sorts up, then down, then back to the given order. The box in the header selects the rows of this page only.">
        <Example
          layout="block"
          code={`<DataTable
  label="Orders"
  columns={columns}
  rows={orders}
  rowKey={(row) => row.id}
  pageSize={8}
  bulkActions={(keys, clear) => <Button onClick={…}>Archive</Button>}
/>`}
        >
          <DataTable
            label="Orders"
            columns={COLUMNS}
            rows={orders}
            rowKey={(row) => row.id}
            rowLabel={(row) => `order ${row.id}`}
            pageSize={8}
            pageSizes={[8, 16, 24]}
            defaultSort={{ key: 'placed', direction: 'desc' }}
            bulkActions={(keys, clear) => (
              <Button
                size="sm"
                onClick={() => {
                  setOrders(orders.filter((order) => !keys.includes(order.id)));
                  clear();
                }}
              >
                Archive
              </Button>
            )}
          />
        </Example>
      </Section>
      <Section title="Plain" note="Without sorting, selection or pages it is a quiet list of facts.">
        <Example layout="block">
          <DataTable label="Latest orders" columns={COLUMNS.map(({ sortBy: _, ...column }) => column)} rows={ORDERS.slice(0, 4)} rowKey={(row) => row.id} />
        </Example>
      </Section>
      <Section title="Your own rows" note="Table gives the look only; the rows are ordinary table markup.">
        <Example
          layout="block"
          code={`<Table label="Opening hours">
  <thead>…</thead>
  <tbody>…</tbody>
</Table>`}
        >
          <Table label="Opening hours">
            <thead>
              <tr>
                <th scope="col">Day</th>
                <th scope="col">Shop</th>
                <th scope="col" data-align="end">
                  Orders sent
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Weekdays</th>
                <td>09:00 to 18:00</td>
                <td data-align="end">Until 16:00</td>
              </tr>
              <tr>
                <th scope="row">Saturday</th>
                <td>10:00 to 16:00</td>
                <td data-align="end">Until 12:00</td>
              </tr>
            </tbody>
          </Table>
        </Example>
      </Section>
      <Section title="Waiting, empty, failed" note="The header stays, so the page does not jump when the rows arrive.">
        <Example layout="column">
          <Segmented aria-label="State" options={STATES} value={state} onChange={setState} />
          <DataTable
            label="Orders by state"
            columns={COLUMNS}
            rows={[]}
            rowKey={(row) => row.id}
            loading={state === 'loading'}
            error={state === 'error' ? 'The orders could not be loaded.' : null}
            onRetry={() => setState('loading')}
          />
        </Example>
      </Section>
    </DocPage>
  );
}
