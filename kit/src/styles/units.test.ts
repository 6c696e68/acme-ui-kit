import { describe, expect, it } from 'vitest';
// @ts-expect-error Node builtins are available in the test runner; the kit's browser types do not declare them.
import { readdirSync, readFileSync } from 'node:fs';
// @ts-expect-error Node builtins are available in the test runner; the kit's browser types do not declare them.
import { dirname, join, relative, resolve, sep } from 'node:path';
// @ts-expect-error Node builtins are available in the test runner; the kit's browser types do not declare them.
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../../..');
const srcRoot = join(repoRoot, 'kit/src');

function collect(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry: { name: string; isDirectory(): boolean }) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? collect(path) : [path];
  });
}

const files = new Map<string, string>();
for (const path of collect(srcRoot)) {
  if (!/\.(css|ts|tsx)$/.test(path)) continue;
  files.set(relative(repoRoot, path).split(sep).join('/'), readFileSync(path, 'utf8'));
}
const tokensCss = readFileSync(join(repoRoot, 'tokens.css'), 'utf8');

const cssFiles = [...files].filter(([path]) => path.endsWith('.css'));
const scriptFiles = [...files].filter(([path]) => /\.(ts|tsx)$/.test(path));

const PX = /\d*\.?\d+px\b/i;
const ROOT_FONT_SIZE = /(?<![\w-])font-size\s*:/;
const blankComments = (text: string): string => text.replace(/\/\*[\s\S]*?\*\//g, (match) => match.replace(/[^\n]/g, ' '));
const lineAt = (text: string, index: number): number => text.slice(0, index).split('\n').length;

/** Where the block that opens at or after `from` closes. */
function blockEnd(text: string, from: number): number {
  let depth = 0;
  for (let at = text.indexOf('{', from); at >= 0 && at < text.length; at++) {
    if (text[at] === '{') depth++;
    else if (text[at] === '}' && --depth === 0) return at;
  }
  return text.length;
}

function get(path: string): string {
  const text = files.get(path);
  if (text === undefined) throw new Error(`${path} is missing from the scanned sources`);
  return text;
}

describe('units', () => {
  it('keeps type and control tokens in rem', () => {
    const path = 'kit/src/styles/tokens.kit.css';
    const text = blankComments(get(path));
    const problems: string[] = [];
    // The touch block alone may give a control a floor in px: max(2.5rem, 40px).
    const coarse = text.search(/@media \(hover: none\) and \(pointer: coarse\)/);
    for (const match of text.matchAll(/(--(?:font-size|ui-control)-[a-z0-9-]+)\s*:\s*([^;{}]+);/g)) {
      const floored = coarse >= 0 && match.index > coarse && match.index < blockEnd(text, coarse) && /^--ui-control-/.test(match[1] ?? '');
      const value = floored ? (match[2] ?? '').replace(/max\([\d.]+rem,\s*[\d.]+px\)/g, '') : (match[2] ?? '');
      if (PX.test(value)) problems.push(`${path}:${lineAt(text, match.index)} ${match[1]} is in px`);
    }
    expect(problems).toEqual([]);
  });

  it('keeps a px floor of a size in the touch blocks', () => {
    const problems: string[] = [];
    for (const [path, source] of cssFiles) {
      const text = blankComments(source);
      const touch = [...text.matchAll(/@media[^{]*\(hover: none\) and \(pointer: coarse\)[^{]*\{/g)].map((match) => [match.index, blockEnd(text, match.index)] as const);
      for (const match of text.matchAll(/max\(\s*[\d.]+rem\s*,\s*[\d.]+px\s*\)/g)) {
        if (!touch.some(([from, to]) => match.index > from && match.index < to)) problems.push(`${path}:${lineAt(text, match.index)} ${match[0]} outside a touch block`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('raises the small type steps at the small size, whose root is 14.4px', () => {
    const block = /html\[data-scale=small\]\s*\{([^{}]*)\}/.exec(blankComments(get('kit/src/styles/tokens.kit.css')))?.[1] ?? '';
    const px = Object.fromEntries([...block.matchAll(/--font-size-(\d+)\s*:\s*([\d.]+)rem/g)].map((match) => [match[1], Math.round(Number(match[2]) * 14.4 * 100) / 100]));
    expect(px).toEqual({ 10: 10, 11: 11, 12: 12, 13: 12, 14: 13 });
  });

  it('gives a finger its floor in every touch block that needs one', () => {
    const floors: string[] = [];
    for (const [path, source] of cssFiles) {
      const text = blankComments(source);
      for (const block of text.matchAll(/@media[^{]*\(hover: none\) and \(pointer: coarse\)[^{]*\{/g)) {
        for (const rule of text.slice(block.index + block[0].length, blockEnd(text, block.index)).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
          for (const [declaration] of (rule[2] ?? '').matchAll(/[\w-]+\s*:[^;]*max\(\s*[\d.]+rem\s*,\s*[\d.]+px\s*\)/g)) {
            floors.push(`${path.split('/').pop()} ${(rule[1] ?? '').trim().split(/\s*,\s*/).pop()} { ${declaration} }`);
          }
        }
      }
    }
    expect(floors.sort()).toEqual([
      'date.css .ui-calendar .ui-button.ui-calendar-nav { height: max(2.5rem, 40px) }',
      'date.css .ui-calendar .ui-button.ui-calendar-nav { width: max(2.5rem, 40px) }',
      'date.css .ui-calendar-day { --_half: max(1.25rem, 20px) }',
      'date.css .ui-calendar-day { height: max(2.5rem, 40px) }',
      'date.css .ui-calendar-week { grid-template-columns: repeat(7, minmax(0, max(2.5rem, 40px) }',
      'date.css .ui-date-preset { min-height: max(2.5rem, 40px) }',
      'dialog.css .ui-palette-item { min-height: max(2.5rem, 40px) }',
      'nav.css .ui-tabs[data-variant=line] .ui-tab { height: max(2.625rem, 40px) }',
      'select.css .ui-option { min-height: max(2.5rem, 40px) }',
      'shell.css .ui-sidebar-item { min-height: max(2.5rem, 40px) }',
      'tokens.kit.css html[data-scale=small] { --ui-control-large: max(3rem, 44px) }',
      'tokens.kit.css html[data-scale=small] { --ui-control-medium: max(2.5rem, 40px) }',
    ]);
  });

  it('overrides every font-size step of tokens.css in tokens.kit.css', () => {
    const path = 'kit/src/styles/tokens.kit.css';
    const text = blankComments(get(path));
    const steps = new Set([...tokensCss.matchAll(/--font-size-(\d+)\s*:/g)].map((match) => match[1]));
    const overridden = new Set([...text.matchAll(/--font-size-(\d+)\s*:/g)].map((match) => match[1]));
    const rootAt = text.search(/:root\s*\{/);
    const line = rootAt >= 0 ? lineAt(text, rootAt) : 1;
    const problems = [...steps]
      .filter((step) => !overridden.has(step))
      .map((step) => `${path}:${line} --font-size-${step} from tokens.css is missing from the override`);
    expect(problems).toEqual([]);
  });

  it('uses em for @media width queries', () => {
    const problems: string[] = [];
    for (const [path, source] of cssFiles) {
      const text = blankComments(source);
      for (const match of text.matchAll(/@media\b([^{]*)\{/g)) {
        const query = match[1] ?? '';
        if (/\b(?:width|inline-size)\b/i.test(query) && PX.test(query)) {
          problems.push(`${path}:${lineAt(text, match.index)} @media width query uses px`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it('uses rem for @container width queries, not em or px', () => {
    const problems: string[] = [];
    for (const [path, source] of cssFiles) {
      const text = blankComments(source);
      for (const match of text.matchAll(/@container\b([^{]*)\{/g)) {
        const query = match[1] ?? '';
        if (/\b(?:width|inline-size)\b/i.test(query) && /(?:\d*\.?\d+)(?:em|px)\b/i.test(query.replace(/\brem\b/gi, ''))) {
          problems.push(`${path}:${lineAt(text, match.index)} @container width query uses em or px`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it('has no px line-height in style sheets', () => {
    const problems: string[] = [];
    for (const [path, source] of cssFiles) {
      const text = blankComments(source);
      for (const match of text.matchAll(/(?<![\w-])line-height\s*:\s*([^;{}]+);/g)) {
        if (PX.test(match[1] ?? '')) problems.push(`${path}:${lineAt(text, match.index)} line-height is in px`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('sets a font-size on html or :root only for the size of the interface', () => {
    const problems: string[] = [];
    const size = 'font-size: calc(var(--ui-root) * var(--ui-scale));';
    for (const [path, source] of cssFiles) {
      const text = blankComments(source);
      for (const match of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        const selector = match[1] ?? '';
        const declaration = ROOT_FONT_SIZE.exec(match[2] ?? '');
        if (!declaration) continue;
        const targetsRoot = /:root\b/.test(selector) || /(?:^|[^\w.-])html(?![\w-])/i.test(selector);
        if (!targetsRoot) continue;
        // A chosen size or the TV screen, and on a very wide screen a rule of no weight, which an app's own beats.
        const wide = text.search(/@media \(min-width: 160em\)/);
        const name = selector.trim().replace(/\s+/g, ' ');
        const chosen = name === 'html[data-scale], html[data-screen=tv]';
        const veryWide = name === ':where(html)' && wide >= 0 && match.index > wide && match.index < blockEnd(text, wide);
        if (path === 'kit/src/styles/tokens.kit.css' && (match[2] ?? '').trim() === size && (chosen || veryWide)) continue;
        const open = match.index + match[0].indexOf('{') + 1;
        problems.push(`${path}:${lineAt(text, open + declaration.index)} ${selector.trim()} sets a font-size`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('takes the focus width from the unit and grows the root from 160em', () => {
    const text = blankComments(get('kit/src/styles/tokens.kit.css'));
    expect(text).toContain('--ui-focus-width: max(2px, calc(2 * var(--ui-unit)));');
    // Not 2560px: that is 160em at a 16px browser font only, and the root would jump at any other.
    expect(text).toContain('--ui-root: calc(100% + max(0px, (min(100vw, 177.7777vh) - 160em) * .00625));');
    // With html { font-size: 62.5% } a bare .0625rem is .625px, and spacing would shrink on the large screen.
    expect(text).toContain('--ui-unit: max(1px, .0625rem);');
  });

  it('shows a floating panel at once with reduced motion, so it can take focus', () => {
    const text = blankComments(get('kit/src/styles/base.css'));
    const reduced = text.search(/@media \(prefers-reduced-motion: reduce\)/);
    const block = text.slice(reduced, blockEnd(text, reduced)).replace(/\s+/g, ' ');
    expect(reduced).toBeGreaterThanOrEqual(0);
    expect(block).toContain('.ui-floating, .ui-floating * { transition-property: all, visibility !important; transition-duration: var(--duration-none), 0s !important; }');
  });

  it('uses em for media query strings in TypeScript', () => {
    const problems: string[] = [];
    const query = /(?:max|min)-width\s*:\s*\d*\.?\d+px\b|\(\s*(?:width|inline-size)\s*(?:<=|>=|<|>|:)\s*\d*\.?\d+px\b/gi;
    for (const [path, text] of scriptFiles) {
      for (const match of text.matchAll(query)) {
        problems.push(`${path}:${lineAt(text, match.index)} media query string uses px`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('gives a box with a rem or control height a rem width too', () => {
    const problems: string[] = [];
    for (const [path, source] of cssFiles) {
      const text = blankComments(source);
      for (const match of text.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
        const body = match[2] ?? '';
        if (!/(?<![\w-])(?:min-)?height\s*:[^;]*(?:\d\s*rem\b|var\(--ui-control-)/.test(body)) continue;
        for (const width of body.matchAll(/(?<![\w-])(min-width|width)\s*:\s*(\d*\.?\d+)px\b/g)) {
          const px = Number(width[2]);
          if (px < 16 || px > 100) continue;
          const open = match.index + match[0].indexOf('{') + 1;
          problems.push(`${path}:${lineAt(text, open + width.index)} ${(match[1] ?? '').trim()} has a height that follows the root font size and ${width[1]}: ${width[2]}px; write it as ${px / 16}rem, or the box turns narrow at a large root font size`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it('lets a wide box in rem shrink to a narrow page', () => {
    // At a browser font of 24px, 12rem are 288px: all the room a page of 320px has.
    const problems: string[] = [];
    for (const [path, source] of cssFiles) {
      const text = blankComments(source);
      for (const match of text.matchAll(/\{([^{}]*)\}/g)) {
        const body = match[1] ?? '';
        const width = /(?<![\w-])width\s*:\s*([\d.]+)rem/.exec(body)?.[1];
        if (Number(width) >= 12 && !/(?<![\w-])max-width\s*:/.test(body)) problems.push(`${path}:${lineAt(text, match.index)} width of ${width}rem without a max-width`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('writes padding, margin and gap in --ui-unit, so they grow with the text on very large screens', () => {
    // Hairlines up to 1.5px stay in px, and so do the floors inside max(2.5rem, 40px) and max(16px, …).
    const problems: string[] = [];
    for (const [path, source] of cssFiles) {
      if (path === 'kit/src/styles/glass.css') continue;
      const text = blankComments(source);
      for (const match of text.matchAll(/(?<![\w-])((?:padding|margin|gap|row-gap|column-gap)(?:-[a-z-]+)?)\s*:\s*([^;{}]+)/g)) {
        const value = (match[2] ?? '').replace(/max\(\s*[\d.]+rem\s*,\s*[\d.]+px\s*\)|max\(\s*16px\s*,/g, '');
        const raw = [...value.matchAll(/(\d*\.?\d+)px\b/gi)].find((length) => Number(length[1]) > 1.5);
        if (raw) problems.push(`${path}:${lineAt(text, match.index)} ${match[1]} has ${raw[0]}; write it as calc(${raw[1]} * var(--ui-unit))`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('matches the Shell and DatePicker queries in their style sheets', () => {
    const problems: string[] = [];
    const conditions = (path: string): string[] => {
      const text = blankComments(get(path));
      return [...text.matchAll(/@media\b([^{]*)\{/g)].map((match) => (match[1] ?? '').replace(/\s+/g, ' ').trim());
    };

    const shellTsPath = 'kit/src/components/Shell.tsx';
    const shellCssPath = 'kit/src/components/shell.css';
    const shellQuery = /SHELL_COMPACT_QUERY\s*=\s*(['"])([^'"]+)\1/.exec(get(shellTsPath))?.[2];
    if (!shellQuery) problems.push(`${shellTsPath}:1 SHELL_COMPACT_QUERY is not declared`);
    else if (!conditions(shellCssPath).includes(shellQuery.replace(/\s+/g, ' ').trim())) {
      problems.push(`${shellCssPath}:1 @media ${shellQuery} from Shell.tsx is missing`);
    }

    const dateTsPath = 'kit/src/components/DatePicker.tsx';
    const dateCssPath = 'kit/src/components/date.css';
    const dateQuery = /const narrow = useMediaQuery\(\s*(['"])([^'"]+)\1\s*\)/.exec(get(dateTsPath))?.[2];
    if (!dateQuery) problems.push(`${dateTsPath}:1 the DatePicker narrow query is not declared`);
    else if (!conditions(dateCssPath).some((list) => list.split(', ').includes(dateQuery.replace(/\s+/g, ' ').trim()))) {
      problems.push(`${dateCssPath}:1 @media ${dateQuery} from DatePicker.tsx is missing`);
    }

    expect(problems).toEqual([]);
  });
});
