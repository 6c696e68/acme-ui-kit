import { useState } from 'react';
import { Button } from '../components/Button';
import type { DateRange } from '../components/Calendar';
import { Card, StatTile } from '../components/Card';
import { BarChart, DonutChart } from '../components/Charts';
import { DataTable } from '../components/DataTable';
import { DateRangePicker, RANGE_PRESETS } from '../components/DatePicker';
import { EmptyState } from '../components/EmptyState';
import { Grid, Stack } from '../components/Primitives';
import { PageHeader } from '../components/Shell';
import { toCsv } from '../lib/csv';
import { addDays, toISODate } from '../lib/dates';
import { formatCurrency, formatNumber, formatPercent } from '../lib/format';
import { writeMoney } from '../lib/mask';
import { PageState, type PageStateProps } from './PageState';
import { categorySum, goodsSum, placedIn, revenueOf, salesByProduct, shippingSum, spansOf, type Order } from './shop';

type ReportsDataProps = {
  orders: Order[];
  today: Date;
  /** Gets the table as a CSV file. */
  onExport: (name: string, csv: string) => void;
};

export type ReportsProps = PageStateProps & ReportsDataProps;

/** Sales in a period of one's choice, by category and by product. */
export function Reports({ orders, today, onExport, loading, error, onRetry }: ReportsProps) {
  if (error || loading) return <PageState title="Reports" loading={loading} error={error} onRetry={onRetry} />;
  return <ReportsView orders={orders} today={today} onExport={onExport} />;
}

function ReportsView({ orders, today, onExport }: ReportsDataProps) {
  const [range, setRange] = useState<DateRange>([addDays(today, -29), today]);
  const first = range[0] ?? today;
  const last = range[1] ?? first;
  const chosen = placedIn(orders, first, last);
  const sales = salesByProduct(chosen);
  const goods = goodsSum(chosen);
  // From all orders and by name, so a category keeps its colour whatever the period.
  const categories = [...new Set(orders.flatMap((order) => order.lines.map((line) => line.product.category)))].sort();
  const spans = spansOf(first, last);
  const byWeek = spans.length > 1 && spans[0]?.first.getTime() !== spans[0]?.last.getTime();
  const save = () =>
    onExport(`sales-${toISODate(first)}-${toISODate(last)}.csv`, toCsv([['Product', 'Category', 'Sold', 'Revenue'], ...sales.map((entry) => [entry.product.name, entry.product.category, entry.count, writeMoney(entry.revenue)])]));
  return (
    <Stack gap={20}>
      <PageHeader
        title="Reports"
        note="Refunded orders are not counted."
        actions={
          <>
            <DateRangePicker aria-label="Period" value={range} onChange={setRange} presets={RANGE_PRESETS} max={today} today={today} />
            <Button icon="download" onClick={save} disabled={sales.length === 0}>
              Export
            </Button>
          </>
        }
      />
      {sales.length === 0 ? (
        <Card>
          <EmptyState icon="chart" title="No sales in this period" action={<Button onClick={() => setRange([addDays(today, -29), today])}>Show the last 30 days</Button>}>
            Choose other days to see what was sold.
          </EmptyState>
        </Card>
      ) : (
        <>
          <Grid min={220}>
            <StatTile label="Revenue" value={formatCurrency(revenueOf(chosen))} note="Goods and shipping" />
            <StatTile label="Goods" value={formatCurrency(goods)} note={`${formatNumber(sales.reduce((sum, entry) => sum + entry.count, 0))} pieces`} />
            <StatTile label="Shipping" value={formatCurrency(shippingSum(chosen))} note="Free from $50" />
          </Grid>
          <div className="ui-main-aside">
            <Card level={2} title={byWeek ? 'Goods by week' : 'Goods by day'}>
              <BarChart stacked label="Goods sold, by category" categories={spans.map((span) => span.label)} series={categories.map((category, index) => ({ label: category, color: index + 1, values: spans.map((span) => categorySum(placedIn(chosen, span.first, span.last), category)) }))} format={(value) => formatCurrency(value)} height={280} />
            </Card>
            <Card level={2} title="By category">
              <DonutChart label="Goods by category" items={categories.map((category, index) => ({ label: category, color: index + 1, value: categorySum(chosen, category) }))} format={(value) => formatCurrency(value)} />
            </Card>
          </div>
          <Card level={2} title="By product" flush>
            <DataTable
              label="Sales by product"
              rows={sales}
              rowKey={(row) => row.product.id}
              defaultSort={{ key: 'revenue', direction: 'desc' }}
              columns={[
                { key: 'name', header: 'Product', render: (row) => row.product.name, sortBy: (row) => row.product.name },
                { key: 'category', header: 'Category', render: (row) => row.product.category, sortBy: (row) => row.product.category, optional: true },
                { key: 'count', header: 'Sold', render: (row) => formatNumber(row.count), sortBy: (row) => row.count, align: 'end' },
                { key: 'share', header: 'Share', render: (row) => formatPercent(row.revenue / goods), align: 'end', optional: true },
                { key: 'revenue', header: 'Revenue', render: (row) => formatCurrency(row.revenue), sortBy: (row) => row.revenue, align: 'end' },
              ]}
            />
          </Card>
        </>
      )}
    </Stack>
  );
}
