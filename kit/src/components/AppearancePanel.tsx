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

/**
 * The settings of the look in one small panel: theme, accent, size and TV display, with a button that puts all
 * but the theme back. Needs a ThemeProvider above.
 */
export function AppearancePanel({ sections = SECTIONS, className, ...rest }: AppearancePanelProps) {
  const { theme, setTheme, accent, setAccent, scale, setScale, screen, setScreen, resetAppearance } = useTheme();
  const custom = accent.startsWith('#') ? accent : null;
  // What is being typed. It counts only while the accent is the one it was typed over, so a change from
  // anywhere else shows at once.
  const [draft, setDraft] = useState<{ text: string; over: string; wrong?: boolean } | null>(null);
  const typed = draft?.over === accent ? draft : null;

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
        <div className="ui-appearance-colours">
          <ColorSwatches options={PRESETS} value={accent} onChange={(name) => setAccent(name as AccentName)} />
          <label className="ui-swatch ui-appearance-custom" title="Custom colour" data-chosen={custom ? '' : undefined} style={{ ['--_color' as string]: custom ?? 'var(--ui-button)' }}>
            <input type="color" aria-label="Custom colour" value={custom ?? '#000000'} onChange={(event) => setAccent(event.target.value as `#${string}`)} />
            <Icon name={custom ? 'check' : 'palette'} />
          </label>
        </div>
        <Field label="Hex colour" error={typed?.wrong ? 'Use six hex digits, like #2481cc' : undefined}>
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
          // The focus stays where it is: a half-typed colour would otherwise show its error and move this button.
          onMouseDown={(event) => event.preventDefault()}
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
