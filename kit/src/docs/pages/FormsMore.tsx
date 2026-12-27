import { useState } from 'react';
import { ColorSwatches } from '../../components/ColorSwatches';
import { Field } from '../../components/Field';
import { OtpInput } from '../../components/OtpInput';
import { Stack, Text } from '../../components/Primitives';
import { Rating } from '../../components/Rating';
import { RangeSlider, Slider } from '../../components/Slider';
import { formatCurrency } from '../../lib/format';
import { DocPage, Example, Section } from '../Demo';

// Colours of a product, as its maker names them: data, not part of the kit's palette.
const FINISHES = [
  { value: 'sand', label: 'Sand', color: '#d8c7a8' },
  { value: 'moss', label: 'Moss', color: '#5d7052' },
  { value: 'clay', label: 'Clay', color: '#b5654a' },
  { value: 'ink', label: 'Ink', color: '#1d2433' },
  { value: 'chalk', label: 'Chalk', color: '#f4f1ea' },
  { value: 'plum', label: 'Plum, sold out', color: '#6b3a5b', disabled: true },
];

export function FormsMore() {
  const [volume, setVolume] = useState(40);
  const [price, setPrice] = useState<[number, number]>([12000, 48000]);
  const [stars, setStars] = useState(4);
  const [code, setCode] = useState('');
  const [done, setDone] = useState('');
  const [finish, setFinish] = useState('ink');

  return (
    <DocPage
      title="Sliders and codes"
      lead="Controls for a value on a scale, a rating, a one-time code and a colour. Each one works with the keyboard alone and names itself to a screen reader."
    >
      <Section title="Slider" note="Arrows step, PageUp and PageDown take ten steps, Home and End go to the ends. A press on the rail moves the nearest thumb.">
        <Example
          layout="column"
          code={`<Slider value={volume} onChange={setVolume} showValue />
<RangeSlider value={price} onChange={setPrice} min={0} max={80000} step={1000} />`}
        >
          <div className="doc-form">
            <Field label="Volume">
              <Slider value={volume} onChange={setVolume} showValue format={(value) => `${value}%`} />
            </Field>
            <Field label="Price range" hint={`${formatCurrency(price[0], 'USD')} to ${formatCurrency(price[1], 'USD')}`}>
              <RangeSlider value={price} onChange={setPrice} min={0} max={80000} step={1000} minGap={5000} format={(value) => formatCurrency(value, 'USD')} thumbLabels={['Lowest price', 'Highest price']} />
            </Field>
            <Field label="Text size">
              <Slider
                defaultValue={2}
                min={0}
                max={4}
                marks={[
                  { value: 0, label: 'XS' },
                  { value: 1, label: 'S' },
                  { value: 2, label: 'M' },
                  { value: 3, label: 'L' },
                  { value: 4, label: 'XL' },
                ]}
              />
            </Field>
            <Field label="Opacity" disabled>
              <Slider defaultValue={70} showValue />
            </Field>
          </div>
        </Example>
      </Section>

      <Section title="Rating" note="A radio group of stars. Read-only, it draws parts of a star.">
        <Example code={`<Rating value={stars} onChange={setStars} clearable />\n<Rating readOnly value={4.5} size="sm" />`}>
          <Stack gap={14} align="start">
            <Field label="Your rating" hint={stars ? `${stars} of 5. Press the chosen star again to clear.` : 'Not rated.'}>
              <Rating value={stars} onChange={setStars} clearable />
            </Field>
            <Rating aria-label="Large rating" size="lg" defaultValue={3} />
            <Stack direction="row" gap={8} align="center">
              <Rating readOnly value={4.5} size="sm" />
              <Text tone="muted" size="small">
                4.5 from 1,284 reviews
              </Text>
            </Stack>
            <Rating aria-label="Disabled rating" disabled defaultValue={2} />
          </Stack>
        </Example>
      </Section>

      <Section title="One-time code" note="Typing moves on, Backspace moves back, and a pasted code fills every cell whatever spaces or dashes it has.">
        <Example layout="column" code={`<OtpInput value={code} onChange={setCode} onComplete={verify} groupSize={3} />`}>
          <Stack gap={16} align="start">
            <Field label="Code from your authenticator" group hint={done ? `Checked ${done}.` : 'Six digits. Try pasting “12 34-56”.'}>
              <OtpInput value={code} onChange={setCode} onComplete={setDone} groupSize={3} />
            </Field>
            <Field label="Backup code" group error="That code was already used.">
              <OtpInput length={4} pattern="alphanumeric" defaultValue="7KQ2" />
            </Field>
          </Stack>
        </Example>
      </Section>

      <Section title="Colour swatches" note="A radio group of colours. The colours are data, so they are given as values, not as tokens.">
        <Example code={`<ColorSwatches options={finishes} value={finish} onChange={setFinish} />`}>
          <Stack gap={14} align="start">
            <Field label="Finish" group hint={`Chosen: ${finish}.`}>
              <ColorSwatches options={FINISHES} value={finish} onChange={setFinish} />
            </Field>
            <ColorSwatches aria-label="Small swatches" size="sm" options={FINISHES.slice(0, 4)} defaultValue="moss" />
            <ColorSwatches aria-label="Large swatches" size="lg" options={FINISHES.slice(0, 4)} defaultValue="clay" />
          </Stack>
        </Example>
      </Section>
    </DocPage>
  );
}
