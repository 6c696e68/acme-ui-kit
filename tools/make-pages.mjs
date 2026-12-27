#!/usr/bin/env node
// Writes the pages that are copies of index.html at another address: one folder per product tab, so the
// address a tab leads to (relay/) also opens when it is typed, reloaded or shared.
// Usage: node tools/make-pages.mjs        run it after every change to index.html (tools/check-tokens.mjs checks).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// One entry per page: its folder and what differs from index.html. Every `swap` must match exactly once.
const PAGES = [
  {
    folder: 'relay',
    swap: [
      ['<html lang="en" data-product="acme">', '<html lang="en" data-product="relay">'],
      ['<title>Acme for macOS</title>', '<title>Relay for macOS</title>'],
      ['content="Download Acme for macOS and explore what you can do with Acme on your Mac."', 'content="Download Relay for macOS: a helper that works on your Mac and answers you in Acme."'],
      ['<meta name="theme-color" content="#278fcb">', '<meta name="theme-color" content="#262626">'],
      ['data-product="acme" href="./" aria-current="page"', 'data-product="acme" href="./"'],
      ['data-product="relay" href="relay/"', 'data-product="relay" href="relay/" aria-current="page"'],
    ],
  },
];

// Addresses written relative to index.html, as seen from one folder below it.
function fromFolder(html, folder) {
  return html.replace(/\b(href|src)="([^"#?:]+)"/g, (whole, name, address) => {
    if (address.startsWith('/')) return whole;
    const moved = address === './' ? '../' : address === `${folder}/` ? './' : `../${address}`;
    return `${name}="${moved}"`;
  });
}

// { 'relay/index.html': text, ... }
export function pages() {
  const source = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  return Object.fromEntries(PAGES.map(({ folder, swap }) => {
    let html = source;
    for (const [from, to] of swap) {
      if (html.split(from).length !== 2) throw new Error(`make-pages: expected exactly one "${from}" in index.html`);
      html = html.replace(from, to);
    }
    return [`${folder}/index.html`, fromFolder(html, folder)];
  }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const [file, html] of Object.entries(pages())) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), html);
    console.log(`wrote ${file}`);
  }
}
