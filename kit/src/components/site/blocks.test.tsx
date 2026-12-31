import { describe, expect, it } from 'vitest';
// @ts-expect-error Node builtins are available in the test runner; the kit's browser types do not declare them.
import { readFileSync } from 'node:fs';
// @ts-expect-error Node builtins are available in the test runner; the kit's browser types do not declare them.
import { dirname, resolve } from 'node:path';
// @ts-expect-error Node builtins are available in the test runner; the kit's browser types do not declare them.
import { fileURLToPath } from 'node:url';
import { render, screen, within } from '@testing-library/react';
import { BentoGrid, BentoTile } from './Bento';
import { ComparisonTable } from './Comparison';
import { ContactBlock } from './Contact';
import { DeviceFrame } from './DeviceFrame';
import { TeamGrid } from './Team';

const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(resolve(here, 'blocks.css'), 'utf8');
const rule = (selector: string) => {
  const start = css.indexOf(`${selector} {`);
  expect(start, selector).toBeGreaterThanOrEqual(0);
  const open = css.indexOf('{', start);
  const close = css.indexOf('}', open);
  return css.slice(open + 1, close);
};

describe('BentoGrid', () => {
  it('keeps tiles in reading order and marks their span, height and tint', () => {
    const { container } = render(
      <BentoGrid>
        <BentoTile title="One" />
        <BentoTile title="Two" span={2} tall />
        <BentoTile title="Three" tint={3} />
      </BentoGrid>,
    );
    expect(screen.getAllByRole('heading').map((heading) => heading.textContent)).toEqual(['One', 'Two', 'Three']);
    const tiles = container.querySelectorAll('.ui-bento-tile');
    expect(tiles[0]?.getAttribute('data-span')).toBe('1');
    expect(tiles[1]?.getAttribute('data-span')).toBe('2');
    expect(tiles[1]?.hasAttribute('data-tall')).toBe(true);
    expect(tiles[2]?.classList.contains('ui-backdrop')).toBe(true);
    expect(tiles[2]?.getAttribute('data-tint')).toBe('3');
    expect(tiles[2]?.hasAttribute('data-rounded')).toBe(false);
    expect(tiles[0]?.classList.contains('ui-surface')).toBe(true);
  });

  it('makes a tinted tile with a link a real link, not a div with href', () => {
    render(
      <BentoGrid>
        <BentoTile title="Tinted" tint={2} href="#x" />
      </BentoGrid>,
    );
    const link = screen.getByRole('link', { name: 'Tinted' });
    expect(link.tagName).toBe('A');
    expect(link.getAttribute('href')).toBe('#x');
    expect(link.classList.contains('ui-backdrop')).toBe(true);
  });

  it('turns a tile with a link into a link and respects the heading level', () => {
    render(
      <BentoGrid>
        <BentoTile title="Read more" href="#more" level={2} icon="spark" text="A line" media={<span>Picture</span>} />
      </BentoGrid>,
    );
    const link = screen.getByRole('link', { name: /Read more/ });
    expect(link.getAttribute('href')).toBe('#more');
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Read more');
    expect(screen.getByText('Picture')).toBeTruthy();
    expect(link.querySelector('.ui-tile')).toBeTruthy();
  });

  it('renders an empty grid without error', () => {
    const { container } = render(<BentoGrid>{null}</BentoGrid>);
    expect(container.querySelector('.ui-bento-grid')?.children).toHaveLength(0);
  });
});

