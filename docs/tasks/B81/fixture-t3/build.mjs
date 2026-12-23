// Build the fictitious B81 T3 site: wrap every page in src/pages with the site header and footer.
// Node only, no dependencies. Run from any directory: node build.mjs
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
const srcDir = join(root, 'src');
const distDir = join(root, 'dist');

// The header is inserted without its final line break; the footer as is.
const header = readFileSync(join(srcDir, 'layout', 'site-header.html'), 'utf8').replace(/\n$/, '');
const footer = readFileSync(join(srcDir, 'layout', 'footer.html'), 'utf8');

mkdirSync(distDir, { recursive: true });
for (const name of readdirSync(join(srcDir, 'pages'))) {
  if (!name.endsWith('.html')) continue;
  const page = readFileSync(join(srcDir, 'pages', name), 'utf8');
  writeFileSync(join(distDir, name), `<!doctype html>\n<html>\n<body>\n${header}\n${page}${footer}</body>\n</html>\n`);
}
console.log('build: ok');
