import { useState, type ReactNode } from 'react';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { profile } from '../../demo/account';
import { members, orders, TODAY } from '../../demo/data';
import { saveText } from '../../lib/csv';
import { AppFrame } from '../../templates/AppFrame';
import { Dashboard } from '../../templates/Dashboard';
import { OrderDetail } from '../../templates/OrderDetail';
import { Orders } from '../../templates/Orders';
import { Reports } from '../../templates/Reports';
import { STATUSES, type Order, type OrderStatus } from '../../templates/shop';
import { Users } from '../../templates/Users';
import { APP_NAV } from '../demoNav';
import { routeHref, useRouteQuery } from '../router';

/* The admin pages on one invented shop. What is changed stays until the page is loaded again. */

const wait = (time = 700) => new Promise<void>((resolve) => setTimeout(resolve, time));
const ordersHref = routeHref('/templates/orders');
const orderHref = (id: string): string => routeHref(`/templates/order?id=${id}`);
const statusHref = (status: OrderStatus): string => routeHref(`/templates/orders?status=${status}`);

let kept: Order[] = orders;

function useOrders() {
  const [list, setList] = useState(kept);
  const mark = (ids: string[], status: OrderStatus) => {
    kept = kept.map((order) => (ids.includes(order.id) ? { ...order, status } : order));
    setList(kept);
  };
  return { list, mark };
}

function Frame({ current, title, children }: { current: string; title: string; children: ReactNode }) {
  return (
    <AppFrame nav={APP_NAV} current={current} title={title} person={profile.name}>
      {children}
    </AppFrame>
  );
}

export function DashboardDemo() {
  const { list } = useOrders();
  return (
    <Frame current="dashboard" title="Overview">
      <Dashboard orders={list} today={TODAY} name={profile.name} ordersHref={ordersHref} statusHref={statusHref} orderHref={orderHref} />
    </Frame>
  );
}

export function ReportsDemo() {
  const { list } = useOrders();
  return (
    <Frame current="reports" title="Reports">
      <Reports orders={list} today={TODAY} onExport={saveText} />
    </Frame>
  );
}

export function OrdersDemo() {
  const { list, mark } = useOrders();
  const wanted = useRouteQuery('status');
  const status = STATUSES.find((entry) => entry === wanted) ?? 'All';
  return (
    <Frame current="orders" title="Orders">
      <Orders key={status} defaultStatus={status} orders={list} orderHref={orderHref} onStatus={mark} />
    </Frame>
  );
}

export function OrderDemo() {
  const { list, mark } = useOrders();
  const id = useRouteQuery('id');
  const order = id === null ? list[0] : list.find((entry) => entry.id === id);
  return (
    <Frame current="orders" title="Orders">
      {order ? (
        <OrderDetail
          key={order.id}
          order={order}
          ordersHref={ordersHref}
          onStatus={async (status) => {
            await wait();
            mark([order.id], status);
          }}
        />
      ) : (
        <EmptyState icon="search" title="There is no such order" action={<Button href={ordersHref}>All orders</Button>} />
      )}
    </Frame>
  );
}

export function PeopleDemo() {
  return (
    <Frame current="people" title="People">
      <Users
        members={members}
        onInvite={async ({ email, role }) => {
          await wait();
          return { member: { id: email, name: email.split('@')[0] as string, email, role, state: 'invited', seen: null } };
        }}
        onChange={() => wait(300)}
        onRemove={() => wait()}
      />
    </Frame>
  );
}
