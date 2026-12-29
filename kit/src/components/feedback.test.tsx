import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Alert, Banner } from './Alert';
import { EmptyState } from './EmptyState';
import { Meter, ProgressRing } from './Meter';
import { Progress } from './Progress';
import { Skeleton } from './Skeleton';

describe('Alert', () => {
  it('interrupts only for danger, and can be dismissed', () => {
    const onClose = vi.fn();
    render(
      <>
        <Alert tone="danger" title="Payment failed" />
        <Alert tone="positive" title="Saved" onClose={onClose} />
      </>,
    );
    expect(screen.getByRole('alert').textContent).toBe('Payment failed');
    expect(screen.getByRole('status').textContent).toBe('Saved');
    const dismiss = screen.getByRole('button', { name: 'Dismiss' });
    expect(dismiss.classList.contains('ui-button')).toBe(true);
    fireEvent.click(dismiss);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('dismisses a banner with an icon button', () => {
    const onClose = vi.fn();
    render(<Banner onClose={onClose}>Trial ends soon</Banner>);
    const dismiss = screen.getByRole('button', { name: 'Dismiss' });
    expect(dismiss.classList.contains('ui-button')).toBe(true);
    fireEvent.click(dismiss);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('Progress', () => {
  it('stops at its maximum and has no value while the length is unknown', () => {
    render(
      <>
        <Progress label="Sent" value={140} max={100} />
        <Progress label="Working" />
      </>,
    );
    expect(screen.getByRole('progressbar', { name: 'Sent' }).getAttribute('aria-valuenow')).toBe('100');
    expect(screen.getByRole('progressbar', { name: 'Working' }).hasAttribute('aria-valuenow')).toBe(false);
  });

  it('sizes the ring in rem, so it grows with its text', () => {
    render(<ProgressRing label="Seats" value={3} max={4} size={80} />);
    const ring = screen.getByRole('progressbar', { name: 'Seats' });
    expect([ring.style.width, ring.style.height]).toEqual(['5rem', '5rem']);
    expect(ring.querySelector('svg')?.getAttribute('width')).toBe('100%');
  });

  it('survives a maximum of zero', () => {
    render(<ProgressRing label="Seats" value={3} max={0} />);
    expect(screen.getByRole('progressbar', { name: 'Seats' }).textContent).toBe('0%');
  });
});

describe('Meter', () => {
  it('warns as it fills up', () => {
    const { container } = render(
      <>
        <Meter label="A" value={10} />
        <Meter label="B" value={85} />
        <Meter label="C" value={99} />
      </>,
    );
    expect([...container.querySelectorAll('.ui-progress')].map((node) => node.getAttribute('data-tone'))).toEqual(['accent', 'warning', 'danger']);
  });
});

describe('EmptyState', () => {
  it('shows what to do', () => {
    render(<EmptyState title="No orders yet" action={<button>Create order</button>} />);
    expect(screen.getByRole('button', { name: 'Create order' })).toBeTruthy();
  });
});

describe('Skeleton', () => {
  const sizeOf = (element: ReturnType<typeof Skeleton>) => {
    const { style } = render(element).container.firstElementChild as HTMLElement;
    return [style.width, style.height];
  };

  it('writes a number height in units and a string as it is', () => {
    expect(sizeOf(<Skeleton variant="block" height={80} />)).toEqual(['', 'calc(80 * var(--ui-unit))']);
    expect(sizeOf(<Skeleton variant="block" height="5rem" />)).toEqual(['', '5rem']);
  });

  it('writes a number width of a block and of lines in units', () => {
    const width = 'calc(120 * var(--ui-unit))';
    expect(sizeOf(<Skeleton variant="block" width={120} />)).toEqual([width, '']);
    expect(sizeOf(<Skeleton lines={3} width={120} />)).toEqual([width, '']);
    expect(sizeOf(<Skeleton lines={3} width="60%" />)).toEqual(['60%', '']);
  });

  it('keeps a circle round', () => {
    const side = 'calc(40 * var(--ui-unit))';
    expect(sizeOf(<Skeleton variant="circle" width={40} />)).toEqual([side, side]);
    expect(sizeOf(<Skeleton variant="circle" height={40} />)).toEqual([side, side]);
  });
});
