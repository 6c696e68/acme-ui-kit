import { expect, it } from 'vitest';
// @ts-expect-error Node builtins are available in the test runner; the kit's browser types do not declare them.
import { readFileSync } from 'node:fs';
// @ts-expect-error Node builtins are available in the test runner; the kit's browser types do not declare them.
import { dirname, resolve } from 'node:path';
// @ts-expect-error Node builtins are available in the test runner; the kit's browser types do not declare them.
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');

// The hit area moves with the button, so a lift makes it flicker when the pointer rests on its lower edge.
it.each([
  ['kit/src/components/button.css', /\.ui-button/],
  ['styles.css', /\.download-|\.get\b/],
  ['relay.css', /\.dt-/],
])('keeps the buttons of %s in place under the pointer', (file, button) => {
  const css: string = readFileSync(resolve(root, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const hovers = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, selector = '']) => selector.includes(':hover') && button.test(selector));
  expect(hovers.length).toBeGreaterThan(0);
  expect(hovers.filter(([, , body = '']) => /(^|[\s;])(transform|translate|scale|top|margin[\w-]*)\s*:/.test(body)).map(([, selector = '']) => selector.trim())).toEqual([]);
});
