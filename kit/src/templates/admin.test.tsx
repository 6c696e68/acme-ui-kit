import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { ToastProvider } from '../components/Toast';
import { members, orders, products, TODAY } from '../demo/data';
import { toCsv } from '../lib/csv';
import { addDays } from '../lib/dates';
import { formatCurrency, formatNumber } from '../lib/format';
import { Dashboard } from './Dashboard';
import { OrderDetail } from './OrderDetail';
import { Orders } from './Orders';
import { Reports } from './Reports';
import { categorySum, changeFrom, goodsSum, orderTotal, placedIn, revenueOf, salesByProduct, shippingSum, spansOf, type Order, type OrderStatus } from './shop';
import { Users, type InviteValues, type Member } from './Users';

const last30 = orders.filter((order) => order.placed >= addDays(TODAY, -29));

describe('shop sums', () => {
  it('are whole cents and agree with each other', () => {
    expect(orders.every((order) => Number.isInteger(orderTotal(order)))).toBe(true);
    expect(goodsSum(last30) + shippingSum(last30)).toBe(revenueOf(last30));
    expect(salesByProduct(last30).reduce((sum, entry) => sum + entry.revenue, 0)).toBe(goodsSum(last30));
    const categories = [...new Set(products.map((product) => product.category))];
    expect(categories.reduce((sum, category) => sum + categorySum(last30, category), 0)).toBe(goodsSum(last30));
  });

  it('leave refunded orders out', () => {
    const [first] = orders as [Order];
    expect(revenueOf([{ ...first, status: 'Refunded' }])).toBe(0);
    expect(salesByProduct([{ ...first, status: 'Refunded' }])).toEqual([]);
  });

  it('spans cover each day once, by week when the period is long', () => {
    const first = addDays(TODAY, -44);
    const weeks = spansOf(first, TODAY);
    expect(weeks).toHaveLength(7);
    expect(weeks.reduce((sum, span) => sum + placedIn(orders, span.first, span.last).length, 0)).toBe(placedIn(orders, first, TODAY).length);
    expect(spansOf(addDays(TODAY, -29), TODAY)).toHaveLength(30);
    expect(spansOf(TODAY, TODAY)).toHaveLength(1);
  });

  it('has no change to tell when there was nothing before', () => {
    expect(changeFrom(0, 500)).toBeUndefined();
    expect(changeFrom(200, 300)).toBe(0.5);
  });
});

describe('toCsv', () => {
  it('quotes what needs it and disarms formulas', () => {
    expect(toCsv([['Name', 'Sum'], ['Tea, "green"', 12], ['=1+1', -3]])).toBe('Name,Sum\r\n"Tea, ""green""",12\r\n\'=1+1,-3');
  });
});

describe('Dashboard', () => {
  it('shows the sums of the data, and those of the shorter period', () => {
    render(<Dashboard orders={orders} today={TODAY} name="Maya Lindqvist" ordersHref="#o" statusHref={(status) => `#${status}`} orderHref={(id) => `#${id}`} />);
    expect(screen.getByText(formatCurrency(revenueOf(last30)))).toBeTruthy();
    expect(screen.getAllByText(formatNumber(last30.length)).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('radio', { name: '7 days' }));
    expect(screen.getByText(formatCurrency(revenueOf(orders.filter((order) => order.placed >= addDays(TODAY, -6)))))).toBeTruthy();
  });

  it('keeps the four KPI tiles in order inside one group', () => {
    const { container } = render(<Dashboard orders={orders} today={TODAY} name="Maya Lindqvist" ordersHref="#o" statusHref={() => '#'} orderHref={() => '#'} />);
    const group = container.querySelector('.ui-kpis');
    expect(group).not.toBeNull();
    const tiles = [...(group as HTMLElement).querySelectorAll('.ui-stat')];
    expect(tiles.map((tile) => tile.querySelector('.ui-stat-label')?.textContent)).toEqual(['Revenue', 'Orders', 'Average order', 'Refunded']);
    expect((group as HTMLElement).querySelector('.ui-grid')?.children).toHaveLength(4);
  });

  it('stands an empty shop', () => {
    render(<Dashboard orders={[]} today={TODAY} name="Maya" ordersHref="#o" statusHref={() => '#'} orderHref={() => '#'} />);
    expect(screen.getByText('Nothing sold yet')).toBeTruthy();
    expect(screen.getByText('All done')).toBeTruthy();
    expect(screen.getByText('No orders yet')).toBeTruthy();
  });
});

