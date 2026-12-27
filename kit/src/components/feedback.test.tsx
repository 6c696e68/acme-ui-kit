import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Alert } from './Alert';
import { EmptyState } from './EmptyState';
import { Meter, ProgressRing } from './Meter';
import { Progress } from './Progress';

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
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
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
