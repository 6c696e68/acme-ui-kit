import { describe, expect, it } from 'vitest';
import { length } from './length';

describe('length', () => {
  it('writes a number as px that follow --ui-unit and leaves a string as it is', () => {
    expect(length(120)).toBe('calc(120 * var(--ui-unit))');
    expect(length('30%')).toBe('30%');
    expect(length(undefined)).toBeUndefined();
  });
});
