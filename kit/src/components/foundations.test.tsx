import { useEffect } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Button, ButtonGroup, IconButton } from './Button';
import { Icon, type IconName } from './Icon';
import { Link, Text } from './Primitives';
import { ThemeProvider, useTheme } from './Theme';

describe('Icon', () => {
  it('is decoration unless it has a label', () => {
    const { container, rerender } = render(<Icon name="check" />);
    const svg = container.querySelector('svg') as SVGSVGElement;
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.querySelector('path')).not.toBeNull();
    rerender(<Icon name="check" label="Done" />);
    expect(screen.getByRole('img', { name: 'Done' })).toBeTruthy();
  });

  it('draws nothing for an unknown name', () => {
    const { container } = render(<Icon name={'no-such-icon' as IconName} />);
    expect(container.querySelector('svg')).toBeNull();
  });
});

describe('Text', () => {
  it('puts the full text in the title when it truncates', () => {
    const long = 'A very long label that will not fit in the space it was given at all';
    render(<Text truncate>{long}</Text>);
    expect(screen.getByText(long).getAttribute('title')).toBe(long);
  });
});

describe('Link', () => {
  it('is a button without an address when it has onClick', () => {
    const onClick = vi.fn();
    render(<Link onClick={onClick}>Open</Link>);
    const button = screen.getByRole('button', { name: 'Open' });
    expect(button.getAttribute('type')).toBe('button');
    expect(button.classList.contains('ui-link')).toBe(true);
    expect(screen.queryByRole('link')).toBeNull();
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('is underlined only where it is asked for', () => {
    render(
      <>
        <Link href="#terms" underline>
          Terms
        </Link>
        <Link href="#all">All orders</Link>
      </>,
    );
    expect(screen.getByRole('link', { name: 'Terms' }).hasAttribute('data-underline')).toBe(true);
    expect(screen.getByRole('link', { name: 'All orders' }).hasAttribute('data-underline')).toBe(false);
  });
});

describe('ThemeProvider', () => {
  function Probe() {
    const { theme, setTheme, accent, setAccent } = useTheme();
    return (
      <>
        <button onClick={() => setTheme('dark')}>dark</button>
        <button onClick={() => setAccent('violet')}>violet</button>
        <output>{`${theme}/${accent}`}</output>
      </>
    );
  }

  it('writes the theme and accent on the root element and remembers them', () => {
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    act(() => screen.getByText('dark').click());
    act(() => screen.getByText('violet').click());
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.documentElement.getAttribute('data-accent')).toBe('violet');
    expect(localStorage.getItem('ui-theme')).toBe('dark');
    expect(screen.getByRole('status').textContent).toBe('dark/violet');
  });

  it('has written the new theme before a child reads it in its effect', () => {
    const seen: Array<string | null> = [];
    function Reader() {
      const { theme, accent, setTheme, setAccent } = useTheme();
      useEffect(() => {
        const root = document.documentElement;
        seen.push(`${root.getAttribute('data-theme')}/${root.getAttribute('data-accent')}`);
      }, [theme, accent]);
      return <button onClick={() => { setTheme('dark'); setAccent('violet'); }}>switch</button>;
    }
    render(
      <ThemeProvider>
        <Reader />
      </ThemeProvider>,
    );
    act(() => screen.getByText('switch').click());
    expect(seen.at(-1)).toBe('dark/violet');
  });

  it('starts from the stored choice and ignores an unknown accent', () => {
    localStorage.setItem('ui-theme', 'dark');
    localStorage.setItem('ui-accent', 'neon');
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByRole('status').textContent).toBe('dark/blue');
  });

  it('tells you when the provider is missing', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow(/ThemeProvider/);
    quiet.mockRestore();
  });
});

describe('Button', () => {
  it('ignores presses and says it is busy while loading', () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Save
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Save' });
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
    expect(button.getAttribute('aria-busy')).toBe('true');
  });

  it('keeps icon, label and iconEnd in place while loading', () => {
    const { container, rerender } = render(
      <Button icon="plus" iconEnd="arrow-right" loading>
        Save
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button.querySelector('.ui-button-label')?.textContent).toBe('Save');
    expect(button.querySelectorAll('.ui-icon')).toHaveLength(2);
    expect(button.querySelectorAll('.ui-spinner')).toHaveLength(1);

    rerender(
      <Button icon="plus" iconEnd="arrow-right">
        Save
      </Button>,
    );
    expect(container.querySelectorAll('.ui-spinner')).toHaveLength(0);
    expect(container.querySelectorAll('.ui-icon')).toHaveLength(2);
  });

  it('reports a press when it is enabled', () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('is a link with an address, and a disabled link goes nowhere', () => {
    const onClick = vi.fn();
    const { rerender } = render(<Button href="/plans">Plans</Button>);
    expect(screen.getByRole('link', { name: 'Plans' }).getAttribute('href')).toBe('/plans');
    rerender(
      <Button href="/plans" disabled onClick={onClick}>
        Plans
      </Button>,
    );
    const link = screen.getByRole('link', { name: 'Plans' });
    expect(link.hasAttribute('href')).toBe(false);
    expect(link.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(link);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('names an icon button by its label', () => {
    render(<IconButton icon="trash" label="Delete invoice" />);
    expect(screen.getByRole('button', { name: 'Delete invoice' })).toBeTruthy();
  });

  it('groups buttons under a label', () => {
    render(
      <ButtonGroup label="View" attached>
        <Button>List</Button>
        <Button>Grid</Button>
      </ButtonGroup>,
    );
    expect(screen.getByRole('group', { name: 'View' }).children).toHaveLength(2);
  });
});
