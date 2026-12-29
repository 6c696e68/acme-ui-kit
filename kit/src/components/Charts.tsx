import { useLayoutEffect, useReducer, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { formatNumber, formatPercent } from '../lib/format';
import { niceTicks, scaleLinear } from '../lib/scale';
import { useRootSize, useUnit } from '../lib/useRootSize';
import { useWidth } from '../lib/useWidth';
import { EmptyState } from './EmptyState';
import './charts.css';

/** How many series have a colour of their own: --ui-chart-1 to --ui-chart-6. Those after them are grey. */
export const CHART_COLORS = 6;

export type ChartSeries = {
  label: string;
  /** One value for each category; `null` where there is none. */
  values: Array<number | null>;
  /** A fixed colour, 1 to 6, so a series keeps it when others are filtered out. Its place in the list by default. */
  color?: number;
  /** A broken line for the series to compare against, such as the period before. Line charts only. */
  dashed?: boolean;
};

const colorOf = (color: number | undefined, index: number): string => {
  const slot = color ?? index + 1;
  return slot >= 1 && slot <= CHART_COLORS ? String(slot) : 'rest';
};

const isNumber = (value: number | null | undefined): value is number => typeof value === 'number' && Number.isFinite(value);

/** How many decimals it takes to write a number exactly. */
const decimals = (value: number): number => {
  let digits = 0;
  while (digits < 20 && Number(value.toFixed(digits)) !== value) digits++;
  return digits;
};

const TOP = 10;
const BOTTOM = 26;
// Room per character of the axis text, in px at its size of 12px: value names are digits, category labels are words.
const NAME_CHAR = 7.4;
const LABEL_CHAR = 7.2;

type Plot = { unit: number; width: number; left: number; right: number; top: number; bottom: number; y: (value: number) => number; ticks: number[]; active: number | null };

type FrameProps = {
  label: string;
  categories: string[];
  series: ChartSeries[];
  height: number;
  format: (value: number) => string;
  /** The values the scale has to cover. */
  domain: number[];
  /** The middle of a category, from the left edge. */
  xOf: (index: number, plot: Pick<Plot, 'left' | 'right'>) => number;
  indexAt: (x: number, plot: Pick<Plot, 'left' | 'right'>) => number;
  empty?: ReactNode;
  className?: string;
  /** A line chart: its lines, dots and markers use the line colours and honour `dashed`. */
  line?: boolean;
  children: (plot: Plot) => ReactNode;
};

/** What the charts with axes share: size, scale, grid, labels, legend, tooltip, and the numbers as a table for assistive technology. */
function ChartFrame({ label, categories, series, height, format, domain, xOf, indexAt, empty, className, line, children }: FrameProps) {
  const host = useRef<HTMLDivElement>(null);
  const width = useWidth(host, 600);
  // Axis text is sized in rem, so the room kept for it beside and below the plot follows the root font size too.
  const scale = useRootSize() / 16;
  // The drawing itself is in px; on very large screens and TVs a px of it grows, so the chart keeps its proportions.
  const unit = useUnit();
  const drawnHeight = height * unit;
  const [active, setActive] = useState<number | null>(null);
  // Widths of the axis text: the widest value name, measured on a hidden copy that is never shrunk, and the last
  // category label. Neither width depends on what is made of it, so measuring cannot chase its own result.
  const sizer = useRef<SVGGElement>(null);
  const tail = useRef<SVGTextElement>(null);
  const [drawn, setDrawn] = useState({ name: 0, tail: 0 });
  const [, measureAgain] = useReducer((count: number) => count + 1, 0);
  useLayoutEffect(() => {
    const widthOf = (node: SVGTextContentElement) => (typeof node.getComputedTextLength === 'function' ? node.getComputedTextLength() : 0);
    const name = Math.max(0, ...Array.from(sizer.current?.querySelectorAll('text') ?? [], widthOf));
    const next = { name, tail: tail.current ? widthOf(tail.current) : 0 };
    // A pixel of hinting is not a change.
    setDrawn((prev) => (Math.abs(prev.name - next.name) <= 1 && Math.abs(prev.tail - next.tail) <= 1 ? prev : next));
    // The hidden copy can reach a new text size after the root has: the reduced motion rule gives it a short transition.
    const node = sizer.current;
    const settled = (event: TransitionEvent) => {
      if (event.propertyName === 'font-size') measureAgain();
    };
    node?.addEventListener('transitionend', settled);
    return () => node?.removeEventListener('transitionend', settled);
  });
  const hasData = categories.length > 0 && series.some((entry) => entry.values.some(isNumber));
  const lines = line ? '' : undefined;
  if (!hasData) {
    return (
      <div className={cx('ui-chart', className)} data-lines={lines} ref={host}>
        {empty ?? <EmptyState size="sm" icon="chart" title={`No data for ${label}`} />}
      </div>
    );
  }

  const ticks = niceTicks(Math.min(0, ...domain), Math.max(0, ...domain), height < 160 ? 2 : 4);
  // The default formatter rounds to whole numbers, so it is told what the finest tick needs. One of your own gets the value only.
  const digits = Math.max(...ticks.map(decimals));
  // As fine as the axis, and up to two decimals finer where the value has them.
  const write = (value: number) => {
    if (format !== formatNumber) return format(value);
    const exact = Number.isInteger(value) ? value : Number(value.toPrecision(15)); // 0.1 + 0.2 is 0.3
    const places = Math.max(digits, Math.min(decimals(exact), digits + 2));
    return formatNumber(Number(exact.toFixed(places)) + 0, places); // + 0: never "-0"
  };
  const names = ticks.map(write);
  const longest = Math.max(...names.map((name) => name.length));
  const need = (longest * NAME_CHAR + 10) * scale;
  // Larger text may take more of a narrow chart for its value names, up to half of it.
  const left = Math.min(width * Math.min(0.5, 0.3 * scale), need);
  // Names that still do not fit are set just small enough to; 8 is their distance from the plot.
  const space = left - 8 * unit;
  const nameWidth = drawn.name || longest * NAME_CHAR * scale;
  // Small text runs a little wider for its size than large, hence the .95. Rounded as it is written, and never
  // nothing: a chart a few px wide has no room left for names at all.
  const fit = need > left && nameWidth > space ? Math.max(0.1, Number(((space * 0.95) / nameWidth).toFixed(3))) : 1;
  const edges = { left, right: width - 8 * scale };
  const top = TOP * unit;
  const bottom = drawnHeight - BOTTOM * scale;
  const y = scaleLinear(ticks[0] as number, ticks[ticks.length - 1] as number, bottom, top);
  const plot: Plot = { ...edges, unit, width, top, bottom, y, ticks, active: active !== null && active < categories.length ? active : null };

  // As many category labels as fit without touching.
  const room = (Math.max(...categories.map((name) => name.length)) * LABEL_CHAR + 10) * scale;
  const every = Math.max(1, Math.ceil((room * categories.length) / Math.max(1, edges.right - edges.left)));
  const last = categories.length - 1 - ((categories.length - 1) % every);
  const lastWidth = drawn.tail || (categories[last]?.length ?? 0) * LABEL_CHAR * scale;
  // The last label ends at the edge of the chart where, centred on its category, it would run past it.
  const overhangs = xOf(last, edges) + lastWidth / 2 > width;

  const onPointer = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    setActive(Math.min(categories.length - 1, Math.max(0, indexAt(event.clientX - box.left, edges))));
  };
  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    const last = categories.length - 1;
    const moves: Record<string, number | null> = {
      ArrowRight: plot.active === null ? 0 : Math.min(last, plot.active + 1),
      ArrowLeft: plot.active === null ? last : Math.max(0, plot.active - 1),
      Home: 0,
      End: last,
    };
    const next = moves[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
  };

  const at = plot.active === null ? 0 : xOf(plot.active, edges);
  return (
    <div className={cx('ui-chart', className)} data-lines={lines}>
      {series.length > 1 ? (
        <ul className="ui-chart-legend" aria-hidden="true">
          {series.map((entry, index) => (
            <li key={entry.label}>
              <i data-series={colorOf(entry.color, index)} data-dashed={line && entry.dashed ? '' : undefined} />
              {entry.label}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="ui-chart-plot" ref={host}>
        <svg
          className="ui-chart-svg"
          width={width}
          height={drawnHeight}
          viewBox={`0 0 ${width} ${drawnHeight}`}
          role="img"
          aria-label={label}
          tabIndex={0}
          onPointerMove={onPointer}
          onPointerDown={onPointer}
          onPointerLeave={() => setActive(null)}
          onBlur={() => setActive(null)}
          onKeyDown={onKeyDown}
        >
          <g ref={sizer} className="ui-chart-sizer" aria-hidden="true">
            {names.map((name, index) => (
              <text key={index}>{name}</text>
            ))}
          </g>
          {ticks.map((tick, index) => (
            <g key={tick}>
              <line className="ui-chart-grid" data-zero={tick === 0 ? '' : undefined} x1={left} x2={edges.right} y1={Math.round(y(tick)) + 0.5} y2={Math.round(y(tick)) + 0.5} />
              <text className="ui-chart-axis" x={left - 8 * unit} y={y(tick)} dy=".34em" textAnchor="end" style={fit < 1 ? { fontSize: `calc(var(--font-size-12) * ${fit})` } : undefined}>
                {names[index]}
              </text>
            </g>
          ))}
          {categories.map((name, index) =>
            index % every === 0 ? (
              <text
                key={index}
                ref={index === last ? tail : undefined}
                className="ui-chart-axis"
                x={index === last && overhangs ? width : xOf(index, edges)}
                y={drawnHeight - 7 * unit}
                textAnchor={index === last && overhangs ? 'end' : 'middle'}
                data-active={plot.active === index ? '' : undefined}
              >
                {name}
              </text>
            ) : null,
          )}
          {children(plot)}
        </svg>
        {plot.active !== null ? (
          <div className="ui-chart-tip" role="status" data-side={at > width / 2 ? 'left' : 'right'} style={{ left: at }}>
            <div className="ui-chart-tip-title">{categories[plot.active]}</div>
            {series.map((entry, index) => {
              const value = entry.values[plot.active as number];
              return (
                <div className="ui-chart-tip-row" key={entry.label}>
                  <i data-series={colorOf(entry.color, index)} data-dashed={line && entry.dashed ? '' : undefined} />
                  <span>{entry.label}</span>
                  <b>{isNumber(value) ? write(value) : '–'}</b>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
      <div className="ui-hidden">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Category</th>
              {series.map((entry) => (
                <th key={entry.label} scope="col">
                  {entry.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {categories.map((name, row) => (
              <tr key={row}>
                <th scope="row">{name}</th>
                {series.map((entry) => {
                  const value = entry.values[row];
                  return <td key={entry.label}>{isNumber(value) ? write(value) : '–'}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export type ChartProps = {
  /** What the chart shows; it is its text alternative. */
  label: string;
  categories: string[];
  series: ChartSeries[];
  height?: number;
  format?: (value: number) => string;
  /** What stands in for the chart when it has no data. */
  empty?: ReactNode;
  className?: string;
};

/** The runs of points without a gap between them. */
function runs(values: Array<number | null>): Array<Array<{ index: number; value: number }>> {
  const all: Array<Array<{ index: number; value: number }>> = [];
  let open: Array<{ index: number; value: number }> | null = null;
  values.forEach((value, index) => {
    if (!isNumber(value)) {
      open = null;
      return;
    }
    if (!open) {
      open = [];
      all.push(open);
    }
    open.push({ index, value });
  });
  return all;
}

/** Change over time, for up to about four series. A missing value leaves a gap; a point on its own is a dot. */
export function LineChart({ series, categories, area = false, format = formatNumber, height = 240, ...rest }: ChartProps & { /** A wash of colour under the line; for one series. */ area?: boolean }) {
  const unit = useUnit();
  const inset = 12 * unit;
  const step = (plot: Pick<Plot, 'left' | 'right'>) => (categories.length > 1 ? (plot.right - plot.left - 2 * inset) / (categories.length - 1) : 0);
  const xOf = (index: number, plot: Pick<Plot, 'left' | 'right'>) => (categories.length > 1 ? plot.left + inset + index * step(plot) : (plot.left + plot.right) / 2);
  return (
    <ChartFrame
      {...rest}
      series={series}
      categories={categories}
      format={format}
      height={height}
      line
      domain={series.flatMap((entry) => entry.values.filter(isNumber))}
      xOf={xOf}
      indexAt={(x, plot) => (categories.length > 1 ? Math.round((x - plot.left - inset) / step(plot)) : 0)}
    >
      {(plot) => (
        <>
          {plot.active !== null ? <line className="ui-chart-cross" x1={xOf(plot.active, plot)} x2={xOf(plot.active, plot)} y1={plot.top} y2={plot.bottom} /> : null}
          {series.map((entry, index) => (
            <g key={entry.label} data-series={colorOf(entry.color, index)}>
              {runs(entry.values).map((run) => {
                const points = run.map((point) => `${xOf(point.index, plot).toFixed(1)} ${plot.y(point.value).toFixed(1)}`);
                const start = run[0] as { index: number; value: number };
                const end = run[run.length - 1] as { index: number; value: number };
                if (run.length === 1) return <circle key={start.index} className="ui-chart-dot" cx={xOf(start.index, plot)} cy={plot.y(start.value)} r={4 * plot.unit} />;
                return (
                  <g key={start.index}>
                    {area ? <path className="ui-chart-area" d={`M${points.join('L')}L${xOf(end.index, plot).toFixed(1)} ${plot.y(0).toFixed(1)}L${xOf(start.index, plot).toFixed(1)} ${plot.y(0).toFixed(1)}Z`} /> : null}
                    <path className="ui-chart-line" data-dashed={entry.dashed ? '' : undefined} d={`M${points.join('L')}`} />
                  </g>
                );
              })}
              {plot.active !== null && isNumber(entry.values[plot.active]) ? <circle className="ui-chart-dot" cx={xOf(plot.active, plot)} cy={plot.y(entry.values[plot.active] as number)} r={4.5 * plot.unit} /> : null}
            </g>
          ))}
        </>
      )}
    </ChartFrame>
  );
}

/** A bar from `base` to `end` in px, with its far end round by up to `radius` and square where it stands. */
function barPath(x: number, width: number, base: number, end: number, radius: number): string {
  const size = Math.abs(end - base);
  const r = Math.min(radius, size, width / 2);
  const turn = end <= base ? r : -r;
  return `M${x} ${base}V${end + turn}Q${x} ${end} ${x + r} ${end}H${x + width - r}Q${x + width} ${end} ${x + width} ${end + turn}V${base}Z`;
}

/** Amounts side by side, or stacked where the parts add up to a whole. */
export function BarChart({ series, categories, stacked = false, format = formatNumber, height = 240, ...rest }: ChartProps & { stacked?: boolean }) {
  const band = (plot: Pick<Plot, 'left' | 'right'>) => (plot.right - plot.left) / Math.max(1, categories.length);
  const sums = categories.flatMap((_, index) => {
    const values = series.map((entry) => entry.values[index]).filter(isNumber);
    return [values.filter((value) => value > 0).reduce((sum, value) => sum + value, 0), values.filter((value) => value < 0).reduce((sum, value) => sum + value, 0)];
  });
  return (
    <ChartFrame
      {...rest}
      series={series}
      categories={categories}
      format={format}
      height={height}
      domain={stacked ? sums : series.flatMap((entry) => entry.values.filter(isNumber))}
      xOf={(index, plot) => plot.left + (index + 0.5) * band(plot)}
      indexAt={(x, plot) => Math.floor((x - plot.left) / band(plot))}
    >
      {(plot) => {
        const slot = band(plot);
        const columns = stacked ? 1 : series.length;
        const gap = 2 * plot.unit;
        const thick = Math.max(1, Math.min(24 * plot.unit, (slot * 0.72 - gap * (columns - 1)) / columns));
        const group = thick * columns + gap * (columns - 1);
        return categories.map((_, index) => {
          const x = plot.left + (index + 0.5) * slot - group / 2;
          let up = 0;
          let down = 0;
          const drawn = series.flatMap((entry, at) => {
            const value = entry.values[index];
            return isNumber(value) && value !== 0 ? [{ at, value, color: colorOf(entry.color, at) }] : [];
          });
          const lastUp = drawn.findLast((bar) => bar.value > 0)?.at;
          const lastDown = drawn.findLast((bar) => bar.value < 0)?.at;
          return (
            <g key={index} data-dim={plot.active !== null && plot.active !== index ? '' : undefined}>
              {plot.active === index ? <rect className="ui-chart-band" x={plot.left + index * slot} y={plot.top} width={slot} height={plot.bottom - plot.top} rx={6 * plot.unit} /> : null}
              {drawn.map(({ at, value, color }) => {
                if (!stacked) return <path key={at} className="ui-chart-bar" data-series={color} d={barPath(x + at * (thick + gap), thick, plot.y(0), plot.y(value), 4 * plot.unit)} />;
                const from = value > 0 ? up : down;
                if (value > 0) up += value;
                else down += value;
                const base = plot.y(from) + (from === 0 ? 0 : value > 0 ? -gap : gap);
                const end = plot.y(from + value);
                // A part thinner than the gap has no room left to be drawn; its value stays in the tooltip and the table.
                if (value > 0 ? end >= base : end <= base) return null;
                return <path key={at} className="ui-chart-bar" data-series={color} d={barPath(x, thick, base, end, at === (value > 0 ? lastUp : lastDown) ? 4 * plot.unit : 0)} />;
              })}
            </g>
          );
        });
      }}
    </ChartFrame>
  );
}

export type SparklineProps = { label: string; values: number[]; width?: number; height?: number; tone?: 'accent' | 'positive' | 'danger' | 'neutral'; className?: string };

/** The shape of a trend in a row or a tile. It stretches to the width it is given. */
export function Sparkline({ label, values, width = 120, height = 32, tone = 'accent', className }: SparklineProps) {
  const unit = useUnit();
  const known = values.filter(isNumber);
  if (!known.length) return null;
  const wide = width * unit;
  const tall = height * unit;
  const edge = 4 * unit;
  const low = Math.min(...known);
  const high = Math.max(...known);
  const y = (value: number) => (high === low ? tall / 2 : scaleLinear(low, high, tall - edge, edge)(value));
  const x = (index: number) => (known.length > 1 ? scaleLinear(0, known.length - 1, edge, wide - edge)(index) : wide / 2);
  const last = known.length - 1;
  return (
    <svg className={cx('ui-spark', className)} data-tone={tone} viewBox={`0 0 ${wide} ${tall}`} width={wide} height={tall} role="img" aria-label={label}>
      {last > 0 ? <path className="ui-chart-line" d={`M${known.map((value, index) => `${x(index).toFixed(1)} ${y(value).toFixed(1)}`).join('L')}`} /> : null}
      <circle className="ui-spark-dot" cx={x(last)} cy={y(known[last] as number)} r={2.5 * unit} />
    </svg>
  );
}

export type Part = { label: string; value: number; color?: number };

/** Parts of a whole with those that have no colour left added up as "Other". */
export function foldParts(items: Part[], max = CHART_COLORS): Part[] {
  const real = items.filter((item) => isNumber(item.value) && item.value > 0);
  if (real.length <= max) return real;
  const rest = real.slice(max - 1);
  return [...real.slice(0, max - 1), { label: 'Other', value: rest.reduce((sum, item) => sum + item.value, 0), color: CHART_COLORS + 1 }];
}

export type DonutChartProps = {
  label: string;
  items: Part[];
  size?: number;
  format?: (value: number) => string;
  /** In the middle: the total by default. */
  children?: ReactNode;
  empty?: ReactNode;
  className?: string;
};

/** How a whole splits into a few parts. The list beside it names each part and its share. */
export function DonutChart({ label, items, size = 168, format = formatNumber, children, empty, className }: DonutChartProps) {
  const [active, setActive] = useState<number | null>(null);
  const parts = foldParts(items);
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  if (total <= 0) return <div className={cx('ui-chart', className)}>{empty ?? <EmptyState size="sm" icon="pie" title={`No data for ${label}`} />}</div>;
  const thickness = Math.round(size * 0.13);
  const radius = (size - thickness) / 2 - 2;
  const round = 2 * Math.PI * radius;
  const gap = parts.length > 1 ? 2 : 0;
  let before = 0;
  const shown = active === null ? null : parts[active];
  return (
    <div className={cx('ui-donut', className)}>
      <div className="ui-donut-ring" style={{ '--_donut-size': `${size / 16}rem` } as CSSProperties}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${label}: ${parts.map((part) => `${part.label} ${formatPercent(part.value / total, 0)}`).join(', ')}`}>
          {parts.map((part, index) => {
            const length = (part.value / total) * round;
            const offset = before;
            before += length;
            return (
              <circle
                key={part.label}
                className="ui-donut-part"
                data-series={colorOf(part.color, index)}
                data-dim={active !== null && active !== index ? '' : undefined}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                strokeWidth={thickness}
                strokeDasharray={`${Math.max(0.5, length - gap)} ${round}`}
                strokeDashoffset={-offset}
                onPointerEnter={() => setActive(index)}
                onPointerLeave={() => setActive(null)}
              />
            );
          })}
        </svg>
        <div className="ui-donut-middle">
          {shown ? (
            <>
              <b>{format(shown.value)}</b>
              <span>{shown.label}</span>
            </>
          ) : (
            (children ?? (
              <>
                <b>{format(total)}</b>
                <span>Total</span>
              </>
            ))
          )}
        </div>
      </div>
      <ul className="ui-donut-list">
        {parts.map((part, index) => (
          <li key={part.label} data-dim={active !== null && active !== index ? '' : undefined} onPointerEnter={() => setActive(index)} onPointerLeave={() => setActive(null)}>
            <i data-series={colorOf(part.color, index)} />
            <span title={part.label}>{part.label}</span>
            <b>{format(part.value)}</b>
            <small>{formatPercent(part.value / total, 0)}</small>
          </li>
        ))}
      </ul>
    </div>
  );
}

export type BarListProps = { label: string; items: Array<{ label: string; value: number; href?: string }>; format?: (value: number) => string; className?: string };

/** A ranking: names with a bar behind each figure. For long names, where columns would not fit them. */
export function BarList({ label, items, format = formatNumber, className }: BarListProps) {
  const most = Math.max(0, ...items.map((item) => item.value));
  if (!items.length) return <EmptyState size="sm" icon="chart" title={`No data for ${label}`} />;
  return (
    <ul className={cx('ui-bars', className)} aria-label={label}>
      {items.map((item) => (
        <li key={item.label}>
          <span className="ui-bars-name" title={item.label}>
            {item.href ? <a href={item.href}>{item.label}</a> : item.label}
          </span>
          <b>{format(item.value)}</b>
          <span className="ui-bars-rail" aria-hidden="true">
            <i style={{ width: `${most > 0 ? Math.max(0, item.value / most) * 100 : 0}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}
