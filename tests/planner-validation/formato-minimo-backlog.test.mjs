import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const planning = await readFile('core/references/planner/planning.md', 'utf8');

test('planner distinguishes the minimum backlog format from optional sections', () => {
  assert.match(planning, /minimum(?: common)? Markdown format/i);
  assert.match(planning, /a title, context, and any additional sections are optional/i);
  assert.match(planning, /persistent `Próximo código` counter/i);
  assert.match(planning, /main topics?.{0,100}stable.{0,100}codes/is);
  assert.match(planning, /visible priorities and states/i);
  assert.match(planning, /nested subitems with stable codes.{0,80}when subitems exist/is);
  assert.match(planning, /subitems? inherit.{0,80}parent.{0,80}priority/is);
  assert.match(planning, /never reuse.{0,80}codes/i);
});

test('planner preserves existing backlog content and priorities and requires authorization to adapt', () => {
  assert.match(planning, /authorized adaptation that preserves its tasks, priorities, sections, and all other information/i);
  assert.match(planning, /never migrate or adapt it automatically/i);
  assert.match(planning, /do not edit the backlog without authorization/i);
});

test('minimal format does not require a title or extra section or impose MoSCoW categories', () => {
  assert.doesNotMatch(planning, /require(?:s|d)? a (?:title|context|additional section)/i);
  assert.doesNotMatch(planning, /(?:must|required).{0,80}(?:MoSCoW|Must.{0,20}Should.{0,20}Could)/i);
});
