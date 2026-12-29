import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { App } from '../docs/App';
import { AppearancePanel, type AppearancePanelProps } from './AppearancePanel';
import { ThemeProvider, useTheme, type Accent } from './Theme';

const root = () => document.documentElement;
const radio = (name: string) => screen.getByRole('radio', { name });
const hex = () => screen.getByRole('textbox', { name: 'Hex colour' }) as HTMLInputElement;
const picker = () => screen.getByLabelText('Custom colour') as HTMLInputElement;
const type = (text: string) => fireEvent.change(hex(), { target: { value: text } });
const swatches = () => within(screen.getByRole('radiogroup', { name: 'Accent' })).getAllByRole('radio');

function Outside({ to }: { to: Accent }) {
  const { setAccent } = useTheme();
  return <button onClick={() => setAccent(to)}>outside</button>;
}

const show = (props: AppearancePanelProps = {}) =>
  render(
    <ThemeProvider>
      <AppearancePanel {...props} />
      <Outside to="#112233" />
    </ThemeProvider>,
  );

afterEach(() => {
  localStorage.clear();
  root().removeAttribute('data-theme');
  root().removeAttribute('data-accent');
  root().removeAttribute('data-scale');
  root().removeAttribute('data-screen');
  root().removeAttribute('style');
});

