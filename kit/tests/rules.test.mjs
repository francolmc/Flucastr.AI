import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

// Rule IDs (§G1, §P1, ...) tag every rule line of the planner's startup files, listed in rules.json by kit-relative path.
const kit = fileURLToPath(new URL('..', import.meta.url));
const rules = JSON.parse(readFileSync(join(kit, 'tests/rules.json'), 'utf8'));
const agent = 'agents/planner.md';
const tagged = /^(\s*(?:[-*]|\d+\.)\s+)?§[A-Z]\d+ \S/;

const markdownFiles = (dir) => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  if (statSync(path).isDirectory()) return markdownFiles(path);
  return name.endsWith('.md') ? [path] : [];
});

// Rule lines: not blank, heading, table line or frontmatter.
const ruleLines = (lines) => {
  const start = lines[0] === '---' && lines.indexOf('---', 1) > 0 ? lines.indexOf('---', 1) + 1 : 0;
  return lines.slice(start).map((line, i) => ({ line, n: start + i + 1 })).filter(({ line }) => line.trim() !== '' && !/^(#|\|)/.test(line));
};

let total = 0;
for (const [rel, ids] of Object.entries(rules)) {
  const path = join(kit, rel);
  assert.ok(existsSync(path), `${rel} is listed in rules.json but does not exist`);
  const text = readFileSync(path, 'utf8');
  for (const id of ids) {
    const count = [...text.matchAll(new RegExp(`§${id}(?!\\d)`, 'g'))].length;
    assert.equal(count, 1, `${rel}: §${id} must appear exactly once, found ${count}`);
  }
  for (const { line, n } of ruleLines(text.split('\n'))) {
    assert.ok(tagged.test(line), `${rel}:${n} rule line has no rule ID right after its list marker`);
  }
  for (const [, target] of text.matchAll(/\{\{KIT\}\}\/([\w./-]+)/g)) {
    assert.ok(existsSync(join(kit, target.replace(/[./]+$/, ''))), `${rel}: {{KIT}}/${target} does not exist`);
  }
  total += ids.length;
}

// The planner agent must mention its four startup files; every other listed directive or skill must be named by another kit md.
const startup = ['directives/planner.md', 'directives/autonomy.md', 'directives/backlog.md', 'directives/budget.md'];
const agentText = readFileSync(join(kit, agent), 'utf8');
for (const rel of startup) assert.ok(agentText.includes(rel), `${agent} does not mention ${rel}`);

const kitMarkdown = markdownFiles(kit).map((path) => ({ rel: relative(kit, path).split('\\').join('/'), text: readFileSync(path, 'utf8') }));
for (const rel of Object.keys(rules).filter((rel) => /^(directives|skills)\//.test(rel) && !startup.includes(rel))) {
  const name = rel.split('/').pop();
  assert.ok(kitMarkdown.some((file) => file.rel !== rel && file.text.includes(name)), `${rel} is not named by any other kit md`);
}

for (const { rel, text } of kitMarkdown) {
  const allowed = new Set(rules[rel] ?? []);
  const found = [...text.matchAll(/§([A-Z]\d+)/g)].map(([, id]) => id);
  for (const id of found) {
    assert.ok(allowed.has(id), `${rel}: §${id} is not a rule ID listed for this file`);
    assert.equal(found.filter((other) => other === id).length, 1, `${rel}: §${id} is repeated`);
  }
}

console.log(`rules: ${total} rule IDs in ${Object.keys(rules).length} files checked`);