describe('Orders', () => {
  const Page = ({ onStatus }: { onStatus?: (ids: string[], status: OrderStatus) => void }) => {
    const [list, setList] = useState(orders);
    return (
      <Orders
        orders={list}
        orderHref={(id) => `#${id}`}
        onStatus={(ids, status) => {
          onStatus?.(ids, status);
          setList(list.map((order) => (ids.includes(order.id) ? { ...order, status } : order)));
        }}
      />
    );
  };
  const count = (status: OrderStatus) => orders.filter((order) => order.status === status).length;
  const all = `${orders.length} of ${orders.length}`;

  it('narrows the rows and the count by status', () => {
    render(<Page />);
    expect(screen.getByText(all)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Packing' }));
    expect(screen.getByText(`${count('Packing')} of ${orders.length}`)).toBeTruthy();
    const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(Math.min(10, count('Packing')));
    expect(rows.every((row) => within(row).queryByText('Packing'))).toBe(true);
  });

  it('says when nothing fits, and clears the filters', () => {
    render(<Page />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzz' } });
    expect(screen.getByText('No order fits')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear the filters' }));
    expect(screen.getByText(all)).toBeTruthy();
  });

  it('finds an order by its number with the hash, and a name without its accent', () => {
    render(<Page />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: `#${orders[0]?.id}` } });
    expect(screen.getByText(`1 of ${orders.length}`)).toBeTruthy();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'tomas' } });
    expect(screen.queryByText('No order fits')).toBeNull();
  });

  it('counts the ticked rows, leaves out those a filter hides, and marks the rest', () => {
    const onStatus = vi.fn();
    render(<Page onStatus={onStatus} />);
    const box = (index: number) => within(screen.getByRole('table')).getByRole('checkbox', { name: new RegExp(`order ${orders[index]?.id}`) });
    fireEvent.click(box(0));
    fireEvent.click(box(1));
    expect(screen.getByText('2 selected')).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Delivered' }));
    expect(screen.queryByText('2 selected')).toBeNull();
    fireEvent.click(screen.getByRole('radio', { name: 'All' }));
    expect(screen.getByText('2 selected')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Mark as' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sent' }));
    expect(onStatus).toHaveBeenCalledWith([orders[0]?.id, orders[1]?.id], 'Sent');
    expect(screen.queryByText('2 selected')).toBeNull();
  });
});

describe('OrderDetail', () => {
  const order = orders.find((entry) => entry.status === 'Packing') as Order;

  it('shows its heading when there is no order yet', () => {
    expect(() => render(<OrderDetail ordersHref="#o" />)).not.toThrow();
    expect(screen.getByRole('heading', { name: 'Order' })).toBeTruthy();
  });

  it('shows sums that add up and moves the order on', async () => {
    const onStatus = vi.fn();
    render(<OrderDetail order={order} ordersHref="#o" onStatus={onStatus} />, { wrapper: ToastProvider });
    expect(screen.getByText('Total').nextSibling?.textContent).toBe(formatCurrency(orderTotal(order)));
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Mark as sent' })));
    expect(onStatus).toHaveBeenCalledWith('Sent');
  });

  it('asks before it pays back', async () => {
    const onStatus = vi.fn();
    render(<OrderDetail order={order} ordersHref="#o" onStatus={onStatus} />, { wrapper: ToastProvider });
    fireEvent.click(screen.getByRole('button', { name: 'Refund' }));
    expect(onStatus).not.toHaveBeenCalled();
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Pay back' })));
    expect(onStatus).toHaveBeenCalledWith('Refunded');
  });
});

