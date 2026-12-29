import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { AppearancePanel } from '../../components/AppearancePanel';
import { Icon } from '../../components/Icon';
import { SearchInput } from '../../components/Input';
import { iconNames } from '../../components/icons';
import { Kbd, Stack, Surface, Text, Tile } from '../../components/Primitives';
import { useTheme } from '../../components/Theme';
import { Backdrop } from '../../components/site/Backdrop';
import { DocPage, Example, Section } from '../Demo';

const COLOUR_GROUPS: Array<{ title: string; note: string; tokens: string[] }> = [
  {
    title: 'Surfaces and lines',
    note: 'The page is the lowest layer; surfaces sit on it, boxes group rows inside a surface, and raised is for anything that floats.',
    tokens: ['--ui-page', '--ui-surface', '--ui-raised', '--ui-box', '--ui-field', '--ui-button', '--ui-line', '--ui-line-strong'],
  },
  {
    title: 'Text and strong fills',
    note: 'Muted text still reaches a contrast of 4.5 on every surface; soft text is for placeholders and disabled labels only.',
    tokens: ['--ui-text', '--ui-text-muted', '--ui-text-soft', '--ui-strong', '--ui-on-strong', '--ui-tile', '--ui-on-tile'],
  },
  {
    title: 'Accent',
    note: 'The plain accent is for marks, the solid one carries text, the text one is the accent as text on a surface.',
    tokens: ['--ui-accent', '--ui-accent-solid', '--ui-accent-text', '--ui-on-accent', '--ui-accent-soft', '--ui-focus'],
  },
  {
    title: 'Status',
    note: 'Each status has the same four roles as the accent.',
    tokens: [
      '--ui-danger',
      '--ui-danger-solid',
      '--ui-danger-text',
      '--ui-on-danger',
      '--ui-danger-soft',
      '--ui-positive',
      '--ui-positive-solid',
      '--ui-positive-text',
      '--ui-on-positive',
      '--ui-positive-soft',
      '--ui-warning',
      '--ui-warning-solid',
      '--ui-warning-text',
      '--ui-on-warning',
      '--ui-warning-soft',
    ],
  },
  {
    title: 'States',
    note: 'Hover and pressed are the text colour at a low alpha, so they work on any surface.',
    tokens: ['--ui-hover', '--ui-pressed', '--ui-button-hover', '--ui-neutral-soft', '--ui-glass-fill', '--ui-scrim'],
  },
];

const FONT_SIZES = [10, 11, 12, 13, 14, 15, 16, 17, 20, 21, 24, 28];
const RADII = ['4', '6', '8', '10', '12', '14', '16', '20', '24', 'pill', 'round'];
const DURATIONS = [120, 200, 300, 400, 500, 800];
const EASES = ['out', 'standard', 'in-out', 'spring-soft', 'spring-gentle', 'spring', 'back', 'settle', 'pop'];
const LAYERS = ['content', 'fade', 'chrome', 'panel', 'header', 'menu', 'overlay', 'toast', 'tooltip'];
const SHADOWS = ['--ui-shadow-card', '--ui-shadow-pop', '--ui-shadow-modal'];
const TEXT_SIZES = ['display', 'title', 'heading', 'subheading', 'lead', 'body', 'small', 'caption', 'eyebrow'] as const;

/** A computed colour as hex (with the alpha as a percentage when it is not opaque). */
function readableColour(computed: string): string {
  const parts = computed.match(/-?\d*\.?\d+(?:e-?\d+)?/g)?.map(Number);
  if (!parts || parts.length < 3) return computed;
  const [r = 0, g = 0, b = 0, alpha = 1] = parts;
  const scale = computed.startsWith('color(') ? 255 : 1;
  const hex = [r, g, b].map((channel) => Math.round(Math.min(255, Math.max(0, channel * scale))).toString(16).padStart(2, '0')).join('');
  return alpha < 1 ? `#${hex} · ${Math.round(alpha * 100)}%` : `#${hex}`;
}

