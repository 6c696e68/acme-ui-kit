import { useState } from 'react';
import { Badge } from '../components/Badge';
import { Breadcrumb } from '../components/Breadcrumb';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { DataTable } from '../components/DataTable';
import { ConfirmDialog } from '../components/Dialog';
import { DescriptionList } from '../components/List';
import { Link, Stack } from '../components/Primitives';
import { PageHeader } from '../components/Shell';
import { Timeline, type TimelineItem } from '../components/Timeline';
import { useToast } from '../components/Toast';
import { formatCurrency, formatDate, formatTime } from '../lib/format';
import { PageState, type PageStateProps } from './PageState';
import { goodsOf, orderTotal, STATUS_TONES, type Order, type OrderStatus } from './shop';

type OrderDetailDataProps = {
  order: Order;
  ordersHref: string;
  onStatus: (status: OrderStatus) => void | Promise<unknown>;
};

type OrderDetailEmptyProps = {
  order?: undefined;
  ordersHref?: string;
  onStatus?: (status: OrderStatus) => void | Promise<unknown>;
};

export type OrderDetailProps = PageStateProps & (OrderDetailDataProps | OrderDetailEmptyProps);

const WAY: OrderStatus[] = ['New', 'Packing', 'Sent', 'Delivered'];
const STEP = { New: { title: 'Order placed', icon: 'cart' }, Packing: { title: 'Being packed', icon: 'box' }, Sent: { title: 'On its way', icon: 'truck' }, Delivered: { title: 'Delivered', icon: 'check' }, Refunded: { title: 'Paid back', icon: 'refresh' } } as const;
const DO: Partial<Record<OrderStatus, { label: string; next: OrderStatus }>> = { New: { label: 'Start packing', next: 'Packing' }, Packing: { label: 'Mark as sent', next: 'Sent' }, Sent: { label: 'Mark as delivered', next: 'Delivered' } };

function history(order: Order): TimelineItem[] {
  const placed: TimelineItem = { id: 'New', title: STEP.New.title, icon: STEP.New.icon, tone: 'accent', time: `${formatDate(order.placed)}, ${formatTime(order.placed)}` };
  if (order.status === 'Refunded') return [placed, { id: 'Refunded', title: STEP.Refunded.title, icon: STEP.Refunded.icon, tone: 'danger' }];
  const at = WAY.indexOf(order.status);
  return [placed, ...WAY.slice(1).map((step, index): TimelineItem => ({ id: step, title: STEP[step].title, icon: STEP[step].icon, tone: index + 1 <= at ? 'accent' : 'neutral', pending: index + 1 > at }))];
}

/** One order: what is in it, where it goes, how far it is. */
export function OrderDetail(props: OrderDetailProps) {
  const { loading, error, onRetry } = props;
  if (error || loading || !props.order) return <PageState title="Order" loading={loading} error={error} onRetry={onRetry} />;
  return <OrderDetailView order={props.order} ordersHref={props.ordersHref} onStatus={props.onStatus} />;
}

function OrderDetailView({ order, ordersHref, onStatus }: OrderDetailDataProps) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();
  const step = DO[order.status];
  const go = async (next: OrderStatus) => {
    setBusy(true);
    try {
      await onStatus(next);
      toast({ tone: 'positive', title: STEP[next].title });
    } catch {
      toast({ tone: 'danger', title: 'This did not work', description: 'The order is as it was. Try again.' });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Stack gap={20}>
      <PageHeader
        before={<Breadcrumb items={[{ label: 'Orders', href: ordersHref }, { label: `#${order.id}` }]} />}
        title={
          <span className="ui-title-badge">
            Order #{order.id} <Badge tone={STATUS_TONES[order.status]}>{order.status}</Badge>
          </span>
        }
        note={`${formatDate(order.placed, true)}, ${formatTime(order.placed)}`}
        actions={
          <>
            {order.status === 'Refunded' ? null : (
              <Button variant="secondary" onClick={() => setAsking(true)} disabled={busy}>
                Refund
              </Button>
            )}
            {step ? (
              <Button variant="primary" loading={busy} onClick={() => void go(step.next)}>
                {step.label}
              </Button>
            ) : null}
          </>
        }
      />
      <div className="ui-main-aside">
        <Card level={2} title="Items" flush>
          <DataTable
            label="Items"
            rows={order.lines}
            rowKey={(line) => line.product.id}
            columns={[
              { key: 'name', header: 'Product', render: (line) => line.product.name },
              { key: 'price', header: 'Price', render: (line) => formatCurrency(line.product.price), align: 'end', optional: true },
              { key: 'count', header: 'Count', align: 'end' },
              { key: 'sum', header: 'Sum', render: (line) => formatCurrency(line.product.price * line.count), align: 'end' },
            ]}
          />
          <dl className="ui-sums">
            <div>
              <dt>Goods</dt>
              <dd>{formatCurrency(goodsOf(order))}</dd>
            </div>
            <div>
              <dt>Shipping</dt>
              <dd>{order.shipping ? formatCurrency(order.shipping) : 'Free'}</dd>
            </div>
            <div>
              <dt>Total</dt>
              <dd>{formatCurrency(orderTotal(order))}</dd>
            </div>
          </dl>
        </Card>
        <Stack gap={16}>
          <Card level={2} title="Progress">
            <Timeline label="Progress of the order" items={history(order)} />
          </Card>
          <Card level={2} title="Customer">
            <DescriptionList
              layout="stacked"
              items={[
                { term: 'Name', value: order.customer },
                { term: 'Email', value: <Link href={`mailto:${order.email}`}>{order.email}</Link> },
                {
                  term: 'Address',
                  value: order.address.map((line) => <div key={line}>{line}</div>),
                },
              ]}
            />
          </Card>
        </Stack>
      </div>
      <ConfirmDialog
        danger
        open={asking}
        onClose={() => setAsking(false)}
        onConfirm={async () => {
          await onStatus('Refunded');
          toast({ tone: 'positive', title: STEP.Refunded.title });
        }}
        title={`Pay back ${formatCurrency(orderTotal(order))}?`}
        confirmLabel="Pay back"
      >
        {order.customer} gets the whole amount. This cannot be taken back.
      </ConfirmDialog>
    </Stack>
  );
}
