import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const health = read('kit/directives/health.md');
const planner = read('kit/directives/planner.md');
const agent = read('kit/agents/planner.md');

assert.ok(planner.includes('directives/health.md'), 'planner directive does not point to health.md');
assert.ok(agent.includes('directives/health.md'), 'planner agent does not point to health.md');

// B86.3: the doctor is referenced from health.md; its directive lists every finding id.
assert.ok(health.includes('`bin/flucastr-doctor`'), 'health.md does not reference bin/flucastr-doctor');
assert.ok(health.includes('`directives/doctor.md`'), 'health.md does not reference directives/doctor.md');
const doctorDirective = read('kit/directives/doctor.md');
const doctorScript = read('kit/bin/flucastr-doctor');
for (const [, id] of doctorScript.matchAll(/id: '([^']+)'/g)) {
  assert.ok(doctorDirective.includes(id), `doctor directive lacks finding id: ${id}`);
}

console.log('health guidance pointers and doctor finding ids passed');
