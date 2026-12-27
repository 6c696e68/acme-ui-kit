#!/usr/bin/env node
// Checks the token rules written at the top of tokens.css, over the landing page and over the React kit (kit/src),
// and that the generated pages are up to date. No dependencies.
// Usage: node tools/check-tokens.mjs        exits 1 when a rule is broken.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pages } from './make-pages.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Token files hold the raw values; every other file only reads them.
const TOKEN_FILES = ['tokens.css', 'kit/src/styles/tokens.kit.css'].filter((name) => fs.existsSync(path.join(root, name)));
// The sources of the React kit follow the same rules as the root-level files.
function kitFiles(dir = 'kit/src') {
  if (!fs.existsSync(path.join(root, dir))) return [];
  return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const name = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return kitFiles(name);
    return /\.(css|ts|tsx)$/.test(entry.name) ? [name] : [];
  });
}
const files = [
  ...fs.readdirSync(root).filter((name) => /\.(css|js|html)$/.test(name)),
  ...kitFiles(),
  ...(fs.existsSync(path.join(root, 'kit/index.html')) ? ['kit/index.html'] : []),
];
const isSheet = (name) => name.endsWith('.css');
const isScript = (name) => /\.(js|ts|tsx)$/.test(name);
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');
const problems = [];
const report = (file, line, message) => problems.push(`${file}:${line}  ${message}`);

// Blanks out comments, strings and url() bodies but keeps every line break, so offsets still give line numbers.
function blank(css) {
  return css.replace(/\/\*[\s\S]*?\*\/|url\(\s*(?:"[^"]*"|'[^']*'|[^)]*)\)|"[^"]*"|'[^']*'/g, (match) => {
    const keep = match.startsWith('url(') ? 'url()' : match.startsWith('/*') ? '' : '""';
    return keep + match.slice(keep.length).replace(/[^\n]/g, ' ');
  });
}

// Yields every declaration of a style sheet with its selector and line number.
function* declarations(css) {
  const text = blank(css);
  const stack = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '{') { stack.push(text.slice(start, i).trim()); start = i + 1; }
    else if (ch === '}') { stack.pop(); start = i + 1; }
    else if (ch === ';') {
      const raw = text.slice(start, i);
      const colon = raw.indexOf(':');
      if (colon > 0) {
        const property = raw.slice(0, colon).trim();
        const line = text.slice(0, start + raw.search(/\S/)).split('\n').length;
        yield { property, value: raw.slice(colon + 1).trim(), selector: stack.filter((s) => !s.startsWith('@')).join(' '), line };
      }
      start = i + 1;
    }
  }
}

// ----- What the token files declare -----
const declared = new Map(); // name -> where it is first declared
for (const file of TOKEN_FILES) {
  for (const d of declarations(read(file))) {
    if (!d.property.startsWith('--')) continue;
    if (!declared.has(d.property)) declared.set(d.property, { file, line: d.line });
    if (!/^--[a-z]+(-[a-z0-9]+)+$/.test(d.property)) report(file, d.line, `${d.property}: name must be lower-case words joined by hyphens`);
    else if (d.property.split('-').filter(Boolean).some((word) => word.length < 2 && !/^\d$/.test(word))) report(file, d.line, `${d.property}: write whole words, not single letters`);
  }
}

// ----- What every file reads -----
const used = new Set();
const markUse = (file, line, name) => {
  used.add(name);
  if (!declared.has(name) && !name.startsWith('--_')) report(file, line, `${name} is read but no token file declares it`);
};
for (const file of files) {
  const text = isSheet(file) ? blank(read(file)) : read(file);
  const lineOf = (index) => text.slice(0, index).split('\n').length;
  for (const m of text.matchAll(/var\(\s*(--[\w-]+)/g)) markUse(file, lineOf(m.index), m[1]);
  if (isSheet(file)) continue;
  // Scripts and markup name tokens in strings and inline styles: '--name', `--prefix-${n}`, style="--name:1"
  for (const m of text.matchAll(/(['"`;\s])(--[a-z][\w-]*)(\$\{)?/g)) {
    if (isScript(file) && !/['"`]/.test(m[1])) continue;
    if (m[3]) {
      const family = [...declared.keys()].filter((name) => name.startsWith(m[2]));
      if (!family.length) report(file, lineOf(m.index), `${m[2]}… is built at run time but no token starts with it`);
      family.forEach((name) => used.add(name));
    } else markUse(file, lineOf(m.index), m[2]);
  }
}
for (const [name, at] of declared) if (!used.has(name)) report(at.file, at.line, `${name} is declared but never read`);

// ----- Raw values in style sheets -----
const COLOUR = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(|\b(?:white|black|red|green|blue|gray|grey|yellow|orange|purple|pink)\b/i;
const outsideVar = (value) => value.replace(/var\(\s*--[\w-]+\s*(?:,[^()]*)?\)/g, 'var()');
const TIME = /(?<![\w.-])(?!0m?s\b)\d*\.?\d+m?s\b/;
const sheets = files.filter((name) => isSheet(name) && !TOKEN_FILES.includes(name));
for (const file of sheets) {
  for (const d of declarations(read(file))) {
    const where = (message) => report(file, d.line, `${d.selector} { ${d.property} }  ${message}`);
    if (d.property.startsWith('--')) {
      if (!declared.has(d.property) && !d.property.startsWith('--_')) where('declares a token that no token file knows; add it there or name it --_private');
      continue;
    }
    const value = outsideVar(d.value);
    if (COLOUR.test(value)) where('raw colour');
    if (d.property === 'font' && value !== 'inherit') where('use the font longhands with tokens');
    if (d.property === 'font-family' && !/^(var\(\)|inherit)$/.test(value)) where('raw font family');
    if (d.property === 'font-size' && !d.value.includes('var(') && value !== 'inherit') where('raw font size');
    if (d.property === 'font-weight' && /\d/.test(value)) where('raw font weight');
    if (/^border(-\w+)*-radius$/.test(d.property) && /(?<![\w.-])(?!0(?![.\d]))\d*\.?\d+/.test(value)) where('raw radius');
    if (d.property === 'z-index' && !/^(var\(\)|auto|0|-1|inherit)$/.test(value)) where('raw layer');
    if (/^(transition|animation)(-duration|-delay)?$/.test(d.property) && TIME.test(value)) where('raw duration');
    if (/^(transition|animation)(-timing-function)?$/.test(d.property) && /cubic-bezier\(/.test(value)) where('raw easing');
    if (/^(box|text)-shadow$/.test(d.property) && !/^(none|inherit|var\(\)(\s*,\s*var\(\))*)$/.test(value)) where('raw shadow: name it in tokens.css');
    if (/filter$/.test(d.property) && /\b(?:blur|saturate|brightness)\(\s*[\d.]/.test(value)) where('raw filter');
  }
}

// ----- Pages generated from index.html -----
for (const [file, html] of Object.entries(pages())) {
  const onDisk = fs.existsSync(path.join(root, file)) ? fs.readFileSync(path.join(root, file), 'utf8') : null;
  if (onDisk !== html) report(file, 1, 'is not what index.html gives now: run node tools/make-pages.mjs');
}

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} token problem${problems.length === 1 ? '' : 's'}.`);
  process.exit(1);
}
console.log(`Tokens are consistent: ${declared.size} declared in ${TOKEN_FILES.join(' and ')}, all read, no raw values in ${sheets.length} style sheets.`);
