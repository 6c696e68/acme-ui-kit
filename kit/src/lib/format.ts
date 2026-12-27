import { MONTHS, compareDays, startOfDay } from './dates';

const LOCALE = 'en-US';

/** 1284500 -> "1,284,500". */
export const formatNumber = (value: number, digits = 0): string =>
  new Intl.NumberFormat(LOCALE, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);

/** 1284500 -> "1.3M". */
export const formatCompact = (value: number): string => new Intl.NumberFormat(LOCALE, { notation: 'compact', maximumFractionDigits: 1 }).format(value);

/** Money is kept in integer minor units (cents); only the display divides. */
export const formatCurrency = (minorUnits: number, currency = 'USD'): string =>
  new Intl.NumberFormat(LOCALE, { style: 'currency', currency }).format(minorUnits / 100);

/** 0.1234 -> "12.3%". */
export const formatPercent = (ratio: number, digits = 1): string => `${formatNumber(ratio * 100, digits)}%`;

/** "Mar 4, 2026"; with `long` "March 4, 2026". */
export function formatDate(value: Date, long = false): string {
  const month = MONTHS[value.getMonth()] as string;
  return `${long ? month : month.slice(0, 3)} ${value.getDate()}, ${value.getFullYear()}`;
}

/** "9:05 AM". */
export function formatTime(value: Date): string {
  const hours = value.getHours();
  return `${hours % 12 || 12}:${String(value.getMinutes()).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`;
}

/** "just now", "5 min ago", "2 h ago", "yesterday", "3 d ago", then the date. */
export function formatRelative(value: Date, now: Date = new Date()): string {
  const seconds = Math.round((now.getTime() - value.getTime()) / 1000);
  if (seconds < 0) return formatDate(value);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  const days = Math.round(compareDays(startOfDay(now), startOfDay(value)) / 86_400_000);
  if (days === 0) return `${Math.floor(seconds / 3600)} h ago`;
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} d ago`;
  return formatDate(value);
}

/** 1536 -> "1.5 KB". */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${value < 10 ? value.toFixed(1) : Math.round(value)} ${units[unit]}`;
}

/** The letters an avatar shows: the first letters of the first two words; "?" for an empty name. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '?';
  return words
    .slice(0, 2)
    .map((word) => [...word][0] ?? '')
    .join('')
    .toUpperCase();
}

// Letters that are not a base letter plus an accent, so normalising does not split them.
const FOLDED: Record<string, string> = { đ: 'd', ø: 'o', ł: 'l', ı: 'i', æ: 'ae', œ: 'oe', ß: 'ss' };

/** Lower case without accents, for matching what people type ("nguyen" finds "Nguyễn", "osterg" finds "Østergård"). */
export const foldText = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[đøłıæœß]/g, (letter) => FOLDED[letter] ?? letter);

/** A stable index into a palette of `count` entries for a name. */
export function hashIndex(text: string, count: number): number {
  let hash = 0;
  for (const char of text) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  return count > 0 ? hash % count : 0;
}
