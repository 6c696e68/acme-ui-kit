// Writes the API reference from the source of the kit, so the docs cannot drift from the code.
//   node tools/make-docs.mjs           writes docs/api/*.md and the component index of the skill
//   node tools/make-docs.mjs --check   writes nothing, fails when a file is out of date
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'kit/src');
const check = process.argv.includes('--check');

const GROUPS = [
  { id: 'components', title: 'Components', test: (path) => path.startsWith('components/') && !path.startsWith('components/site/') },
  { id: 'site', title: 'Website blocks', test: (path) => path.startsWith('components/site/') },
  { id: 'templates', title: 'Page templates', test: (path) => path.startsWith('templates/') },
  { id: 'lib', title: 'Hooks and helpers', test: (path) => path.startsWith('lib/') },
];

/** Removes strings and comments, so only real brackets are counted. */
const bare = (line) => line.replace(/\/\*.*?\*\//g, '').replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g, '').replace(/\/\/.*$/, '');
const depthOf = (line) => [...bare(line)].reduce((sum, char) => sum + ('([{'.includes(char) ? 1 : ')]}'.includes(char) ? -1 : 0), 0);

/** The top-level declarations of a file: kind, name, its comment and its text. Relies on them starting at column 0. */
function declarations(lines) {
  const found = [];
  let comment = '';
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (line.startsWith('/**')) {
      const start = i;
      while (!lines[i].includes('*/')) i += 1;
      comment = lines.slice(start, i + 1).join(' ').replace(/\/\*\*|\*\//g, '').replace(/\s\*\s/g, ' ').replace(/\s+/g, ' ').trim();
      continue;
    }
    const match = /^(export )?(?:async )?(type|interface|function|const|class) (\w+)/.exec(line);
    if (!match) {
      comment = '';
      continue;
    }
    const start = i;
    let depth = depthOf(line);
    const isType = match[2] === 'type' || match[2] === 'interface';
    const done = () => depth <= 0 && (match[2] === 'interface' || match[2] === 'function' || match[2] === 'class' ? /\}\s*$/.test(bare(lines[i])) : /;\s*$/.test(bare(lines[i])));
    // The next declaration ends this one, whatever a regular expression in it did to the count.
    while (!done() && i < lines.length - 1 && !/^(export |type |interface |const |function |\/\*\*)/.test(lines[i + 1])) {
      i += 1;
      depth += depthOf(lines[i]);
    }
    found.push({ exported: Boolean(match[1]), kind: match[2], isType, name: match[3], comment, text: lines.slice(start, i + 1).join('\n') });
    comment = '';
  }
  return found;
}

/** The head of a function or constant, without its body. */
function signature({ kind, text }) {
  const flat = text.replace(/\s+/g, ' ');
  if (kind === 'function') {
    let depth = 0;
    for (let i = 0; i < flat.length; i += 1) {
      if ('(['.includes(flat[i])) depth += 1;
      else if (')]'.includes(flat[i])) depth -= 1;
      else if (flat[i] === '{') {
        if (depth === 0 && !/[:|&]\s*$/.test(flat.slice(0, i))) return flat.slice(0, i).trim();
        depth += 1;
      } else if (flat[i] === '}') depth -= 1;
    }
    return flat;
  }
  const arrow = /^(.*?\)(?:: [^=]+?)?) => /.exec(flat);
  return arrow ? arrow[1] : flat.length > 160 ? `${flat.slice(0, flat.indexOf('=')).trim()}` : flat.replace(/;$/, '');
}

const isPart = ({ kind, name, isType }) => !isType && /^[A-Z][a-z]/.test(name) && kind !== 'class';

const modules = [...readFileSync(join(src, 'index.ts'), 'utf8').matchAll(/^export \* from '\.\/(.+)';/gm)].map(([, path]) => {
  const file = [`${path}.tsx`, `${path}.ts`].find((name) => existsSync(join(src, name)));
  if (!file) throw new Error(`no source for ${path}`);
  const all = declarations(readFileSync(join(src, file), 'utf8').split('\n'));
  // Types the exported ones are built from belong to the reference too.
  const typeNames = new Map(all.filter((item) => item.isType).map((item) => [item.name, item]));
  const wanted = new Set(all.filter((item) => item.isType && item.exported).map((item) => item.name));
  for (const name of wanted) for (const other of typeNames.keys()) if (new RegExp(`\\b${other}\\b`).test(typeNames.get(name).text)) wanted.add(other);
  return { path, file, name: path.split('/').pop(), values: all.filter((item) => item.exported && !item.isType), types: all.filter((item) => wanted.has(item.name)) };
});

