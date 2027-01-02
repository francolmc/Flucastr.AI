import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const kit = join(root, 'kit');
const read = (path) => readFileSync(join(kit, path), 'utf8');

// The template rule (§G8 in agents/planner.md) is the map: document, then its template, as consecutive backticked names.
const planner = read('agents/planner.md');
const ruleLine = planner.split('\n').find((line) => /^(\s*(?:[-*]|\d+\.)\s+)?§G8 /.test(line));
assert.ok(ruleLine, 'agents/planner.md lacks rule §G8 (template rule)');
const names = [...ruleLine.matchAll(/`([^`]+)`/g)].map((m) => m[1]).filter((name) => !name.startsWith('{{KIT}}'));
const map = new Map();
for (let i = 0; i + 1 < names.length; i += 2) map.set(names[i], names[i + 1]);
assert.ok(map.size >= 7, `template map too small: ${map.size}`);

// Every template named by the map exists.
for (const template of map.values()) {
  assert.ok(existsSync(join(kit, 'templates', template)), `template missing from kit/templates: ${template}`);
}

// Research documents: the map sends them to the research template, which holds the parts a research document needs.
assert.equal(map.get('docs/research/<ID>.md'), 'research.md', 'rule §G8 must map docs/research/<ID>.md to research.md');
const research = read('templates/research.md');
for (const heading of ['## Question', '## Findings', '## Options', '## Recommendation', '## Open points']) {
  assert.ok(research.includes(`\n${heading}\n`), `templates/research.md lacks section ${heading}`);
}
assert.match(research, /## Findings\n<[^\n]*source/, 'templates/research.md Findings must ask for each source');

// Documents named by agents and directives must be mapped or explicitly exempt.
const exempt = new Set(['docs/proyecto.md']);
const isExempt = (name) => exempt.has(name) || name.endsWith('.report.md');
const docPattern = /(?:docs\/[A-Za-z0-9_./<>-]+\.md|\bBACKLOG\.md|\bAGENTS\.md)/g;
const sources = ['agents', 'directives'].flatMap((dir) =>
  readdirSync(join(kit, dir))
    .filter((file) => file.endsWith('.md'))
    .map((file) => join(dir, file)),
);
const unmapped = [];
const named = new Set();
for (const source of sources) {
  for (const [name] of read(source).matchAll(docPattern)) {
    named.add(name);
    if (!map.has(name) && !isExempt(name)) unmapped.push(`${name} (in ${source})`);
  }
}
assert.ok(named.has('docs/project.md') && named.has('BACKLOG.md'), 'scan found no document names');
assert.deepEqual(unmapped, [], `documents without a template or an explicit exemption: ${unmapped.join(', ')}`);

console.log(`templates: ${map.size} mapped, ${named.size} document names checked, all templated or exempt`);
