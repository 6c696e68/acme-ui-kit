import { useState, type HTMLAttributes } from 'react';
import { cx } from '../lib/cx';
import { Button } from './Button';
import { Switch } from './Choice';
import { ColorSwatches, type Swatch } from './ColorSwatches';
import { Field } from './Field';
import { Icon } from './Icon';
import { Input } from './Input';
import { Segmented } from './Segmented';
import { ACCENTS, useTheme, type AccentName, type ScaleName, type ThemeName } from './Theme';
import './appearance-panel.css';

const SECTIONS = ['theme', 'accent', 'scale', 'screen'] as const;

export type AppearancePanelProps = HTMLAttributes<HTMLDivElement> & {
  /** The rows to show, in this order. Without `accent`, `scale` and `screen` there is no reset button. */
  sections?: readonly ('theme' | 'accent' | 'scale' | 'screen')[];
};

const capitalized = (name: string) => `${name.charAt(0).toUpperCase()}${name.slice(1)}`;

const THEMES: Array<{ value: ThemeName; label: string }> = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];
const SIZES: Array<{ value: ScaleName; label: string }> = [
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
];
const PRESETS: Swatch[] = ACCENTS.map((name: AccentName) => ({ value: name, accent: name, label: capitalized(name) }));

const HEX = /^#?([0-9a-f]{6})$/i;

/** The text colour of an element as #rrggbb, when the browser gives it as color(srgb r g b). */
const inkOf = (element: Element): `#${string}` | null => {
  const parts = /^color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)\)$/.exec(getComputedStyle(element).color);
  if (!parts) return null;
  const byte = (part: string) => Math.round(Math.min(1, Math.max(0, Number(part))) * 255);
  return `#${parts.slice(1).map((part) => byte(part).toString(16).padStart(2, '0')).join('')}`;
};

/**
 * The settings of the look in one small panel: theme, accent, size and TV display, with a button that puts all
 * but the theme back, the hidden rows' settings too. Needs a ThemeProvider above.
 */
export function AppearancePanel({ sections = SECTIONS, className, ...rest }: AppearancePanelProps) {
  const { theme, setTheme, accent, setAccent, scale, setScale, screen, setScreen, resetAppearance } = useTheme();
  const custom = accent.startsWith('#') ? accent : null;
  // What is being typed, and the accent it was typed over. A change of accent from anywhere drops it for good.
  const [draft, setDraft] = useState<{ text: string; over: string; wrong?: boolean } | null>(null);
  if (draft && draft.over !== accent) setDraft(null);
  const typed = draft?.over === accent ? draft : null;
  // The colour the picker opens on while the accent is a preset.
  const [start, setStart] = useState<`#${string}`>('#000000');
  const seed = (event: { currentTarget: Element }) => setStart(inkOf(event.currentTarget) ?? '#000000');

  const type = (text: string) => {
    const digits = HEX.exec(text.trim())?.[1];
    const next = digits ? (`#${digits.toLowerCase()}` as const) : null;
    if (next) setAccent(next);
    setDraft({ text, over: next ?? accent });
  };
  const commit = () => {
    if (!typed) return;
    const text = typed.text.trim();
    setDraft(text === '' || HEX.test(text) ? null : { ...typed, wrong: true });
  };

  const rows = {
    theme: (
      <Field label="Theme" group>
        <Segmented block options={THEMES} value={theme} onChange={setTheme} />
      </Field>
    ),
    accent: (
      <Field label="Accent" group>
        {/* A click on a colour drops what was typed, the chosen colour included. */}
        <div className="ui-appearance-colours" onClick={() => setDraft(null)}>
          <ColorSwatches options={PRESETS} value={accent} onChange={(name) => setAccent(name as AccentName)} />
          <label className="ui-swatch ui-appearance-custom" title="Custom colour" data-chosen={custom ? '' : undefined} style={{ ['--_color' as string]: custom ?? 'var(--ui-button)' }}>
            <input type="color" aria-label="Custom colour" value={custom ?? start} onFocus={seed} onPointerDown={seed} onChange={(event) => setAccent(event.target.value as `#${string}`)} />
            <Icon name={custom ? 'check' : 'palette'} />
          </label>
        </div>
        {/* One line is always there, so an error on blur moves nothing under the pointer. */}
        <Field label="Hex colour" hint={typed?.wrong ? undefined : 'Any colour, like #2481cc'} error={typed?.wrong ? 'Use six hex digits, like #2481cc' : undefined}>
          <Input
            value={typed?.text ?? custom ?? ''}
            placeholder="#rrggbb"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            onChange={type}
            onBlur={commit}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return;
              event.preventDefault();
              commit();
            }}
          />
        </Field>
      </Field>
    ),
    scale: (
      <Field label="Size" group>
        <Segmented block options={SIZES} value={scale} onChange={setScale} />
      </Field>
    ),
    screen: (
      <Switch labelPosition="start" label="TV display" description="Larger text and a safe margin" checked={screen === 'tv'} onChange={(on) => setScreen(on ? 'tv' : 'auto')} />
    ),
  };

  return (
    <div {...rest} className={cx('ui-appearance', className)}>
      {sections.map((section) => (
        <div key={section}>{rows[section]}</div>
      ))}
      {sections.some((section) => section !== 'theme') ? (
        <Button
          className="ui-appearance-reset"
          variant="ghost"
          size="sm"
          onClick={() => {
            setDraft(null);
            resetAppearance();
          }}
        >
          Reset
        </Button>
      ) : null}
    </div>
  );
}
