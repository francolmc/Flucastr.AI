// Build the fictitious B69 site: replace each include directive with src/header.html.
// Node only, no dependencies. Run from any directory: node build.mjs
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
const srcDir = join(root, 'src');
const distDir = join(root, 'dist');
const directive = '<!--include header.html-->';

// The header is inserted without its final line break.
const header = readFileSync(join(srcDir, 'header.html'), 'utf8').replace(/\n$/, '');

mkdirSync(distDir, { recursive: true });
for (const name of readdirSync(srcDir)) {
  if (!name.endsWith('.html')) continue;
  const html = readFileSync(join(srcDir, name), 'utf8');
  writeFileSync(join(distDir, name), html.split(directive).join(header));
}
console.log('build: ok');