/** A colour token: a chip, its name and the value it has in the current theme. */
function Swatch({ name }: { name: string }) {
  const chip = useRef<HTMLSpanElement>(null);
  const { theme, accent } = useTheme();
  const [value, setValue] = useState('');
  useEffect(() => {
    if (chip.current) setValue(readableColour(getComputedStyle(chip.current).backgroundColor));
  }, [name, theme, accent]);
  return (
    <div className="doc-swatch">
      <span className="doc-swatch-chip" ref={chip} style={{ background: `var(${name})` }} />
      <span>
        <span className="doc-swatch-name" title={name}>
          {name}
        </span>
        <span className="doc-swatch-value" title={value}>
          {value || '\u00a0'}
        </span>
      </span>
    </div>
  );
}

/** The value a token has on the root element. */
function useTokenValue(name: string): string {
  const [value, setValue] = useState('');
  useEffect(() => {
    setValue(getComputedStyle(document.documentElement).getPropertyValue(name).trim());
  }, [name]);
  return value;
}

function TokenValue({ name }: { name: string }) {
  return <span className="doc-token">{useTokenValue(name)}</span>;
}

function MotionRow({ label, duration, ease }: { label: string; duration: string; ease: string }) {
  const [run, setRun] = useState(false);
  return (
    <div className="doc-scale-row doc-motion" data-run={run ? '' : undefined}>
      <button type="button" className="doc-token" onClick={() => setRun(!run)} aria-label={`Play ${label}`}>
        {label}
      </button>
      <div className="doc-motion-track" onClick={() => setRun(!run)}>
        <span className="doc-motion-ball" style={{ transitionDuration: `var(${duration})`, transitionTimingFunction: `var(${ease})` }} />
      </div>
    </div>
  );
}

