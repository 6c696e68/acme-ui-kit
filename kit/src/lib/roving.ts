export type Orientation = 'horizontal' | 'vertical' | 'both';

export type RovingOptions = {
  count: number;
  index: number;
  orientation?: Orientation;
  loop?: boolean;
  isDisabled?: (index: number) => boolean;
};

/** The next enabled index from `from` in the direction of `step`, or `from` when there is none. */
export function moveIndex(from: number, step: 1 | -1, options: Pick<RovingOptions, 'count' | 'loop' | 'isDisabled'>): number {
  const { count, loop = true, isDisabled = () => false } = options;
  if (count <= 0) return -1;
  let at = from;
  for (let tries = 0; tries < count; tries++) {
    at += step;
    if (at < 0 || at >= count) {
      if (!loop) return from;
      at = (at + count) % count;
    }
    if (!isDisabled(at)) return at;
  }
  return from;
}

/** The first or last enabled index. */
export function edgeIndex(edge: 'first' | 'last', options: Pick<RovingOptions, 'count' | 'isDisabled'>): number {
  const { count, isDisabled = () => false } = options;
  if (edge === 'first') {
    for (let i = 0; i < count; i++) if (!isDisabled(i)) return i;
  } else {
    for (let i = count - 1; i >= 0; i--) if (!isDisabled(i)) return i;
  }
  return -1;
}

/**
 * Arrow-key movement inside a group (tabs, radios, menus, options). Returns the index the key leads to,
 * or null when the key does not move within the group.
 */
export function rovingKey(key: string, options: RovingOptions): number | null {
  const { index, orientation = 'horizontal' } = options;
  const forward = (orientation !== 'vertical' && key === 'ArrowRight') || (orientation !== 'horizontal' && key === 'ArrowDown');
  const back = (orientation !== 'vertical' && key === 'ArrowLeft') || (orientation !== 'horizontal' && key === 'ArrowUp');
  if (forward) return moveIndex(index, 1, options);
  if (back) return moveIndex(index, -1, options);
  if (key === 'Home') return edgeIndex('first', options);
  if (key === 'End') return edgeIndex('last', options);
  return null;
}
