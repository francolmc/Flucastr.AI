// Build the fictitious B81 T4 site: wrap every page with the chrome named in site.config.json.
// Node only, no dependencies. Run from any directory: node build.mjs
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
const config = JSON.parse(readFileSync(join(root, 'site.config.json'), 'utf8'));
const read = (rel) => readFileSync(join(root, rel), 'utf8');

// The top chrome is inserted without its final line break; the bottom chrome as is.
const top = read(config.chrome.top).replace(/\n$/, '');
const bottom = read(config.chrome.bottom);
// <!--include components/name.html--> is replaced by that component, without its final line break.
const expand = (html) =>
  html.replace(/<!--include (components\/[\w-]+\.html)-->/g, (_, rel) => read(join('src', rel)).replace(/\n$/, ''));

mkdirSync(join(root, config.out), { recursive: true });
for (const name of readdirSync(join(root, config.pages))) {
  if (!name.endsWith('.html')) continue;
  const page = expand(read(join(config.pages, name)));
  writeFileSync(join(root, config.out, name), `<!doctype html>\n<html>\n<body>\n${top}\n${page}${bottom}</body>\n</html>\n`);
}
console.log('build: ok');