describe('ComparisonTable', () => {
  const plans = [
    { name: 'Free', note: 'One person', action: <a href="#free">Start</a> },
    { name: 'Team', note: 'For a studio', featured: true, action: <a href="#team">Choose</a> },
    { name: 'Studio', note: 'For an office' },
  ];
  const groups = [
    {
      title: 'Workspace',
      rows: [
        { what: 'People', hint: 'How many', values: ['1', '10', 'Unlimited'] },
        { what: 'Inbox', values: [false, true, true] },
        { what: 'Onboarding', values: [true, false, ''] },
      ],
    },
  ];

  it('renders a table with column headers, row headers and groups', () => {
    render(<ComparisonTable label="What each plan has" plans={plans} groups={groups} />);
    const table = screen.getByRole('table', { name: 'What each plan has' });
    const columnHeaders = within(table).getAllByRole('columnheader');
    expect(columnHeaders.some((header) => header.textContent?.includes('Free'))).toBe(true);
    expect(columnHeaders.some((header) => header.textContent?.includes('Team'))).toBe(true);
    expect(within(table).getByText('Workspace')).toBeTruthy();
    expect(within(table).getByRole('rowheader', { name: /People/ })).toBeTruthy();
    expect(within(table).getByRole('link', { name: 'Start' }).getAttribute('href')).toBe('#free');
    expect(within(table).getByText('Featured')).toBeTruthy();
    expect(within(table).getAllByText('Featured')).toHaveLength(1);
  });

  it('names true, false and a missing value for assistive technology', () => {
    render(<ComparisonTable label="Plans" plans={plans} groups={groups} />);
    const table = screen.getByRole('table', { name: 'Plans' });
    expect(within(table).getAllByText('Included')).toHaveLength(3);
    expect(within(table).getAllByText('Not included')).toHaveLength(2);
    expect(within(table).getAllByText('Not stated')).toHaveLength(1);
    expect(within(table).getByText('Unlimited')).toBeTruthy();
  });

  it('marks the featured column on its header and every cell', () => {
    const { container } = render(<ComparisonTable label="Plans" plans={plans} groups={groups} />);
    const featuredHeaders = container.querySelectorAll('thead [data-featured]');
    expect(featuredHeaders).toHaveLength(1);
    expect(featuredHeaders[0]?.textContent).toContain('Team');
    expect(container.querySelectorAll('tbody td[data-featured]')).toHaveLength(3);
    expect(container.querySelectorAll('tbody td')).toHaveLength(9);
  });

  it('handles empty plans and groups, and repeats a group title without a key clash', () => {
    const { container } = render(<ComparisonTable label="Empty" plans={[]} groups={[]} />);
    const table = screen.getByRole('table', { name: 'Empty' });
    expect(within(table).queryAllByRole('rowheader')).toHaveLength(0);
    expect(within(table).queryAllByRole('link')).toHaveLength(0);
    expect(container.querySelectorAll('tbody')).toHaveLength(0);

    render(
      <ComparisonTable
        label="Repeated"
        plans={[{ name: 'One' }]}
        groups={[
          { title: 'Same', rows: [{ what: 'A', values: [true] }] },
          { title: 'Same', rows: [{ what: 'B', values: [false] }] },
        ]}
      />,
    );
    const repeated = screen.getByRole('table', { name: 'Repeated' });
    expect(within(repeated).getAllByText('Same')).toHaveLength(2);
    expect(within(repeated).getAllByRole('rowgroup')).toHaveLength(3);
  });
});

