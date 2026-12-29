import { useSyncExternalStore } from 'react';

/** What a browser uses when nobody says otherwise; it stands in where there is no document. */
const DEFAULT_SIZE = 16;

const measure = (): number =>
  typeof document === 'undefined' ? DEFAULT_SIZE : parseFloat(getComputedStyle(document.documentElement).fontSize) || DEFAULT_SIZE;

const listeners = new Set<() => void>();
let observer: MutationObserver | null = null;
/** The size as last measured, while somebody listens; null otherwise. */
let current: { size: number; unit: number; screen: string | null } | null = null;

/** --ui-unit of <html> in px. A custom property is read as it was written, so rem is worked out here. */
function measureUnit(): number {
  if (typeof document === 'undefined') return 1;
  const written = getComputedStyle(document.documentElement).getPropertyValue('--ui-unit').trim();
  // The tokens write a length, or the larger of two: max(1px, .0625rem).
  const list = /^max\((.*)\)$/.exec(written)?.[1] ?? written;
  const lengths = list.split(',').map((length) => (parseFloat(length) || 0) * (length.trim().endsWith('rem') ? measure() : 1));
  return Math.max(...lengths) || 1;
}

const measureScreen = (): string | null => (typeof document === 'undefined' ? null : document.documentElement.getAttribute('data-screen'));

function check(): void {
  const size = measure();
  const unit = measureUnit();
  const screen = measureScreen();
  if (size === current?.size && unit === current.unit && screen === current.screen) return;
  current = { size, unit, screen };
  listeners.forEach((listener) => listener());
}

/**
 * A transition on <html> (the reduced motion rule of the kit gives every element a very short one) still reports
 * the old size when the attribute is written; the new one is there when it ends.
 */
function settled(event: Event): void {
  if (event.target === document.documentElement) check();
}

function subscribe(listener: () => void): () => void {
  if (listeners.size === 0) {
    current = { size: measure(), unit: measureUnit(), screen: measureScreen() };
    observer = new MutationObserver(check);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-scale', 'data-screen', 'style', 'class'] });
    window.addEventListener('resize', check);
    document.documentElement.addEventListener('transitionend', settled);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    observer?.disconnect();
    observer = null;
    current = null;
    window.removeEventListener('resize', check);
    document.documentElement.removeEventListener('transitionend', settled);
  };
}

const snapshot = (): number => current?.size ?? measure();
const serverSnapshot = (): number => DEFAULT_SIZE;
const unitSnapshot = (): number => current?.unit ?? measureUnit();
const serverUnitSnapshot = (): number => 1;
const screenSnapshot = (): string | null => (current ? current.screen : measureScreen());
const serverScreenSnapshot = (): null => null;
const ignore = (): (() => void) => () => {};

/**
 * The font size of <html> in px, that is, what 1rem is. It renders again when that changes: with the size of the
 * interface (data-scale, data-screen), with a style or class of <html>, and on a resize of the window. Use it
 * where a drawing is laid out in px and has to follow text that is sized in rem. With `enabled` false it
 * neither listens nor measures, and gives 16.
 */
export function useRootSize(enabled = true): number {
  return useSyncExternalStore(enabled ? subscribe : ignore, enabled ? snapshot : serverSnapshot, serverSnapshot);
}

/**
 * What --ui-unit of <html> is in px: 1, and on very large screens and TVs what grows with the text. It follows the
 * same changes as useRootSize. Use it for the lengths of a drawing that are given in px. With `enabled` false it
 * neither listens nor measures, and gives 1.
 */
export function useUnit(enabled = true): number {
  return useSyncExternalStore(enabled ? subscribe : ignore, enabled ? unitSnapshot : serverUnitSnapshot, serverUnitSnapshot);
}

/**
 * data-screen of <html>. The TV screen moves things even where the root size and the unit stay as they were: its
 * safe area pushes them away from the edges.
 */
export function useScreenMode(enabled = true): string | null {
  return useSyncExternalStore(enabled ? subscribe : ignore, enabled ? screenSnapshot : serverScreenSnapshot, serverScreenSnapshot);
}
