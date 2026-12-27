/** Removes the noise of binary fractions: 0.30000000000000004 becomes 0.3. */
const clean = (value: number): number => Number(value.toPrecision(12));

/** About `count` round steps that cover `min` to `max`. */
export function niceTicks(min: number, max: number, count = 4): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max) || max < min) return [0, 1];
  if (min === max) return min === 0 ? [0, 1] : min > 0 ? niceTicks(0, max, count) : niceTicks(min, 0, count);
  const rough = (max - min) / Math.max(1, count);
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = ([1, 2, 2.5, 5, 10].find((factor) => factor * power >= rough * 0.999999) ?? 10) * power;
  const first = Math.floor(clean(min / step));
  const last = Math.ceil(clean(max / step));
  return Array.from({ length: last - first + 1 }, (_, index) => clean((first + index) * step) || 0);
}

/** Maps a value of the domain to the range; an empty domain maps to the start. */
export const scaleLinear =
  (from: number, to: number, start: number, end: number) =>
  (value: number): number =>
    to === from ? start : start + ((value - from) / (to - from)) * (end - start);