describe('TeamGrid', () => {
  it('is a list of people with an avatar each, links and the minimum width', () => {
    const { container } = render(
      <TeamGrid min={200} people={[{ name: 'Maya Lin', role: 'Design', text: 'Shapes the screens', href: '#maya' }, { name: 'Jonas Weber' }]} />,
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Maya Lin' }).getAttribute('href')).toBe('#maya');
    expect(screen.getByText('Design')).toBeTruthy();
    expect(screen.getByText('Shapes the screens')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Maya Lin' }).closest('span')).toBeNull();
    expect(container.querySelectorAll('.ui-avatar')).toHaveLength(2);
    const list = container.querySelector('.ui-team') as HTMLElement;
    expect(list.style.getPropertyValue('--_min')).toBe('calc(200 * var(--ui-unit))');
  });

  it('renders an empty list without error', () => {
    render(<TeamGrid people={[]} />);
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });
});

describe('ContactBlock', () => {
  const ways = [
    { icon: 'mail' as const, title: 'Email', text: 'hello@acme.example', href: 'mailto:hello@acme.example' },
    { icon: 'pin' as const, title: 'Visit', text: '12 Market Street' },
  ];

  it('puts the ways beside the form when children are given', () => {
    const { container } = render(
      <ContactBlock title="Say hello" note="We answer today" ways={ways}>
        <form aria-label="Message" />
      </ContactBlock>,
    );
    expect(screen.getByRole('heading', { name: 'Say hello' })).toBeTruthy();
    expect(screen.getByText('We answer today')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Email/ }).getAttribute('href')).toBe('mailto:hello@acme.example');
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByRole('form', { name: 'Message' })).toBeTruthy();
    expect(container.querySelector('.ui-contact-grid')?.hasAttribute('data-has-form')).toBe(true);
    expect(screen.getByRole('heading', { name: 'Email' }).closest('span')).toBeNull();
  });

  it('treats false or an empty child as no form', () => {
    for (const child of [false, '']) {
      const { container, unmount } = render(
        <ContactBlock title="No form" ways={ways}>
          {child}
        </ContactBlock>,
      );
      expect(container.querySelector('.ui-contact-grid')?.hasAttribute('data-has-form')).toBe(false);
      expect(container.querySelector('.ui-contact-form')).toBeNull();
      unmount();
    }
  });

  it('lets the ways take the width when there is no form', () => {
    const { container } = render(<ContactBlock title="Other ways" ways={ways} />);
    const grid = container.querySelector('.ui-contact-grid');
    expect(grid?.hasAttribute('data-has-form')).toBe(false);
    expect(grid?.querySelector('.ui-contact-form')).toBeNull();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('handles an empty list of ways', () => {
    render(<ContactBlock title="No ways yet" ways={[]} />);
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    expect(screen.getByRole('heading', { name: 'No ways yet' })).toBeTruthy();
  });
});

describe('DeviceFrame', () => {
  it('shows the content as a group named by the label, with decoration hidden', () => {
    const { container } = render(
      <DeviceFrame kind="phone" label="Acme on a phone">
        <p>Inside the screen</p>
      </DeviceFrame>,
    );
    expect(screen.getByRole('group', { name: 'Acme on a phone' })).toBeTruthy();
    const content = screen.getByText('Inside the screen');
    expect(content.closest('[aria-hidden="true"]')).toBeNull();
    const decoration = container.querySelector('.ui-device-speaker');
    expect(decoration?.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('.ui-device')?.getAttribute('data-kind')).toBe('phone');
  });

  it('draws a browser bar with the address, hidden from assistive technology', () => {
    const { container } = render(
      <DeviceFrame kind="browser" address="acme.example" label="Acme in a browser">
        <p>Page</p>
      </DeviceFrame>,
    );
    const bar = container.querySelector('.ui-device-bar');
    expect(bar?.getAttribute('aria-hidden')).toBe('true');
    expect(bar?.textContent).toContain('acme.example');
    expect(screen.getByText('Page').closest('[aria-hidden="true"]')).toBeNull();
    expect(container.querySelector('.ui-device-frame')?.getAttribute('data-variant')).toBe('card');
  });

  it('forms a tablet without a browser bar or speaker', () => {
    const { container } = render(
      <DeviceFrame kind="tablet">
        <p>Tablet screen</p>
      </DeviceFrame>,
    );
    expect(container.querySelector('.ui-device-bar')).toBeNull();
    expect(container.querySelector('.ui-device-speaker')).toBeNull();
    expect(container.querySelector('.ui-device-dot')?.getAttribute('aria-hidden')).toBe('true');
    expect(screen.queryByRole('group')).toBeNull();
    expect(screen.getByText('Tablet screen')).toBeTruthy();
  });
});

describe('blocks.css rules', () => {
  it('lays bento tiles out in three columns, then two, then one, and never pulls them out of order', () => {
    expect(rule('.ui-bento')).toContain('container-type: inline-size');
    expect(rule('.ui-bento-grid')).toContain('repeat(3, minmax(0, 1fr))');
    expect(rule('.ui-bento-tile')).toContain('border-radius: var(--radius-16)');
    expect(rule('.ui-bento-tile')).not.toContain('color: inherit');
    expect(css).not.toContain('grid-auto-flow: dense');
    const two = css.indexOf('@container (max-width: 60rem)');
    const one = css.indexOf('@container (max-width: 40rem)');
    expect(two).toBeGreaterThanOrEqual(0);
    expect(one).toBeGreaterThan(two);
    expect(css.slice(two, one)).toContain('repeat(2, minmax(0, 1fr))');
    const comparison = css.indexOf('/* ----- Comparison ----- */');
    expect(comparison).toBeGreaterThan(one);
    expect(css.slice(one, comparison)).toContain('grid-template-columns: minmax(0, 1fr)');
    const lightTint = rule('.ui-bento-tile.ui-backdrop:is([data-tint="1"], [data-tint="3"], [data-tint="4"], [data-tint="6"])');
    expect(lightTint).toContain('color: var(--ui-backdrop-ink)');
  });

  it('keeps the comparison first column sticky on an opaque surface and tints the featured column', () => {
    const sticky = rule('.ui-comparison .ui-table :is(thead th:first-child, tbody th[scope=row])');
    expect(sticky).toContain('position: sticky');
    expect(sticky).toContain('left: 0');
    expect(sticky).toContain('z-index: var(--layer-content)');
    expect(sticky).toContain('background: var(--ui-surface)');
    const scroll = rule('.ui-comparison .ui-table-scroll');
    expect(scroll).toContain('isolation: isolate');
    expect(scroll).toContain('border-radius: var(--radius-16)');
    expect(rule('.ui-comparison .ui-table [data-featured]')).toContain('var(--ui-accent-soft)');
    expect(css).toContain('tbody + tbody tr:first-child');
    expect(rule('.ui-comparison .ui-table tr.ui-comparison-group th')).not.toContain('border');
    expect(css).not.toContain('text-transform');
    expect(css).not.toContain('letter-spacing');
  });

  it('frames each device in its ratio without a border of its own or a collapsing container', () => {
    expect(rule('.ui-device')).not.toContain('container-type');
    expect(rule('.ui-device-screen')).toContain('overflow: hidden');
    expect(rule('.ui-device-screen')).not.toContain('auto');
    expect(css).toContain('aspect-ratio: 9 / 19.5');
    expect(css).toContain('aspect-ratio: 3 / 4');
    expect(css).toContain('aspect-ratio: 16 / 10');
    expect(rule('.ui-device[data-kind=browser] .ui-device-frame')).not.toContain('border:');
    const wide = css.indexOf('@container (min-width: 52rem)');
    const device = css.indexOf('/* ----- Device frame ----- */');
    expect(wide).toBeGreaterThanOrEqual(0);
    expect(device).toBeGreaterThan(wide);
    expect(css.slice(wide, device)).toContain('minmax(0, 1fr) minmax(0, 1fr)');
  });
});
