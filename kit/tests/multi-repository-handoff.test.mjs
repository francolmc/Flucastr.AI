import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const kit = resolve(new URL('..', import.meta.url).pathname);
const root = mkdtempSync(join(tmpdir(), 'flucastr-multi-repo-'));
const run = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
try {
  const child = join(root, 'child-repo');
  mkdirSync(join(root, 'docs/handoffs'), { recursive: true });
  mkdirSync(child);
  for (const repo of [root, child]) {
    run(repo, 'init', '-q');
    run(repo, 'config', 'user.email', 'fixture@example.invalid');
    run(repo, 'config', 'user.name', 'fixture');
  }
  const fixture = [
    '# Fixture multi-repo handoff',
    'Areas:',
    '- `docs/handoffs/`',
    '- `child-repo/src/`',
    'Scenarios:',
    '- From `child-repo`: `npm test`',
  ].join('\n');
  const handoff = join(root, 'docs/handoffs/fixture.md');
  writeFileSync(handoff, fixture);
  writeFileSync(join(root, 'docs/handoffs/fixture.report.md'), 'fixture report');

  const rootTop = run(root, 'rev-parse', '--show-toplevel');
  const childTop = run(child, 'rev-parse', '--show-toplevel');
  assert.notEqual(rootTop, childTop, 'fixture must contain independent repositories');
  assert.equal(rootTop, root);
  assert.equal(childTop, child);
  assert.equal(readFileSync(handoff, 'utf8'), fixture);
  assert.equal(readFileSync(join(root, 'docs/handoffs/fixture.report.md'), 'utf8'), 'fixture report');
  assert.ok(fixture.includes('- `docs/handoffs/`'));
  assert.ok(fixture.includes('- `child-repo/src/`'));
  assert.ok(!fixture.includes('repository root'));
  assert.ok(fixture.includes('From `child-repo`: `npm test`'));
  assert.ok(!fixture.includes('out-of-scope'));

  const directive = readFileSync(join(kit, 'directives/handoff.md'), 'utf8');
  const planner = readFileSync(join(kit, 'agents/planner.md'), 'utf8');
  const builder = readFileSync(join(kit, 'agents/builder.md'), 'utf8');
  const wrapper = readFileSync(join(kit, 'agents/flucastr-builder.md'), 'utf8');
  for (const text of [directive, planner, builder, wrapper]) {
    assert.match(text, /repository/);
  }
  for (const text of [directive, builder, wrapper]) {
    assert.match(text, /main project root|main root/);
  }
  assert.match(planner, /main-root-relative path per line/);
  assert.match(directive, /single-repository project/);
  assert.match(planner, /single-repository/);
  assert.match(builder, /single repository/);
  console.log('multi-repository handoff fixture checks passed (repository commands were specified, not executed)');
} finally {
  rmSync(root, { recursive: true, force: true });
}
