import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Accordion } from './Accordion';
import { Breadcrumb } from './Breadcrumb';
import { Pagination, pageRange } from './Pagination';
import { Steps } from './Steps';
import { Tabs } from './Tabs';

describe('pageRange', () => {
  it('draws the ends and the neighbours', () => {
    expect(pageRange(1, 20, 1)).toEqual([1, 2, 3, '…', 20]);
    expect(pageRange(10, 20, 1)).toEqual([1, '…', 9, 10, 11, '…', 20]);
    expect(pageRange(20, 20, 1)).toEqual([1, '…', 18, 19, 20]);
    expect(pageRange(1, 1, 1)).toEqual([1]);
    expect(pageRange(1, 0, 1)).toEqual([]);
  });

  it('never lets a gap stand for one page', () => {
    expect(pageRange(4, 20, 1)).toEqual([1, 2, 3, 4, 5, '…', 20]);
    expect(pageRange(17, 20, 1)).toEqual([1, '…', 16, 17, 18, 19, 20]);
    expect(pageRange(2, 4, 1)).toEqual([1, 2, 3, 4]);
  });
});

describe('Pagination', () => {
  it('stops at the ends and does not report the page it is on', () => {
    const onChange = vi.fn();
    render(<Pagination page={1} pageCount={3} onChange={onChange} />);
    expect((screen.getByRole('button', { name: 'Previous page' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Page 1' }));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onChange).toHaveBeenCalledWith(2);
  });
});

describe('Tabs', () => {
  it('moves and selects with the arrows, skips a disabled tab and names its panel', () => {
    render(
      <Tabs
        label="Order"
        items={[
          { value: 'items', label: 'Items', content: 'Three items' },
          { value: 'notes', label: 'Notes', disabled: true, content: 'None' },
          { value: 'history', label: 'History', content: 'Paid today' },
        ]}
      />,
    );
    const first = screen.getByRole('tab', { name: 'Items' });
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    const last = screen.getByRole('tab', { name: 'History' });
    expect(document.activeElement).toBe(last);
    expect(last.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel', { name: 'History' }).textContent).toBe('Paid today');
    fireEvent.keyDown(last, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(first);
  });

  it('puts the tab list in a bar and keeps the role, name and keys in a box', () => {
    render(
      <Tabs
        variant="box"
        label="View"
        items={[
          { value: 'list', label: 'List', content: 'Rows' },
          { value: 'grid', label: 'Grid', content: 'Cards' },
        ]}
      />,
    );
    const tablist = screen.getByRole('tablist', { name: 'View' });
    expect(tablist.parentElement?.classList.contains('ui-tabs-bar')).toBe(true);
    const list = screen.getByRole('tab', { name: 'List' });
    list.focus();
    fireEvent.keyDown(list, { key: 'ArrowRight' });
    const grid = screen.getByRole('tab', { name: 'Grid' });
    expect(document.activeElement).toBe(grid);
    expect(grid.getAttribute('aria-selected')).toBe('true');
  });

  it('reveals the focused tab even when a controlled value does not change', () => {
    render(
      <Tabs
        label="Locked"
        value="one"
        items={[
          { value: 'one', label: 'One', content: 'First' },
          { value: 'two', label: 'Two', content: 'Second' },
        ]}
      />,
    );
    const list = screen.getByRole('tablist', { name: 'Locked' });
    const one = screen.getByRole('tab', { name: 'One' });
    const two = screen.getByRole('tab', { name: 'Two' });
    const scrollTo = vi.fn();
    Object.defineProperties(list, {
      clientWidth: { value: 100, configurable: true },
      scrollWidth: { value: 300, configurable: true },
      scrollLeft: { value: 0, configurable: true, writable: true },
      scrollTo: { value: scrollTo, configurable: true },
    });
    Object.defineProperties(two, {
      offsetLeft: { value: 150, configurable: true },
      offsetWidth: { value: 50, configurable: true },
    });
    one.focus();
    fireEvent.keyDown(one, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(two);
    expect(one.getAttribute('aria-selected')).toBe('true');
    expect(scrollTo).toHaveBeenCalledWith({ left: 124, behavior: 'smooth' });
  });
});

describe('Accordion', () => {
  const items = [
    { value: 'a', title: 'First', content: 'One' },
    { value: 'b', title: 'Second', content: 'Two' },
  ];
  const state = () => screen.getAllByRole('button').map((node) => node.getAttribute('aria-expanded'));

  it('closes the open item when only one may be open', () => {
    render(<Accordion single items={items} defaultValue={['a']} />);
    fireEvent.click(screen.getByRole('button', { name: 'Second' }));
    expect(state()).toEqual(['false', 'true']);
    fireEvent.click(screen.getByRole('button', { name: 'Second' }));
    expect(state()).toEqual(['false', 'false']);
  });

  it('keeps several open otherwise', () => {
    render(<Accordion items={items} defaultValue={['a']} />);
    fireEvent.click(screen.getByRole('button', { name: 'Second' }));
    expect(state()).toEqual(['true', 'true']);
  });
});

describe('Breadcrumb and Steps', () => {
  it('makes a crumb without an address a button when it has onClick', () => {
    const onSelect = vi.fn();
    render(<Breadcrumb items={[{ label: 'Files', onClick: onSelect }, { label: 'Pictures', onClick: onSelect }]} />);
    const button = screen.getByRole('button', { name: 'Files' });
    expect(button.getAttribute('type')).toBe('button');
    expect(button.classList.contains('ui-crumb')).toBe(true);
    fireEvent.click(button);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Pictures').getAttribute('aria-current')).toBe('page');
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('mark where someone is', () => {
    const onSelect = vi.fn();
    render(
      <>
        <Breadcrumb items={[{ label: 'Orders', href: '#/orders' }, { label: '10482', href: '#/orders/10482' }]} />
        <Steps items={[{ label: 'Account' }, { label: 'Team' }, { label: 'Billing' }]} current={1} onSelect={onSelect} />
      </>,
    );
    expect(screen.getByText('10482').getAttribute('aria-current')).toBe('page');
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getAllByRole('listitem').find((node) => node.getAttribute('aria-current') === 'step')?.textContent).toContain('Team');
    fireEvent.click(screen.getByRole('button', { name: 'Account' }));
    expect(onSelect).toHaveBeenCalledWith(0);
  });
});