describe('AppearancePanel', () => {
  it('writes each row on <html> and remembers it', () => {
    show();
    fireEvent.click(radio('Dark'));
    fireEvent.click(radio('Green'));
    fireEvent.click(radio('Large'));
    fireEvent.click(screen.getByRole('switch', { name: 'TV display' }));
    for (const [attribute, key, value] of [
      ['data-theme', 'ui-theme', 'dark'],
      ['data-accent', 'ui-accent', 'green'],
      ['data-scale', 'ui-scale', 'large'],
      ['data-screen', 'ui-screen', 'tv'],
    ] as const) {
      expect(root().getAttribute(attribute)).toBe(value);
      expect(localStorage.getItem(key)).toBe(value);
    }
  });

  it('moves and chooses with the arrow keys in the swatches and the segments', () => {
    show();
    fireEvent.keyDown(radio('Blue'), { key: 'ArrowRight' });
    expect(root().getAttribute('data-accent')).toBe('violet');
    expect(document.activeElement).toBe(radio('Violet'));
    fireEvent.keyDown(radio('Light'), { key: 'ArrowRight' });
    expect(root().getAttribute('data-theme')).toBe('dark');
    fireEvent.keyDown(radio('Medium'), { key: 'ArrowLeft' });
    expect(root().getAttribute('data-scale')).toBe('small');
  });

  it('stores a hex colour as soon as it is complete, with or without #', () => {
    show();
    expect(hex().value).toBe('');
    type('ABCDE');
    expect(root().getAttribute('data-accent')).toBe('blue');
    type('ABCDEF');
    expect(localStorage.getItem('ui-accent')).toBe('#abcdef');
    expect(root().getAttribute('data-accent')).toBe('custom');
    fireEvent.blur(hex());
    expect(hex().value).toBe('#abcdef');
    type('#00FF00');
    expect(localStorage.getItem('ui-accent')).toBe('#00ff00');
    expect(swatches().filter((item) => item.getAttribute('aria-checked') === 'true')).toHaveLength(0);
    expect(swatches().filter((item) => item.tabIndex === 0)).toHaveLength(1);
    expect(picker().closest('label')?.hasAttribute('data-chosen')).toBe(true);
  });

  it('says what is wrong on blur and Enter and changes nothing', () => {
    show();
    for (const [text, leave] of [
      ['#12', () => fireEvent.blur(hex())],
      ['red', () => fireEvent.keyDown(hex(), { key: 'Enter' })],
    ] as const) {
      type(text);
      expect(screen.queryByText('Use six hex digits, like #2481cc')).toBeNull();
      leave();
      expect(screen.getByText('Use six hex digits, like #2481cc')).toBeTruthy();
      expect(hex().getAttribute('aria-invalid')).toBe('true');
      expect(root().getAttribute('data-accent')).toBe('blue');
      expect(localStorage.getItem('ui-accent')).toBeNull();
    }
    type('');
    fireEvent.blur(hex());
    expect(screen.queryByText('Use six hex digits, like #2481cc')).toBeNull();
  });

  it('keeps one line under the hex field: the hint, then the error in its place', () => {
    show();
    expect(screen.getByText('Any colour, like #2481cc')).toBeTruthy();
    type('12');
    fireEvent.blur(hex());
    expect(screen.queryByText('Any colour, like #2481cc')).toBeNull();
    expect(screen.getByText('Use six hex digits, like #2481cc')).toBeTruthy();
  });

  it('drops a wrong draft for good when the accent changes', () => {
    show();
    type('red');
    fireEvent.blur(hex());
    fireEvent.click(radio('Violet'));
    fireEvent.click(radio('Blue'));
    expect(hex().value).toBe('');
    expect(screen.queryByText('Use six hex digits, like #2481cc')).toBeNull();
    type('red');
    act(() => screen.getByText('outside').click());
    fireEvent.click(radio('Blue'));
    expect(hex().value).toBe('');
  });

  it('drops a wrong draft on a click of the chosen swatch or the picker', () => {
    show();
    for (const used of [() => radio('Blue'), picker]) {
      type('red');
      fireEvent.blur(hex());
      fireEvent.click(used());
      expect(hex().value).toBe('');
      expect(screen.queryByText('Use six hex digits, like #2481cc')).toBeNull();
    }
  });

  it('opens the picker on the colour of the accent', () => {
    show();
    // jsdom resolves no custom properties, so the computed colour is given here.
    const computed = vi.spyOn(window, 'getComputedStyle');
    for (const [open, color, value] of [
      [fireEvent.focus, 'color(srgb 0.121569 0.470588 0.760784)', '#1f78c2'],
      [fireEvent.pointerDown, 'color(srgb -0.01 0 1.02)', '#0000ff'],
    ] as const) {
      computed.mockReturnValueOnce({ color } as CSSStyleDeclaration);
      open(picker());
      expect(picker().value).toBe(value);
    }
    computed.mockRestore();
    expect(localStorage.getItem('ui-accent')).toBeNull();
  });

  it('keeps labels and ids apart with two panels', () => {
    render(
      <ThemeProvider>
        <AppearancePanel />
        <AppearancePanel />
      </ThemeProvider>,
    );
    const ids = Array.from(document.querySelectorAll('[id]'), (element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const name of ['Theme', 'Accent', 'Size']) expect(screen.getAllByRole('radiogroup', { name })).toHaveLength(2);
    const fields = screen.getAllByRole('textbox', { name: 'Hex colour' }) as HTMLInputElement[];
    expect(fields).toHaveLength(2);
    fireEvent.change(fields[1]!, { target: { value: '#abcdef' } });
    expect(fields[0]!.value).toBe('#abcdef');
  });

  it('takes the colour input and follows a change from outside', () => {
    show();
    fireEvent.change(picker(), { target: { value: '#aa0000' } });
    expect(localStorage.getItem('ui-accent')).toBe('#aa0000');
    expect(hex().value).toBe('#aa0000');
    type('zz');
    act(() => screen.getByText('outside').click());
    expect(hex().value).toBe('#112233');
    fireEvent.click(radio('Teal'));
    expect(hex().value).toBe('');
  });

  it('resets everything but the theme, a half-typed colour included', () => {
    show();
    fireEvent.click(radio('Dark'));
    fireEvent.click(radio('Red'));
    fireEvent.click(radio('Small'));
    fireEvent.click(screen.getByRole('switch', { name: 'TV display' }));
    type('12');
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(root().getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem('ui-theme')).toBe('dark');
    expect(root().getAttribute('data-accent')).toBe('blue');
    expect(root().hasAttribute('data-scale')).toBe(false);
    expect(root().hasAttribute('data-screen')).toBe(false);
    for (const key of ['ui-accent', 'ui-scale', 'ui-screen']) expect(localStorage.getItem(key)).toBeNull();
    expect(hex().value).toBe('');
    // On the default accent the reset changes no accent, so only the reset itself can clear the field.
    type('12');
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(hex().value).toBe('');
  });

  it('shows the sections asked for, and no reset for the theme alone', () => {
    const { unmount } = show({ sections: ['theme'] });
    expect(screen.getAllByRole('radiogroup')).toHaveLength(1);
    expect(screen.queryByRole('switch')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Reset' })).toBeNull();
    unmount();
    show({ sections: ['scale', 'screen'], 'aria-label': 'Look' });
    expect(screen.getAllByRole('radiogroup')).toHaveLength(1);
    expect(screen.getByRole('switch')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reset' })).toBeTruthy();
    expect(screen.getByLabelText('Look')).toBeTruthy();
  });

  it('needs a ThemeProvider', () => {
    expect(() => render(<AppearancePanel />)).toThrow('useTheme needs a <ThemeProvider>');
  });

  it('opens from the top bar of the docs, and Escape returns the focus to its button', async () => {
    render(<App />);
    const button = screen.getByRole('button', { name: 'Appearance' });
    button.focus();
    fireEvent.click(button);
    const dialog = await screen.findByRole('dialog', { name: 'Appearance' });
    expect(within(dialog).getByRole('switch', { name: 'TV display' })).toBeTruthy();
    fireEvent.keyDown(document.activeElement ?? dialog, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(button);
  });
});