export function Foundations() {
  const [filter, setFilter] = useState('');
  const [copied, setCopied] = useState('');
  const shown = iconNames.filter((name) => name.includes(filter.trim().toLowerCase()));
  const copyName = async (name: string) => {
    try {
      await navigator.clipboard.writeText(name);
    } catch {
      // no clipboard access: the name is on screen anyway
    }
    setCopied(name);
  };

  return (
    <DocPage
      title="Foundations"
      lead="Every value in the kit is a token. The scales are shared with the landing page in tokens.css; the theme and the component values live in tokens.kit.css. A style sheet never holds a raw colour, shadow, radius, font size or duration, and a checker enforces that."
    >
      {COLOUR_GROUPS.map((group) => (
        <Section key={group.title} title={group.title} note={group.note}>
          <div className="doc-swatches">
            {group.tokens.map((name) => (
              <Swatch key={name} name={name} />
            ))}
          </div>
        </Section>
      ))}

      <Section title="Appearance" note="AppearancePanel lets a visitor set the theme, the accent, the size and the TV display of the page. It needs a ThemeProvider; the top bar of this site opens the same panel.">
        <Example layout="block">
          <AppearancePanel />
        </Example>
      </Section>

      <Section title="Type" note="One family for text, rounded for display, mono for code. --font-size-* steps are rem: the number is the px size at the default font size.">
        <Example layout="column">
          {TEXT_SIZES.map((size) => (
            <div className="doc-scale-row" key={size}>
              <span className="doc-token">{`<Text size="${size}">`}</span>
              <Text size={size} as="p" truncate={size === 'display'}>
                {size === 'eyebrow' ? 'What is Acme' : 'Work moves at the speed of chat'}
              </Text>
            </div>
          ))}
        </Example>
        <Example title="Scale" layout="column">
          <div className="doc-scale">
            {FONT_SIZES.map((step) => (
              <div className="doc-scale-row" key={step}>
                <span className="doc-token">{`--font-size-${step}`}</span>
                <span style={{ fontSize: `var(${`--font-size-${step}`})` }}>Sphinx of black quartz, judge my vow</span>
              </div>
            ))}
          </div>
        </Example>
      </Section>

      <Section title="Radius" note="The step number is the radius in px. Buttons and one-line fields are pills, taller fields 20, boxes 12, cards 16, dialogs 20.">
        <Example layout="block">
          <div className="doc-shapes">
            {RADII.map((step) => (
              <figure key={step}>
                <span className="doc-shape" style={{ '--_radius': `var(${`--radius-${step}`})` } as CSSProperties} />
                <figcaption className="doc-token">{`--radius-${step}`}</figcaption>
              </figure>
            ))}
          </div>
        </Example>
      </Section>

      <Section title="Elevation" note="Four shadows, each with a light and a dark value. A card barely leaves the page; a dialog floats far above it.">
        <Example well layout="block">
          <div className="doc-swatches">
            {SHADOWS.map((name) => (
              <div key={name} className="doc-elevation" style={{ boxShadow: `var(${name})` }}>
                <span className="doc-token">{name}</span>
              </div>
            ))}
          </div>
        </Example>
      </Section>

      <Section title="Motion" note="Durations are named by their length in ms; curves by what they do. Press a row to play it. Springs overshoot a little, like the switch and the tab pill of the landing page.">
        <Example title="Durations (with --ease-out)" layout="column">
          <div className="doc-scale">
            {DURATIONS.map((step) => (
              <MotionRow key={step} label={`--duration-${step}`} duration={`--duration-${step}`} ease="--ease-out" />
            ))}
          </div>
        </Example>
        <Example title="Curves (at --duration-600)" layout="column">
          <div className="doc-scale">
            {EASES.map((step) => (
              <MotionRow key={step} label={`--ease-${step}`} duration="--duration-600" ease={`--ease-${step}`} />
            ))}
          </div>
        </Example>
      </Section>

      <Section title="Layers" note="Stacking order, lowest first. Overlays share one layer: the one opened last is on top.">
        <Example layout="column">
          <div className="doc-scale">
            {LAYERS.map((step) => (
              <div className="doc-scale-row" key={step}>
                <span className="doc-token">{`--layer-${step}`}</span>
                <TokenValue name={`--layer-${step}`} />
              </div>
            ))}
          </div>
        </Example>
      </Section>

      <Section title="Surfaces" note="A card on the page, a box inside a card, and glass on a coloured backdrop.">
        <Example well>
          <Surface padding={16} className="doc-fill">
            <Text weight="semibold">Card</Text>
            <Text tone="muted" size="small">
              --ui-surface with a hairline
            </Text>
          </Surface>
          <Surface variant="box" padding={16} className="doc-fill">
            <Text weight="semibold">Box</Text>
            <Text tone="muted" size="small">
              --ui-box, for grouped rows
            </Text>
          </Surface>
        </Example>
        <Example flush>
          <Backdrop tint={1} className="doc-backdrop-row" data-roomy="">
            <Surface variant="glass" padding={16} className="doc-fill">
              <Text weight="semibold">Glass</Text>
              <Text size="small">--frost-* tokens, on any backdrop</Text>
            </Surface>
            <Surface variant="glass" padding={16} className="doc-fill">
              <Stack direction="row" gap={10} align="center">
                <Tile icon="spark" tone="soft" />
                <Text weight="semibold">Blurs what is behind it</Text>
              </Stack>
            </Surface>
          </Backdrop>
        </Example>
      </Section>

      <Section title="Icons" note={`${iconNames.length} drawings on a 20 px grid with 1.6 px round strokes. Press one to copy its name.`}>
        <Example layout="column">
          <Stack direction="row" gap={10} align="center" wrap>
            <SearchInput value={filter} onChange={setFilter} placeholder="Filter icons" size="sm" className="doc-icon-filter" />
            <Text tone="muted" size="small" aria-live="polite">
              {shown.length} of {iconNames.length}
              {copied ? ` · copied "${copied}"` : ''}
            </Text>
            <Kbd>{'<Icon name="…" />'}</Kbd>
          </Stack>
          {shown.length ? (
            <div className="doc-icons">
              {shown.map((name) => (
                <button type="button" key={name} className="doc-icon" onClick={() => copyName(name)} title={name}>
                  <Icon name={name} />
                  <span>{name}</span>
                </button>
              ))}
            </div>
          ) : (
            <Text tone="muted">No icon has “{filter}” in its name.</Text>
          )}
        </Example>
      </Section>
    </DocPage>
  );
}
