/** A number is px that grows with the text on very large screens and TVs; a string is taken as written. */
export function length(value: number | string): string;
export function length(value: number | string | undefined): string | undefined;
export function length(value: number | string | undefined): string | undefined {
  return typeof value === 'number' ? `calc(${value} * var(--ui-unit))` : value;
}
