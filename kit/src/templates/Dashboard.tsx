import { useState } from 'react';
import { Avatar } from '../components/Avatar';
import { Badge } from '../components/Badge';
import { Card, StatTile } from '../components/Card';
import { BarList, LineChart, Sparkline } from '../components/Charts';
import { EmptyState } from '../components/EmptyState';
import { List, ListRow } from '../components/List';
import { Grid, Link, Stack, Tile } from '../components/Primitives';
import { Segmented } from '../components/Segmented';
import { PageHeader } from '../components/Shell';
import { addDays } from '../lib/dates';
import { formatCurrency, formatDate, formatNumber } from '../lib/format';
import { PageState, type PageStateProps } from './PageState';
import { changeFrom, kept, orderTotal, placedIn, refundedSum, revenueOf, salesByProduct, spansOf, STATUS_TONES, type Order, type OrderStatus } from './shop';

type DashboardDataProps = {
  orders: Order[];
  /** The last day of every period. */
  today: Date;
  /** Who it greets. */
  name: string;
  ordersHref: string;
  /** Where the orders with one status are. */
  statusHref: (status: OrderStatus) => string;
  orderHref: (id: string) => string;
};

export type DashboardProps = PageStateProps & DashboardDataProps;

const PERIODS = [
  { value: '7', label: '7 days' },
  { value: '30', label: '30 days' },
];

/** How the shop does: the figures of a period beside the one before, and what waits for somebody. */
export function Dashboard({ orders, today, name, ordersHref, statusHref, orderHref, loading, error, onRetry }: DashboardProps) {
  if (error || loading) return <PageState title={`Hello, ${name.split(' ')[0]}`} loading={loading} error={error} onRetry={onRetry} />;
  return <DashboardView orders={orders} today={today} name={name} ordersHref={ordersHref} statusHref={statusHref} orderHref={orderHref} />;
}

function DashboardView({ orders, today, name, ordersHref, statusHref, orderHref }: DashboardDataProps) {
  const [period, setPeriod] = useState('30');
  const days = Number(period);
  const first = addDays(today, 1 - days);
  const now = placedIn(orders, first, today);
  const before = placedIn(orders, addDays(first, -days), addDays(first, -1));
  const spans = spansOf(first, today);
  const perDay = (list: Order[], shift: number, measure: (orders: Order[]) => number) => spans.map((span) => measure(placedIn(list, addDays(span.first, shift), addDays(span.last, shift))));
  const average = (list: Order[]) => (kept(list).length ? Math.round(revenueOf(list) / kept(list).length) : 0);
  const note = `than the ${days} days before`;
  const revenue = perDay(now, 0, revenueOf);
  const waiting = (['New', 'Packing'] as const).map((status) => ({ status, count: orders.filter((order) => order.status === status).length })).filter((entry) => entry.count > 0);
  return (
    <Stack gap={20}>
      <PageHeader title={`Hello, ${name.split(' ')[0]}`} note="Here is how the shop is doing." actions={<Segmented aria-label="Period" options={PERIODS} value={period} onChange={setPeriod} />} />
      <div className="ui-kpis">
        <Grid min={220}>
          <StatTile label="Revenue" value={formatCurrency(revenueOf(now))} delta={changeFrom(revenueOf(before), revenueOf(now))} note={note}>
            <Sparkline label="Revenue for each day" values={revenue} />
          </StatTile>
          <StatTile label="Orders" value={formatNumber(now.length)} delta={changeFrom(before.length, now.length)} note={note}>
            <Sparkline label="Orders for each day" values={perDay(now, 0, (list) => list.length)} />
          </StatTile>
          <StatTile label="Average order" value={formatCurrency(average(now))} delta={changeFrom(average(before), average(now))} note={note}>
            <Sparkline label="Average order for each day" values={perDay(now, 0, average)} />
          </StatTile>
          <StatTile label="Refunded" value={formatCurrency(refundedSum(now))} delta={changeFrom(refundedSum(before), refundedSum(now))} invert note={note}>
            <Sparkline label="Refunds for each day" values={perDay(now, 0, refundedSum)} tone="neutral" />
          </StatTile>
        </Grid>
      </div>
      <div className="ui-main-aside">
        <Card level={2} title="Revenue by day" description="Refunded orders are not counted.">
          <LineChart
            label="Revenue by day"
            categories={spans.map((span) => span.label)}
            series={[
              { label: 'This period', values: revenue },
              { label: 'The one before', values: perDay(before, -days, revenueOf), dashed: true },
            ]}
            format={(value) => formatCurrency(value)}
            height={260}
          />
        </Card>
        <Card level={2} title="Best sellers" description="Without shipping.">
          {now.length ? <BarList label="Best sellers" items={salesByProduct(now).slice(0, 6).map((entry) => ({ label: entry.product.name, value: entry.revenue }))} format={(value) => formatCurrency(value)} /> : <EmptyState size="sm" icon="cart" title="Nothing sold yet" />}
        </Card>
      </div>
      <div className="ui-main-aside">
        <Card level={2} title="Latest orders" flush={orders.length > 0} action={<Link href={ordersHref}>All orders</Link>}>
          {orders.length ? (
            <List inset>
              {orders.slice(0, 6).map((order) => (
                <ListRow
                  key={order.id}
                  href={orderHref(order.id)}
                  leading={<Avatar name={order.customer} decorative />}
                  title={order.customer}
                  description={`#${order.id}, ${formatDate(order.placed)}`}
                  trailing={
                    <Stack direction="row" gap={10} align="center">
                      <Badge tone={STATUS_TONES[order.status]}>{order.status}</Badge>
                      <span className="ui-amount">{formatCurrency(orderTotal(order))}</span>
                    </Stack>
                  }
                />
              ))}
            </List>
          ) : (
            <EmptyState size="sm" icon="receipt" title="No orders yet">
              Orders show up here when they come in.
            </EmptyState>
          )}
        </Card>
        <Card level={2} title="Waits for you" flush={waiting.length > 0}>
          {waiting.length ? (
            <List inset>
              {waiting.map(({ status, count }) => (
                <ListRow key={status} href={statusHref(status)} leading={<Tile icon={status === 'New' ? 'cart' : 'box'} tone="soft" />} title={status === 'New' ? 'New orders' : 'To pack'} description={status === 'New' ? 'Nobody looked at them yet' : 'Paid, and still here'} trailing={<Badge tone={STATUS_TONES[status]}>{count}</Badge>} />
              ))}
            </List>
          ) : (
            <EmptyState size="sm" icon="check-circle" title="All done">
              No order waits.
            </EmptyState>
          )}
        </Card>
      </div>
    </Stack>
  );
}