const NOTE = '<!-- Written by tools/make-docs.mjs from the source. Do not edit by hand. -->';
/** Text for a table cell: bars and tags outside of code are escaped. */
const cell = (text) => text.split(/(`[^`]*`)/).map((part) => (part.startsWith('`') ? part : part.replace(/</g, '&lt;'))).join('').replace(/\|/g, '\\|');

function page(group) {
  const own = modules.filter((module) => group.test(module.path));
  const out = [NOTE, '', `# ${group.title}`, '', "Everything here is imported from the kit's entry, `kit/src/index.ts`. Types are quoted from the source.", ''];
  out.push(own.map((module) => `[${module.name}](#${module.name.toLowerCase()})`).join(' · '), '');
  for (const module of own) {
    out.push(`## ${module.name}`, '', `Source: [\`kit/src/${module.file}\`](../../kit/src/${module.file})`, '');
    const parts = module.values.filter(isPart);
    const rest = module.values.filter((item) => !isPart(item));
    if (parts.length) out.push('| Component | What it is |', '| --- | --- |', ...parts.map((item) => `| \`${item.name}\` | ${cell(item.comment) || '-'} |`), '');
    if (rest.length) out.push(...rest.flatMap((item) => ['```ts', signature(item), '```', ...(item.comment ? ['', item.comment] : []), '']));
    // Props written in place, without a type of their own.
    const inline = parts.filter((item) => item.kind === 'function' && !module.types.some((type) => type.name === `${item.name}Props`) && !/\w+Props\b/.test(signature(item)));
    if (inline.length) out.push('```ts', inline.map(signature).join('\n\n'), '```', '');
    if (module.types.length) out.push('```ts', module.types.map((item) => (item.comment ? `/** ${item.comment} */\n` : '') + item.text).join('\n\n'), '```', '');
  }
  return `${out.join('\n').trimEnd()}\n`;
}

function index() {
  const out = [NOTE, '', '# What the kit exports', '', 'Props of each entry: `docs/api/<group>.md`, or the source file named here.', ''];
  for (const group of GROUPS) {
    out.push(`## ${group.title}`, '');
    for (const module of modules.filter((item) => group.test(item.path))) {
      const parts = module.values.filter(isPart);
      if (group.id === 'lib' || !parts.length) out.push(`- \`${module.file}\`: ${module.values.map((item) => `\`${item.name}\``).join(', ') || 'types only'}`);
      else out.push(`- \`${module.file}\``, ...parts.map((item) => `  - \`${item.name}\`${item.comment ? `: ${item.comment.split(/(?<=\.)\s/)[0]}` : ''}`), ...module.values.filter((item) => !isPart(item)).map((item) => `  - \`${item.name}\`${item.comment ? `: ${item.comment.split(/(?<=\.)\s/)[0]}` : ''}`));
    }
    out.push('');
  }
  return `${out.join('\n').trimEnd()}\n`;
}

const files = [...GROUPS.map((group) => [`docs/api/${group.id}.md`, page(group)]), ['.claude/skills/acme-ui-kit/references/exports.md', index()]];
let stale = 0;
for (const [name, text] of files) {
  const path = join(root, name);
  if (check) {
    if (!existsSync(path) || readFileSync(path, 'utf8') !== text) {
      stale += 1;
      console.error(`${relative(root, path)} is out of date: run node tools/make-docs.mjs`);
    }
  } else {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  }
}
if (stale) process.exit(1);
console.log(`API docs ${check ? 'are up to date' : 'written'}: ${modules.length} modules, ${modules.reduce((sum, item) => sum + item.values.length, 0)} exports, ${modules.reduce((sum, item) => sum + item.types.length, 0)} types.`);
