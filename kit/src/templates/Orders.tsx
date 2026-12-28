import { useState } from 'react';
import { Badge } from '../components/Badge';
import { Button, IconButton } from '../components/Button';
import { Card } from '../components/Card';
import { DataTable } from '../components/DataTable';
import { EmptyState } from '../components/EmptyState';
import { SearchInput } from '../components/Input';
import { Menu, MenuItem } from '../components/Menu';
import { Link, Stack, VisuallyHidden } from '../components/Primitives';
import { Segmented } from '../components/Segmented';
import { PageHeader } from '../components/Shell';
import { foldText, formatCurrency, formatDate, formatNumber } from '../lib/format';
import type { PageStateProps } from './PageState';
import { orderTotal, STATUS_TONES, STATUSES, type Order, type OrderStatus } from './shop';

export type StatusFilter = OrderStatus | 'All';

export type OrdersProps = PageStateProps & {
  orders: Order[];
  /** What the page starts with. */
  defaultStatus?: StatusFilter;
  orderHref: (id: string) => string;
  /** Orders were moved on: change them where they are kept. */
  onStatus: (ids: string[], status: OrderStatus) => void;
};

const NEXT: OrderStatus[] = ['Packing', 'Sent', 'Delivered'];

/** Every order, by status and by text, one or many at a time. */
export function Orders({ orders, defaultStatus = 'All', orderHref, onStatus, loading, error, onRetry }: OrdersProps) {
  const [status, setStatus] = useState<StatusFilter>(defaultStatus);
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const wanted = foldText(query.trim().replace(/^#/, ''));
  const found = orders.filter((order) => foldText(`${order.id} ${order.customer} ${order.email}`).includes(wanted));
  const shown = status === 'All' ? found : found.filter((order) => order.status === status);
  // A row that left the list must not be acted on, so its tick goes with it.
  const chosen = picked.filter((id) => shown.some((order) => order.id === id));
  const clear = () => {
    setQuery('');
    setStatus('All');
  };
  const move = (ids: string[], next: OrderStatus) => {
    onStatus(ids, next);
    setPicked([]);
  };
  return (
    <Stack gap={20}>
      <PageHeader title="Orders" note={`${formatNumber(shown.length)} of ${formatNumber(orders.length)}`} />
      <div className="ui-filters">
        <div className="ui-filters-choice">
          <Segmented<StatusFilter> aria-label="Status" value={status} onChange={setStatus} options={(['All', ...STATUSES] as const).map((value) => ({ value, label: value }))} />
        </div>
        <SearchInput aria-label="Search the orders" placeholder="Number, name or email" value={query} onChange={setQuery} />
        {loading ? (
          <VisuallyHidden>
            <span role="status">Loading</span>
          </VisuallyHidden>
        ) : null}
      </div>
      <Card flush>
        <DataTable
          label="Orders"
          rows={shown}
          rowKey={(row) => row.id}
          rowLabel={(row) => `order ${row.id}`}
          loading={loading}
          error={error}
          onRetry={onRetry}
          pageSize={10}
          pageSizes={[10, 25, 50]}
          defaultSort={{ key: 'placed', direction: 'desc' }}
          selected={chosen}
          onSelectedChange={setPicked}
          bulkActions={(ids) => (
            <Menu
              trigger={
                <Button size="sm" iconEnd="chevron-down">
                  Mark as
                </Button>
              }
            >
              {NEXT.map((next) => (
                <MenuItem key={next} onSelect={() => move(ids, next)}>
                  {next}
                </MenuItem>
              ))}
            </Menu>
          )}
          columns={[
            { key: 'id', header: 'Order', render: (row) => <Link href={orderHref(row.id)}>#{row.id}</Link>, sortBy: (row) => Number(row.id) },
            { key: 'customer', header: 'Customer', sortBy: (row) => row.customer },
            { key: 'placed', header: 'Placed', render: (row) => formatDate(row.placed), sortBy: (row) => row.placed, optional: true },
            { key: 'status', header: 'Status', render: (row) => <Badge tone={STATUS_TONES[row.status]}>{row.status}</Badge>, sortBy: (row) => STATUSES.indexOf(row.status) },
            { key: 'total', header: 'Total', render: (row) => formatCurrency(orderTotal(row)), sortBy: orderTotal, align: 'end' },
          ]}
          rowActions={(row) => (
            <Menu placement="bottom-end" trigger={<IconButton size="sm" variant="ghost" icon="more" label={`More for order ${row.id}`} />}>
              <MenuItem icon="receipt" href={orderHref(row.id)}>
                Open
              </MenuItem>
              {NEXT.filter((next) => next !== row.status).map((next) => (
                <MenuItem key={next} onSelect={() => move([row.id], next)}>{`Mark as ${next.toLowerCase()}`}</MenuItem>
              ))}
            </Menu>
          )}
          empty={
            <EmptyState size="sm" icon="search" title="No order fits" action={<Button onClick={clear}>Clear the filters</Button>}>
              Try another status or fewer letters.
            </EmptyState>
          }
        />
      </Card>
    </Stack>
  );
}