describe('Reports', () => {
  it('exports what the table shows', () => {
    const onExport = vi.fn();
    render(<Reports orders={orders} today={TODAY} onExport={onExport} />);
    fireEvent.click(screen.getByRole('button', { name: 'Export' }));
    const lines = (onExport.mock.calls[0]?.[1] as string).split('\r\n');
    expect(lines).toHaveLength(salesByProduct(last30).length + 1);
  });

  it('says so when a period has no sales', () => {
    render(<Reports orders={[]} today={TODAY} onExport={() => undefined} />);
    expect(screen.getByText('No sales in this period')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Export' }).hasAttribute('disabled')).toBe(true);
  });
});

describe('Users', () => {
  const page = (own: Partial<Parameters<typeof Users>[0]> = {}) =>
    render(<Users members={members} onInvite={async ({ email, role }) => ({ member: { id: email, name: 'New One', email, role, state: 'invited', seen: null } })} onChange={async () => undefined} onRemove={async () => undefined} {...own} />, { wrapper: ToastProvider });

  it('refuses somebody who is here and invites somebody new', async () => {
    page();
    fireEvent.click(screen.getByRole('button', { name: 'Invite' }));
    const email = screen.getByLabelText('Email');
    fireEvent.change(email, { target: { value: 'JONAS@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send the invitation' }));
    expect(screen.getByText('This person is already here.')).toBeTruthy();
    fireEvent.change(email, { target: { value: 'new@example.com' } });
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Send the invitation' })));
    expect(screen.getByText('New One')).toBeTruthy();
    expect(screen.getByText(`${members.length + 1} of ${members.length + 1}`)).toBeTruthy();
  });

  it('keeps the owner from being removed, and a role as it was when the change fails', async () => {
    page({ onChange: () => Promise.reject(new Error('no')) });
    expect(screen.queryByRole('button', { name: 'More for Maya Lindqvist' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'More for Jonas Weber' }));
    await act(async () => void fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Guest' })));
    expect(screen.getByText('This did not work')).toBeTruthy();
    expect(within(screen.getByText('Jonas Weber').closest('tr') as HTMLElement).getByText('Admin')).toBeTruthy();
  });

  it('removes after a question', async () => {
    page();
    fireEvent.click(screen.getByRole('button', { name: 'More for Tom Baker' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Remove' }));
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Remove' })));
    expect(screen.queryByText('tom@example.com')).toBeNull();
  });

  it('cuts the name and the email with an ellipsis and keeps the full text as title', () => {
    page();
    const first = members[0] as Member;
    for (const text of [first.name, first.email]) {
      const node = screen.getByText(text);
      expect(node.hasAttribute('data-truncate')).toBe(true);
      expect(node.getAttribute('title')).toBe(text);
    }
  });
});

describe('page states', () => {
  const ordersProps = { orderHref: (id: string) => `#${id}`, onStatus: () => undefined };
  const dashboardProps = { today: TODAY, name: 'Maya Lindqvist', ordersHref: '#o', statusHref: () => '#', orderHref: () => '#' };
  const usersProps = {
    onInvite: async ({ email, role }: InviteValues) => ({ member: { id: email, name: 'New One', email, role, state: 'invited' as const, seen: null } }),
    onChange: async () => undefined,
    onRemove: async () => undefined,
  };

  it('shows the loading state on every admin page', () => {
    const users = render(<Users members={members} {...usersProps} loading />, { wrapper: ToastProvider });
    expect(screen.getByRole('status').textContent).toBe('Loading');
    expect(screen.queryByText((members[0] as Member).email)).toBeNull();
    users.unmount();

    const dashboard = render(<Dashboard orders={orders} {...dashboardProps} loading />);
    expect(screen.getByRole('status').textContent).toBe('Loading');
    expect(screen.queryByText('Latest orders')).toBeNull();
    dashboard.unmount();

    const reports = render(<Reports orders={orders} today={TODAY} onExport={() => undefined} loading />);
    expect(screen.getByRole('status').textContent).toBe('Loading');
    expect(screen.queryByRole('button', { name: 'Export' })).toBeNull();
    reports.unmount();

    const detail = render(<OrderDetail loading ordersHref="#o" onStatus={() => undefined} />, { wrapper: ToastProvider });
    expect(screen.getByRole('status').textContent).toBe('Loading');
    expect(screen.queryByText('Total')).toBeNull();
    detail.unmount();

    render(<Orders orders={orders} {...ordersProps} loading />);
    expect(screen.getByRole('status').textContent).toBe('Loading');
    expect(screen.getByRole('table').getAttribute('aria-busy')).toBe('true');
    expect(screen.queryByText((orders[0] as Order).customer)).toBeNull();
  });

  it('shows the error and retries on every admin page', () => {
    const onRetry = vi.fn();
    const users = render(<Users members={members} {...usersProps} error="The people did not load." onRetry={onRetry} />, { wrapper: ToastProvider });
    expect(screen.getByRole('alert').textContent).toContain('The people did not load.');
    expect(screen.getByRole('alert').textContent).toContain('This page did not load');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    users.unmount();

    const dashboard = render(<Dashboard orders={orders} {...dashboardProps} error="The shop did not load." onRetry={onRetry} />);
    expect(screen.getByRole('alert').textContent).toContain('The shop did not load.');
    expect(screen.getByRole('alert').textContent).toContain('This page did not load');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    dashboard.unmount();

    const reports = render(<Reports orders={orders} today={TODAY} onExport={() => undefined} error="The report did not load." onRetry={onRetry} />);
    expect(screen.getByRole('alert').textContent).toContain('The report did not load.');
    expect(screen.getByRole('alert').textContent).toContain('This page did not load');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    reports.unmount();

    const detail = render(<OrderDetail ordersHref="#o" onStatus={() => undefined} error="The order did not load." onRetry={onRetry} />, { wrapper: ToastProvider });
    expect(screen.getByRole('alert').textContent).toContain('The order did not load.');
    expect(screen.getByRole('alert').textContent).toContain('This page did not load');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    detail.unmount();

    render(<Orders orders={orders} {...ordersProps} error="The orders did not load." onRetry={onRetry} />);
    expect(screen.getByRole('alert').textContent).toContain('The orders did not load.');
    expect(screen.getByRole('alert').textContent).toContain('This list did not load');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(5);
  });

  it('fills Users with the members that arrive after loading', () => {
    const { rerender } = render(<Users members={[]} {...usersProps} loading />, { wrapper: ToastProvider });
    expect(screen.getByRole('status').textContent).toBe('Loading');
    rerender(<Users members={members} {...usersProps} />);
    expect(screen.getByText((members[0] as Member).email)).toBeTruthy();
  });

  it('shows nothing that was loaded when there is an error as well as loading', () => {
    render(<Reports orders={orders} today={TODAY} onExport={() => undefined} loading error="Still broken." />);
    expect(screen.getByRole('alert').textContent).toContain('Still broken.');
    expect(screen.queryByRole('status')).toBeNull();
  });
});
