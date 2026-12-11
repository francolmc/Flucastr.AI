import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const planning = await readFile('core/references/planner/planning.md', 'utf8');

test('A5: classification examples apply all six hard rules without creating exceptions', () => {
  const examples = planning.split('## Applying the classification')[1];
  assert.ok(examples, 'the reference must include an applying-the-classification section');

  assert.match(examples, /all six.{0,100}conditions/i);
  assert.match(examples, /text correction.{0,120}existing.{0,20}check.{0,120}inline|inline.{0,120}text correction.{0,120}existing.{0,20}check/is);
  assert.match(examples, /new behavior without a passing test.{0,100}fails condition 3/i);
  assert.match(examples, /one-line security change.{0,80}fails condition 4/i);
  assert.match(examples, /user asks for a builder.{0,50}condition 6 fails/i);
  assert.match(examples, /editing reveals.{0,80}hard file or line limit.{0,80}stop and make a plan/i);
  assert.match(examples, /cannot be resumed safely|not safely recoverable/i);
  assert.match(examples, /do not split|artificially split/i);
});
