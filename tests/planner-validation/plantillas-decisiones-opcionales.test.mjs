import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';

const paths = [
  'core/skills/plan-change/references/template.md',
  'templates/plan.md',
];
const templates = paths.map((path) => readFileSync(path, 'utf8'));

test('plan templates allow traceable decisions without IDs or a registry file', () => {
  for (const template of templates) {
    assert.match(template, /No IDs:[\s\S]*?`Resuelto:`[\s\S]*?rationale\/traceability/i);
    assert.match(template, /no `decisions\.md` solely for these/i);
  }
});

test('plan templates retain registry-backed ID decisions and remain identical within the byte limit', () => {
  for (const template of templates) assert.match(template, /Concrete example of the expected result:/);
  assert.match(templates[0], /IDs need a `decisions\.md` record/i);
  assert.match(templates[0], /retain superseded\/revoked history/i);
  assert.equal(templates[0], templates[1]);
  for (const path of paths) assert.ok(statSync(path).size <= 3072, `${path} exceeds 3072 bytes`);
});
