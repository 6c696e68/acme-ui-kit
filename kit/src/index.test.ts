/// <reference types="vite/client" />
import { expect, test } from 'vitest';
import * as kit from './index';

// lib/appearance.ts stays inside the kit: the shape of its table may change, useTheme is the way in.
const modules = import.meta.glob<Record<string, unknown>>(['./components/**/*.{ts,tsx}', './lib/*.ts', './templates/*.{ts,tsx}', '!./lib/appearance.ts', '!./**/*.test.*'], { eager: true });

test('the entry passes on everything the modules export', () => {
  expect(Object.keys(modules).length).toBeGreaterThan(80);
  const missing = Object.entries(modules).flatMap(([path, module]) => Object.keys(module).filter((name) => !(name in kit)).map((name) => `${path}: ${name}`));
  expect(missing).toEqual([]);
});
