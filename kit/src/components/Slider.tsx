import { useRef, type HTMLAttributes, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { useControllable } from '../lib/useControllable';
import { useFieldControl } from './Field';
import { clampNumber, roundTo } from './Input';
import './slider.css';

type Shared = Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> & {
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  /** Labelled ticks under the rail. */
  marks?: Array<{ value: number; label?: ReactNode }>;
  /** Shows the value beside the rail. */
  showValue?: boolean;
  /** How a value is written, for the display and for assistive technology. */
  format?: (value: number) => string;
};

const places = (step: number): number => (String(step).split('.')[1] ?? '').length;

/** The nearest step to `raw` inside the range. */
export function snap(raw: number, min: number, max: number, step: number): number {
  const stepped = min + Math.round((raw - min) / step) * step;
  return clampNumber(roundTo(stepped, places(step) + places(min)), min, max);
}

type BaseProps = Shared & {
  values: number[];
  onValues: (values: number[]) => void;
  onCommit?: (values: number[]) => void;
  /** Accessible names of the thumbs, when there are two. */
  thumbLabels?: string[];
  minGap?: number;
};

/** The rail and its thumbs, for one value or a range. */
function SliderBase({ values, onValues, onCommit, thumbLabels, minGap = 0, min = 0, max = 100, step = 1, disabled, marks, showValue = false, format = String, className, style, ...rest }: BaseProps) {
  const field = useFieldControl({ disabled, 'aria-describedby': rest['aria-describedby'] });
  const rail = useRef<HTMLDivElement>(null);
  const dragging = useRef<number | null>(null);
  const latest = useRef(values);
  latest.current = values;
  const span = max - min || 1;
  const percent = (value: number) => ((clampNumber(value, min, max) - min) / span) * 100;

  /** Moves thumb `index` to `raw`, kept between its neighbours. */
  const move = (index: number, raw: number): number[] => {
    const low = index === 0 ? min : (latest.current[index - 1] ?? min) + minGap;
    const high = index === latest.current.length - 1 ? max : (latest.current[index + 1] ?? max) - minGap;
    const next = clampNumber(snap(raw, min, max, step), low, high);
    if (next === latest.current[index]) return latest.current;
    const all = latest.current.map((value, at) => (at === index ? next : value));
    latest.current = all;
    onValues(all);
    return all;
  };

  const valueAt = (clientX: number): number => {
    const box = rail.current?.getBoundingClientRect();
    if (!box || box.width === 0) return min;
    return min + ((clientX - box.left) / box.width) * span;
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (field.disabled || event.button > 0) return;
    const raw = valueAt(event.clientX);
    // The press takes the nearest thumb; between two equal ones, the one on the side of the press.
    let index = 0;
    let best = Infinity;
    values.forEach((value, at) => {
      const distance = Math.abs(value - raw);
      if (distance < best || (distance === best && raw > value)) {
        best = distance;
        index = at;
      }
    });
    dragging.current = index;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    event.currentTarget.querySelectorAll<HTMLElement>('[role="slider"]')[index]?.focus({ preventScroll: true });
    move(index, raw);
    event.preventDefault();
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragging.current !== null) move(dragging.current, valueAt(event.clientX));
  };
  const onPointerUp = () => {
    if (dragging.current === null) return;
    dragging.current = null;
    onCommit?.(latest.current);
  };

  const onKeyDown = (index: number) => (event: KeyboardEvent<HTMLDivElement>) => {
    if (field.disabled) return;
    const current = values[index] ?? min;
    const jump = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: step * 10, PageDown: -step * 10 }[event.key];
    let target: number | undefined;
    if (jump !== undefined) target = current + jump;
    else if (event.key === 'Home') target = min;
    else if (event.key === 'End') target = max;
    if (target === undefined) return;
    event.preventDefault();
    onCommit?.(move(index, target));
  };

  const from = values.length > 1 ? percent(values[0] ?? min) : 0;
  const to = percent(values[values.length - 1] ?? min);

  return (
    <div {...rest} className={cx('ui-slider', className)} style={style} data-disabled={field.disabled ? '' : undefined} data-marks={marks?.length ? '' : undefined}>
      <div className="ui-slider-track" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
        <div className="ui-slider-rail" ref={rail}>
          <div className="ui-slider-fill" style={{ insetInlineStart: `${from}%`, width: `${to - from}%` }} />
          {marks?.map((mark) => (
            <span key={mark.value} className="ui-slider-tick" style={{ insetInlineStart: `${percent(mark.value)}%` }} />
          ))}
          {values.map((value, index) => (
            <div
              key={index}
              className="ui-slider-thumb"
              role="slider"
              tabIndex={field.disabled ? -1 : 0}
              style={{ insetInlineStart: `${percent(value)}%` }}
              aria-label={thumbLabels?.[index] ?? rest['aria-label']}
              aria-labelledby={thumbLabels?.[index] || rest['aria-label'] ? undefined : (rest['aria-labelledby'] ?? field.labelId)}
              aria-describedby={field.describedBy}
              aria-valuemin={min}
              aria-valuemax={max}
              aria-valuenow={value}
              aria-valuetext={format(value)}
              aria-disabled={field.disabled || undefined}
              aria-orientation="horizontal"
              onKeyDown={onKeyDown(index)}
            />
          ))}
        </div>
        {marks?.some((mark) => mark.label !== undefined) ? (
          <div className="ui-slider-marks" aria-hidden="true">
            {marks.map((mark) => (
              <span key={mark.value} className="ui-slider-mark" style={{ insetInlineStart: `${percent(mark.value)}%` }}>
                {mark.label}
              </span>
            ))}
          </div>
        ) : null}
      </div>
      {showValue ? (
        <output className="ui-slider-value" data-range={values.length > 1 ? '' : undefined}>
          {values.map((value) => format(value)).join(' – ')}
        </output>
      ) : null}
    </div>
  );
}

export type SliderProps = Shared & {
  value?: number;
  defaultValue?: number;
  /** Called while the thumb moves. */
  onChange?: (value: number) => void;
  /** Called when a drag ends or a key moved the thumb. */
  onCommit?: (value: number) => void;
};

/** One value on a rail. Arrows step, PageUp and PageDown take ten steps, Home and End go to the ends. */
export function Slider({ value, defaultValue, onChange, onCommit, min = 0, ...rest }: SliderProps) {
  const [current, setCurrent] = useControllable(value, defaultValue ?? min, onChange);
  return <SliderBase {...rest} min={min} values={[current]} onValues={(next) => setCurrent(next[0] ?? min)} onCommit={(next) => onCommit?.(next[0] ?? min)} />;
}

export type RangeSliderProps = Shared & {
  value?: [number, number];
  defaultValue?: [number, number];
  onChange?: (value: [number, number]) => void;
  onCommit?: (value: [number, number]) => void;
  /** The least distance between the two thumbs. */
  minGap?: number;
  /** Accessible names of the two thumbs. */
  thumbLabels?: [string, string];
};

/** A range on a rail: two thumbs that cannot cross. */
export function RangeSlider({ value, defaultValue, onChange, onCommit, min = 0, max = 100, thumbLabels = ['Minimum', 'Maximum'], ...rest }: RangeSliderProps) {
  const [current, setCurrent] = useControllable<[number, number]>(value, defaultValue ?? [min, max], onChange);
  const pair = (next: number[]): [number, number] => [next[0] ?? min, next[1] ?? max];
  return <SliderBase {...rest} min={min} max={max} thumbLabels={thumbLabels} values={current} onValues={(next) => setCurrent(pair(next))} onCommit={(next) => onCommit?.(pair(next))} />;
}
