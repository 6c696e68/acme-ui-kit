import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Avatar, AvatarGroup } from './Avatar';
import { Badge, Counter } from './Badge';
import { Card, Delta, StatTile } from './Card';
import { DescriptionList, List, ListRow } from './List';

const LONG = 'Quarterly marketing and partnerships performance review 2026';

describe('Avatar', () => {
  it('shows initials without a picture, and a person without a name', () => {
    const { container } = render(
      <>
        <Avatar name="Nguyễn Thị Phương Thảo" />
        <Avatar name=" " />
      </>,
    );
    expect(screen.getByRole('img', { name: 'Nguyễn Thị Phương Thảo' }).textContent).toBe('NT');
    expect(screen.getByRole('img', { name: 'Unknown person' }).querySelector('svg')).toBeTruthy();
    expect(container.querySelector('[data-empty]')).toBeTruthy();
  });

  it('falls back to initials when the picture does not load', () => {
    const { container } = render(<Avatar name="Ada Byron" src="/missing.png" />);
    fireEvent.error(container.querySelector('img') as Element);
    expect(container.textContent).toBe('AB');
  });

  it('counts those left out of a group', () => {
    render(
      <AvatarGroup max={3} label="Team">
        {['Ann Lee', 'Bo Chen', 'Cy Young', 'Di Reyes', 'Ed Park'].map((name) => (
          <Avatar key={name} name={name} />
        ))}
      </AvatarGroup>,
    );
    const more = screen.getByRole('img', { name: '2 more' });
    expect(more.textContent).toBe('+2');
    expect(more.getAttribute('title')).toBe('Di Reyes, Ed Park');
  });
});

describe('figures', () => {
  it('shows no change as neutral, and turns the colour round for costs', () => {
    const { container } = render(
      <>
        <StatTile label="Orders" value="0" delta={0} />
        <Delta value={0.1} />
        <Delta value={0.1} invert />
      </>,
    );
    expect([...container.querySelectorAll('.ui-delta')].map((node) => node.getAttribute('data-tone'))).toEqual(['neutral', 'positive', 'danger']);
  });

  it('hides a counter at zero and caps a large one', () => {
    const { container } = render(
      <>
        <Counter value={0} />
        <Counter value={140} label="unread" />
      </>,
    );
    expect(container.textContent).toBe('99+ unread');
  });
});

describe('long text', () => {
  it('keeps the full text of a cut label in its title', () => {
    render(
      <>
        <Badge>{LONG}</Badge>
        <Card title={LONG} />
        <StatTile label={LONG} value="1" />
        <List>
          <ListRow title={LONG} />
        </List>
      </>,
    );
    expect(screen.getAllByTitle(LONG)).toHaveLength(4);
  });
});

describe('ListRow', () => {
  it('is pressed by its title and leaves the trailing control alone', () => {
    const open = vi.fn();
    const more = vi.fn();
    render(
      <List>
        <ListRow title="Invoice 12" onClick={open} trailing={<button onClick={more}>More</button>} />
      </List>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'More' }));
    expect(open).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Invoice 12' }));
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('shows a missing fact as a dash, and zero as zero', () => {
    render(<DescriptionList items={[{ term: 'Phone', value: '' }, { term: 'Orders', value: 0 }]} />);
    expect(screen.getAllByRole('definition').map((node) => node.textContent)).toEqual(['–', '0']);
  });
});
