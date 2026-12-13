import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [skill, template, reference] = await Promise.all([
  readFile('core/skills/plan-change/SKILL.md', 'utf8'),
  readFile('templates/plan.md', 'utf8'),
  readFile('core/skills/plan-change/references/template.md', 'utf8'),
]);

const guidance = `${skill}\n${template}`;

test('A1: permits precise internal references only to applicable information already in the plan', () => {
  assert.match(guidance, /same plan/i);
  assert.match(guidance, /appl(?:ies|icable)/i);
  assert.match(guidance, /precise/i);
  assert.match(guidance, /ambiguous/i);
});

test('A1: keeps required fields, executable acceptance, and Context path with line', () => {
  for (const field of ['Goal', 'Scope', 'Verification', 'Steps']) assert.match(template, new RegExp(`## ${field}`));
  for (const field of ['Context', 'Edge cases', 'Contracts to keep', 'Concrete example of the expected result', 'Do not touch', 'Files', 'Acceptance', 'TODO', 'Segment verification']) {
    assert.match(template, new RegExp(field));
  }
  assert.match(template, /Context:.*(?:archivo:línea|path.{0,20}line)/is);
  assert.match(template, /check with.*expect exit 0/is);
});

test('A1: preserves human sufficiency review and exact template symmetry', () => {
  assert.match(skill, /human-review.*sufficiency/i);
  assert.match(template, /human review confirms sufficiency/i);
  assert.equal(reference, template);
});

test('A1: restores original plan naming, opt-ins, defaults, executor rule, and Scope ampliable guidance', () => {
  assert.match(template, /short lowercase name, hyphens/i);
  assert.match(template, /tramo-listo: 1.*tramo fields/i);
  assert.match(template, /prueba-primero: 1.*opt-in/i);
  assert.match(template, /base: <branch>.*defaults to remote main/i);
  assert.match(template, /executor: builder.*planner only on user request or atascos rule 1/i);
  assert.match(template, /one line per class/i);
  for (const category of ['pruebas', 'inventarios', 'envoltorios', 'documentación', 'registros del cambio']) {
    assert.match(template, new RegExp(category));
  }
  assert.match(skill, /executor:` is `builder` unless the user explicitly asks for planner execution or the narrow exception/i);
});
