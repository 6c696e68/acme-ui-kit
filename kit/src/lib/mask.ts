/** Puts characters into a pattern: "#" takes a digit, everything else is written between them. */
export function applyMask(raw: string, pattern: string): string {
  let at = 0;
  let out = '';
  for (const slot of pattern) {
    if (at >= raw.length) break;
    out += slot === '#' ? raw[at++] : slot;
  }
  return out;
}

export const maskLength = (pattern: string): number => pattern.split('#').length - 1;

export const digitsOf = (text: string): string => text.replace(/\D/g, '');

/** Where the caret goes so that `count` digits are before it. */
export function caretAfter(text: string, count: number): number {
  let seen = 0;
  for (let index = 0; index < text.length; index++) {
    if (seen === count) return index;
    if (/\d/.test(text[index] as string)) seen++;
  }
  return text.length;
}

/** Whether the digits of a card number add up (Luhn): catches most typing mistakes. */
export function isCardNumber(digits: string): boolean {
  if (!/^\d{13,19}$/.test(digits) || /^0+$/.test(digits)) return false;
  const sum = [...digits].reverse().reduce((total, digit, index) => {
    const value = Number(digit) * (index % 2 ? 2 : 1);
    return total + (value > 9 ? value - 9 : value);
  }, 0);
  return sum % 10 === 0;
}

/** Whether "MMYY" is a month that has not ended. */
export function isExpiry(digits: string, today: Date = new Date()): boolean {
  if (!/^\d{4}$/.test(digits)) return false;
  const month = Number(digits.slice(0, 2));
  return month >= 1 && month <= 12 && new Date(2000 + Number(digits.slice(2)), month, 1) > today;
}

export const isEmail = (text: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(text.trim());

/**
 * Reads an amount as integer minor units without going through a fraction: "1,234.5" is 123450. `null` when it
 * is not an amount.
 */
export function parseMoney(text: string): number | null {
  const match = /^(-?)(\d[\d,\s]*)?(?:\.(\d{0,2}))?$/.exec(text.trim());
  if (!match || (!match[2] && !match[3])) return null;
  const amount = Number(digitsOf(match[2] ?? '0') + (match[3] ?? '').padEnd(2, '0'));
  return Number.isSafeInteger(amount) ? (match[1] ? -amount : amount) || 0 : null;
}

/** 123450 -> "1,234.50". */
export const writeMoney = (minorUnits: number): string => {
  const digits = String(Math.abs(minorUnits)).padStart(3, '0');
  return `${minorUnits < 0 ? '-' : ''}${digits.slice(0, -2).replace(/\B(?=(\d{3})+$)/g, ',')}.${digits.slice(-2)}`;
};

/** How hard a password is to guess, 0 to 4. Length counts most; one kind of character or a repeated one does not go far. */
export function passwordScore(text: string): 0 | 1 | 2 | 3 | 4 {
  if (text.length < 8) return text ? 1 : 0;
  if (new Set(text).size < 5) return 1;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^a-zA-Z\d]/].filter((kind) => kind.test(text)).length;
  const points = (text.length >= 16 ? 3 : text.length >= 12 ? 2 : 1) + (kinds >= 3 ? 1 : 0) + (kinds >= 2 && text.length >= 10 ? 1 : 0);
  return Math.min(4, Math.max(2, points)) as 2 | 3 | 4;
}
