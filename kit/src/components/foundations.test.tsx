import { useEffect, useRef, type CSSProperties } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Button, ButtonGroup, IconButton } from './Button';
import { Icon, type IconName } from './Icon';
import { Grid, Link, Stack, Surface, Text } from './Primitives';
import { ThemeProvider, useTheme, type Accent, type ScaleName, type ScreenName, type ThemeProviderProps } from './Theme';
import { Portal } from './Portal';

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

describe('Stack, Grid and Surface', () => {
  const styleOf = (ui: Parameters<typeof render>[0]) => (render(ui).container.firstElementChild as HTMLElement).getAttribute('style') ?? '';
  const units = (n: number) => `calc(${n} * var(--ui-unit))`;

  it('takes a number as px that grows with the unit', () => {
    expect(styleOf(<Stack />)).toBe(`gap: ${units(12)};`);
    expect(styleOf(<Stack gap={0} />)).toBe(`gap: ${units(0)};`);
    expect(styleOf(<Grid />)).toBe(`--_min: ${units(240)}; gap: ${units(16)};`);
    expect(styleOf(<Surface padding={20} />)).toBe(`padding: ${units(20)};`);
    expect(styleOf(<Surface />)).toBe('');
  });

  it('takes a string as written', () => {
    expect(styleOf(<Stack gap="2em" />)).toBe('gap: 2em;');
    expect(styleOf(<Grid min="20ch" gap="1rem" />)).toBe('--_min: 20ch; gap: 1rem;');
    expect(styleOf(<Surface padding="4px 8px" />)).toBe('padding: 4px 8px;');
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

  function Picker({ next, defaultAccent }: { next: string; defaultAccent?: Accent }) {
    function Buttons() {
      const { accent, setAccent } = useTheme();
      return (
        <>
          <button onClick={() => setAccent(next as Accent)}>pick</button>
          <button onClick={() => setAccent('teal')}>teal</button>
          <output>{accent}</output>
        </>
      );
    }
    return (
      <ThemeProvider defaultAccent={defaultAccent}>
        <Buttons />
      </ThemeProvider>
    );
  }

  const root = document.documentElement;
  const page = () => [root.getAttribute('data-accent'), root.style.getPropertyValue('--ui-accent-seed')];
  const shown = () => screen.getByRole('status').textContent;

  it('writes a custom colour in lower case with its seed, and a preset without one', () => {
    render(<Picker next="#FF6600" />);
    act(() => screen.getByText('pick').click());
    expect(page()).toEqual(['custom', '#ff6600']);
    expect(localStorage.getItem('ui-accent')).toBe('#ff6600');
    expect(shown()).toBe('#ff6600');
    act(() => screen.getByText('teal').click());
    expect(page()).toEqual(['teal', '']);
    expect(localStorage.getItem('ui-accent')).toBe('teal');
  });

  it.each(['#f60', 'ff6600', '#ff66001', '#gg6600', ' #ff6600', 'custom', 'neon', ''])('falls back to the default for %j', (bad) => {
    localStorage.setItem('ui-accent', bad);
    render(<Picker next={bad} defaultAccent="pink" />);
    expect(page()).toEqual(['pink', '']);
    act(() => screen.getByText('teal').click());
    act(() => screen.getByText('pick').click());
    expect(page()).toEqual(['pink', '']);
    expect(localStorage.getItem('ui-accent')).toBe('pink');
  });

  it('falls back to blue when the default itself is bad', () => {
    render(<Picker next="x" defaultAccent={'#nothex' as Accent} />);
    expect(page()).toEqual(['blue', '']);
  });

  it('reads a custom colour from the markup on the first render', () => {
    root.setAttribute('data-accent', 'custom');
    root.style.setProperty('--ui-accent-seed', '#AB12CD');
    render(<Picker next="x" />);
    expect(shown()).toBe('#ab12cd');
    expect(page()).toEqual(['custom', '#ab12cd']);
  });

  it('ignores markup that asks for a custom colour without a valid one', () => {
    root.setAttribute('data-accent', 'custom');
    root.style.setProperty('--ui-accent-seed', 'tomato');
    render(<Picker next="x" />);
    expect(page()).toEqual(['blue', '']);
  });

  it('works when the storage is blocked', () => {
    const blocked = () => {
      throw new Error('blocked');
    };
    const read = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
    render(<Picker next="#ff6600" />);
    expect(shown()).toBe('blue');
    act(() => screen.getByText('pick').click());
    expect(page()).toEqual(['custom', '#ff6600']);
    expect(write).toHaveBeenCalled();
    read.mockRestore();
    write.mockRestore();
  });

  it('tells you when the provider is missing', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow(/ThemeProvider/);
    quiet.mockRestore();
  });
});

describe('ThemeProvider size', () => {
  const root = document.documentElement;
  const attribute = () => root.getAttribute('data-scale');
  const shown = () => screen.getByRole('status').textContent;

  function Sizes({ next = 'large', defaultScale }: { next?: string; defaultScale?: ScaleName }) {
    function Buttons() {
      const { scale, setScale, accent, setAccent } = useTheme();
      return (
        <>
          <button onClick={() => setScale(next as ScaleName)}>pick</button>
          <button onClick={() => setScale('medium')}>medium</button>
          <button onClick={() => setAccent('teal')}>teal</button>
          <output>{`${scale}/${accent}`}</output>
        </>
      );
    }
    return (
      <ThemeProvider defaultScale={defaultScale}>
        <Buttons />
      </ThemeProvider>
    );
  }
  const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

  it('leaves <html> without the attribute on a page nobody changed', () => {
    render(<Sizes />);
    expect(shown()).toBe('medium/blue');
    expect(attribute()).toBeNull();
    expect(localStorage.getItem('ui-scale')).toBeNull();
  });

  it.each(['small', 'large'])('sets, stores and restores %s', (name) => {
    const first = render(<Sizes next={name} />);
    press('pick');
    expect(attribute()).toBe(name);
    expect(localStorage.getItem('ui-scale')).toBe(name);
    first.unmount();
    root.removeAttribute('data-scale');
    render(<Sizes />);
    expect(shown()).toBe(`${name}/blue`);
    expect(attribute()).toBe(name);
  });

  it('removes the attribute at medium and remembers it over the default', () => {
    const first = render(<Sizes defaultScale="small" />);
    expect(attribute()).toBe('small');
    press('medium');
    expect(attribute()).toBeNull();
    expect(localStorage.getItem('ui-scale')).toBe('medium');
    first.unmount();
    render(<Sizes defaultScale="small" />);
    expect(shown()).toBe('medium/blue');
    expect(attribute()).toBeNull();
  });

  it('falls back to the default for a stored or picked value it does not know', () => {
    localStorage.setItem('ui-scale', 'huge');
    render(<Sizes next="giant" defaultScale="large" />);
    expect(shown()).toBe('large/blue');
    press('medium');
    press('pick');
    expect(shown()).toBe('large/blue');
    expect(localStorage.getItem('ui-scale')).toBe('large');
  });

  it('works when the storage is blocked', () => {
    const blocked = () => {
      throw new Error('blocked');
    };
    const read = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
    render(<Sizes />);
    press('pick');
    expect(shown()).toBe('large/blue');
    expect(attribute()).toBe('large');
    read.mockRestore();
    write.mockRestore();
  });

  it('keeps the size and the accent apart', () => {
    render(<Sizes />);
    press('pick');
    press('teal');
    expect(shown()).toBe('large/teal');
    press('medium');
    expect(shown()).toBe('medium/teal');
    expect(root.getAttribute('data-accent')).toBe('teal');
    expect(localStorage.getItem('ui-accent')).toBe('teal');
  });
});

describe('ThemeProvider screen', () => {
  const root = document.documentElement;
  const attribute = () => root.getAttribute('data-screen');
  const shown = () => screen.getByRole('status').textContent;

  function Screens({ next = 'tv', ...defaults }: { next?: string } & Omit<ThemeProviderProps, 'children'>) {
    function Buttons() {
      const theme = useTheme();
      return (
        <>
          <button onClick={() => theme.setScreen(next as ScreenName)}>pick</button>
          <button onClick={() => theme.setScreen('auto')}>auto</button>
          <button onClick={() => theme.setScale('large')}>large</button>
          <button onClick={() => theme.setAccent('red')}>red</button>
          <button onClick={theme.toggleTheme}>toggle</button>
          <button onClick={theme.resetAppearance}>reset</button>
          <output>{`${theme.screen}/${theme.scale}/${theme.accent}/${theme.theme}`}</output>
        </>
      );
    }
    return (
      <ThemeProvider {...defaults}>
        <Buttons />
      </ThemeProvider>
    );
  }
  const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

  it('leaves <html> without the attribute on a page nobody changed', () => {
    render(<Screens />);
    expect(shown()).toBe('auto/medium/blue/light');
    expect(attribute()).toBeNull();
    expect(localStorage.getItem('ui-screen')).toBeNull();
  });

  it('sets, stores and restores tv', () => {
    const first = render(<Screens />);
    press('pick');
    expect(attribute()).toBe('tv');
    expect(localStorage.getItem('ui-screen')).toBe('tv');
    first.unmount();
    root.removeAttribute('data-screen');
    render(<Screens />);
    expect(shown()).toBe('tv/medium/blue/light');
    expect(attribute()).toBe('tv');
  });

  it('removes the attribute at auto and remembers it over the default', () => {
    const first = render(<Screens defaultScreen="tv" />);
    expect(attribute()).toBe('tv');
    press('auto');
    expect(attribute()).toBeNull();
    expect(localStorage.getItem('ui-screen')).toBe('auto');
    first.unmount();
    render(<Screens defaultScreen="tv" />);
    expect(shown()).toBe('auto/medium/blue/light');
    expect(attribute()).toBeNull();
  });

  it('falls back to the default for a stored or picked value it does not know', () => {
    localStorage.setItem('ui-screen', 'cinema');
    render(<Screens next="wall" defaultScreen="tv" />);
    expect(shown()).toBe('tv/medium/blue/light');
    press('auto');
    press('pick');
    expect(shown()).toBe('tv/medium/blue/light');
    expect(localStorage.getItem('ui-screen')).toBe('tv');
  });

  it('keeps the screen and the size side by side', () => {
    render(<Screens />);
    press('pick');
    press('large');
    expect(attribute()).toBe('tv');
    expect(root.getAttribute('data-scale')).toBe('large');
    press('auto');
    expect(attribute()).toBeNull();
    expect(root.getAttribute('data-scale')).toBe('large');
  });

  it('resets accent, size and screen to the defaults of the provider and forgets them, but not the theme', () => {
    render(<Screens next="auto" defaultAccent="teal" defaultScale="small" defaultScreen="tv" />);
    press('pick');
    press('large');
    press('red');
    press('toggle');
    expect(shown()).toBe('auto/large/red/dark');
    press('reset');
    expect(shown()).toBe('tv/small/teal/dark');
    expect(attribute()).toBe('tv');
    expect(root.getAttribute('data-scale')).toBe('small');
    expect(root.getAttribute('data-accent')).toBe('teal');
    expect(root.getAttribute('data-theme')).toBe('dark');
    expect(['ui-screen', 'ui-scale', 'ui-accent'].map((key) => localStorage.getItem(key))).toEqual([null, null, null]);
    expect(localStorage.getItem('ui-theme')).toBe('dark');
  });

  it('removes a custom accent and both attributes on a reset to the plain defaults', () => {
    localStorage.setItem('ui-accent', '#ff6600');
    render(<Screens />);
    press('pick');
    press('large');
    press('reset');
    expect(shown()).toBe('auto/medium/blue/light');
    expect(attribute()).toBeNull();
    expect(root.getAttribute('data-scale')).toBeNull();
    expect(root.style.getPropertyValue('--ui-accent-seed')).toBe('');
  });

  it('works when the storage is blocked', () => {
    const blocked = () => {
      throw new Error('blocked');
    };
    const spies = (['getItem', 'setItem', 'removeItem'] as const).map((method) => vi.spyOn(Storage.prototype, method).mockImplementation(blocked));
    render(<Screens />);
    press('pick');
    expect(shown()).toBe('tv/medium/blue/light');
    expect(attribute()).toBe('tv');
    press('reset');
    expect(shown()).toBe('auto/medium/blue/light');
    expect(attribute()).toBeNull();
    spies.forEach((spy) => spy.mockRestore());
  });
});

describe('Portal from an accent island', () => {
  function Island({ accent, seed, page }: { accent: string; seed?: string; page?: string }) {
    const anchor = useRef<HTMLSpanElement>(null);
    if (page) {
      document.documentElement.setAttribute('data-accent', 'custom');
      document.documentElement.style.setProperty('--ui-accent-seed', page);
    }
    return (
      <div data-accent={accent} style={seed ? ({ '--ui-accent-seed': seed } as CSSProperties) : undefined}>
        <span ref={anchor} />
        <Portal anchor={anchor}>
          <p>content</p>
        </Portal>
      </div>
    );
  }
  const wrapper = () => screen.getByText('content').parentElement as HTMLElement;

  it('keeps the attribute and the seed of a custom island', () => {
    render(<Island accent="custom" seed="#ff6600" />);
    expect(wrapper().getAttribute('data-accent')).toBe('custom');
    expect(wrapper().style.getPropertyValue('--ui-accent-seed')).toBe('#ff6600');
  });

  it('shows the preset of an island on a custom page', () => {
    render(<Island accent="green" page="#ff6600" />);
    expect(wrapper().getAttribute('data-accent')).toBe('green');
    expect(wrapper().style.getPropertyValue('--ui-accent-seed')).toBe('');
  });

  it('leaves a custom island without a colour of its own following the page', () => {
    render(<Island accent="custom" page="#ff6600" />);
    expect(wrapper().style.getPropertyValue('--ui-accent-seed')).toBe('');
  });

  const seedOf = (element: HTMLElement) => element.style.getPropertyValue('--ui-accent-seed');

  it('follows the island while the content is open', async () => {
    const { rerender } = render(<Island accent="custom" seed="#ff6600" />);
    rerender(<Island accent="custom" seed="#00aa55" />);
    await waitFor(() => expect(seedOf(wrapper())).toBe('#00aa55'));
    rerender(<Island accent="green" />);
    await waitFor(() => expect(wrapper().getAttribute('data-accent')).toBe('green'));
    expect(seedOf(wrapper())).toBe('');
  });

  it('keeps the colour of an island when the page changes to and from the same one', async () => {
    render(<Island accent="custom" seed="#ff6600" page="#ff6600" />);
    act(() => document.documentElement.style.setProperty('--ui-accent-seed', '#000000'));
    await waitFor(() => expect(seedOf(wrapper())).toBe('#ff6600'));
  });

  it('keeps the island when the anchor is replaced while the content is open', async () => {
    function Swapped({ id, seed }: { id: string; seed: string }) {
      const anchor = useRef<HTMLSpanElement>(null);
      return (
        <div data-accent="custom" style={{ '--ui-accent-seed': seed } as CSSProperties}>
          <span key={id} ref={anchor} />
          <Portal anchor={anchor}>
            <p>content</p>
          </Portal>
        </div>
      );
    }
    const { rerender } = render(<Swapped id="first" seed="#ff6600" />);
    rerender(<Swapped id="second" seed="#ff6600" />);
    rerender(<Swapped id="second" seed="#00aa55" />);
    await waitFor(() => expect(seedOf(wrapper())).toBe('#00aa55'));
    expect(wrapper().getAttribute('data-accent')).toBe('custom');
  });

  it('reaches a portal inside a portal mounted in the same commit', async () => {
    function Nested() {
      const outer = useRef<HTMLSpanElement>(null);
      const inner = useRef<HTMLSpanElement>(null);
      return (
        <div data-theme="dark" data-accent="custom" style={{ '--ui-accent-seed': '#ff6600' } as CSSProperties}>
          <span ref={outer} />
          <Portal anchor={outer}>
            <span ref={inner} />
            <Portal anchor={inner}>
              <p>content</p>
            </Portal>
          </Portal>
        </div>
      );
    }
    render(<Nested />);
    await waitFor(() => expect(seedOf(wrapper())).toBe('#ff6600'));
    expect(wrapper().getAttribute('data-accent')).toBe('custom');
    expect(wrapper().getAttribute('data-theme')).toBe('dark');
  });

  it('takes a seed that a style sheet of the app sets', () => {
    const sheet = document.head.appendChild(document.createElement('style'));
    sheet.textContent = '.team { --ui-accent-seed: #7700aa; }';
    render(
      <div className="team">
        <Island accent="custom" />
      </div>,
    );
    expect(seedOf(wrapper())).toBe('#7700aa');
    sheet.remove();
  });

  it('resolves a seed written as var() where the island is', () => {
    render(
      <div style={{ '--_team': '#7700aa' } as CSSProperties}>
        <Island accent="custom" seed="var(--_team)" />
      </div>,
    );
    expect(seedOf(wrapper())).toBe('#7700aa');
  });

  it('takes the nearest colour, not one further out', () => {
    const sheet = document.head.appendChild(document.createElement('style'));
    sheet.textContent = '[data-accent=teal] { --ui-accent-seed: #0f9f94; }';
    render(
      <div data-accent="custom" style={{ '--ui-accent-seed': '#ff6600' } as CSSProperties}>
        <div data-accent="teal">
          <Island accent="custom" />
        </div>
      </div>,
    );
    expect(seedOf(wrapper())).toBe('#0f9f94');
    sheet.remove();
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
