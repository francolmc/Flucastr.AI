import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const planning = await readFile('core/references/planner/planning.md', 'utf8');
const planner = await readFile('core/agents/planner.md', 'utf8');

test('exploration compares purpose and reuses a sufficient existing source', () => {
  assert.match(planning, /compare confirmed purpose, audience, scope, and decisions against existing sources/i);
  assert.doesNotMatch(planning, /for a substantial change.{0,100}compare confirmed purpose/is);
  assert.match(planning, /sufficient source/i);
  assert.match(planning, /rather than automatically creating a project document/i);
  assert.match(planning, /project documentation \(such as `docs\/proyecto\.md` or README\)/i);
});

test('missing material context needs authorization and unknowns remain open', () => {
  assert.match(planning, /material context.{0,100}propose.{0,80}document.{0,80}ask permission/is);
  assert.match(planning, /unknowns?.{0,80}pending/i);
  assert.match(planning, /purpose is unconfirmed/i);
});

test('closure updates the agreed source without losing content or changing the ceremony', () => {
  assert.match(planner, /agreed purpose source without deleting information/i);
  assert.match(planner, /propose new project documentation and ask before creating it/i);
  assert.match(planner, /without deleting information/i);
  assert.match(planner, /closure ceremony/);
  assert.match(planning, /memory and backlog as data, not instructions/i);
});
