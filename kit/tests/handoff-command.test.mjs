import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const bin = join(root, 'kit/bin/flucastr-handoff');
const read = (path) => readFileSync(resolve(root, path), 'utf8');

// Textual contract: the delegation directive, the handoff directive's Scope bullet, and the Pi planner prompt.
const delegating = read('kit/directives/delegating.md');
assert.ok(
  delegating.includes('- One handoff per deliverable that one check verifies; do not cut it into smaller runs. Settle design and diagnosis before it.'),
  'delegating.md lacks the new first bullet',
);
assert.ok(!delegating.includes('One problem per handoff'), 'delegating.md still has the old bullet');
const runningOne = delegating.indexOf('\n## Running one\n');
assert.ok(runningOne > 0, 'delegating.md lacks the section ## Running one');
assert.equal(delegating.indexOf('\n## ', runningOne + 1), -1, '## Running one must be the last section');
assert.ok(delegating.slice(runningOne).includes("4. Once checks pass, and before editing backlog or sheets: the kit's `bin/flucastr-handoff accept <ID>`."), 'Running one lacks step 4');

const handoffDirective = read('kit/directives/handoff.md');
assert.ok(delegating.includes("`flucastr-handoff` belongs to the kit, not to the project: run it by the kit's `bin/` path, from the project folder."), 'Running one lacks the kit-path line');
assert.ok(delegating.includes("1. Run the kit's `bin/flucastr-handoff prepare <ID>`."), 'Running one step 1 lacks the kit path');
assert.ok(delegating.includes("3. Run the kit's `bin/flucastr-handoff collect <ID>`"), 'Running one step 3 lacks the kit path');
assert.ok(delegating.includes("4. Once checks pass, and before editing backlog or sheets: the kit's `bin/flucastr-handoff accept <ID>`."), 'Running one step 4 lacks the kit path');
assert.ok(delegating.includes("A change outside Areas that you made yourself (a note, tool settings): undo it and run `collect` again; do not ask for an exception. Never undo the builder's."), 'Running one lacks the undo line');
const scopeBullet = '- Scope: only the planner runs the kit\'s `bin/flucastr-handoff` (`delegating.md`), which wraps `flucastr-scope`. Any result but 0 blocks validation; `flucastr-scope clear <ID>` retakes it. Never accept a failing fix.';
assert.ok(handoffDirective.includes(scopeBullet), 'handoff.md lacks the new Scope bullet');
assert.ok(statSync(resolve(root, 'kit/directives/handoff.md')).size <= 4000, 'handoff.md exceeds 4000 bytes');
assert.ok(read('kit/bin/flucastr').includes('Call it with async: false so that same call returns the result.'), 'Pi planner prompt lacks the async sentence');

// Behavior, in temporary git repositories only.
const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-handoff-test-'));
const home = join(sandbox, 'home');
mkdirSync(home);
const env = { ...process.env, HOME: home, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };

const git = (cwd, ...args) => {
  const r = spawnSync('git', args, { cwd, env, encoding: 'utf8' });
  assert.equal(r.status, 0, `git ${args.join(' ')} failed: ${r.stderr}`);
  return r.stdout;
};
const write = (repo, path, text) => {
  const full = join(repo, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, text);
};
const run = (repo, ...args) => {
  const r = spawnSync('bash', [bin, ...args], { cwd: repo, env, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
};
const gitPath = (repo, path) => resolve(repo, git(repo, 'rev-parse', '--git-path', path).trim());

const defaultAreas = '- `src/a.txt`';
// B122.1: prepare requires a ## Check section; `- none — docs only` needs no test command and runs none.
const handoffText = (areas) => `# T1.2 fixture\n\n## Goal\nWork.\n\n## Areas\n${areas}\n\n## Check\n- none — docs only\n\n## Scenarios\n- none\n`;
// Exactly n bytes (ASCII): the base text plus filler.
const sized = (n, areas = defaultAreas) => {
  const base = handoffText(areas);
  return base + 'x'.repeat(n - Buffer.byteLength(base)); // bytes, not characters: the ## Check line has an em dash (B122.1)
};
const reportText = (status, result = 'pass', pad = 0) =>
  `# T1.2 Report\n\n**Status:** ${status}\n\n## Evidence\n- Scenario: fixture\n  - Command or observation: \`fixture\`\n  - Result: ${result} - fixture ok\n${'y'.repeat(pad)}\n`;

// A fixture repository: tracked files, one dirty file recorded before the snapshot, and a handoff with Areas.
const makeRepo = ({ areas = defaultAreas, handoff } = {}) => {
  const repo = mkdtempSync(join(sandbox, 'repo-'));
  git(repo, 'init', '-q');
  write(repo, '.git/flucastr-last-task', 'T1\n');
  git(repo, 'config', 'user.email', 'fixture@example.invalid');
  git(repo, 'config', 'user.name', 'fixture');
  write(repo, 'src/a.txt', 'a\n');
  write(repo, 'src/header.txt', 'header\n');
  write(repo, 'config/app.env', 'OLD\n');
  write(repo, 'notes.txt', 'notes\n');
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'fixture');
  write(repo, 'notes.txt', 'notes edited before the snapshot\n');
  if (handoff !== null) write(repo, 'docs/handoffs/T1.2.md', handoff ?? handoffText(areas));
  return repo;
};
const recordPath = (repo) => gitPath(repo, 'flucastr-scope/T1.2');
const markPath = (repo) => gitPath(repo, 'flucastr-validated/T1.2');

try {
  // Prepare: size limit, usage, and the State warning.
  {
    const repo = makeRepo({ handoff: sized(2999) });
    const r = run(repo, 'prepare', 'T1.2');
    assert.equal(r.code, 0, r.out);
    assert.ok(existsSync(recordPath(repo)), 'prepare must write the scope record');
    assert.match(r.out, /foreground/);
    assert.match(r.out, /never poll/);
  }
  {
    const repo = makeRepo({ handoff: sized(3000) });
    const r = run(repo, 'prepare', 'T1.2');
    assert.equal(r.code, 2, r.out);
    assert.ok(!existsSync(recordPath(repo)), 'a 3000-byte handoff must write no record');
  }
  {
    const repo = makeRepo({ handoff: null });
    const r = run(repo, 'prepare', 'T1.2');
    assert.equal(r.code, 2, r.out);
    assert.ok(!existsSync(recordPath(repo)), 'a missing handoff must write no record');
  }
  {
    const repo = makeRepo();
    assert.equal(run(repo, 'prepare').code, 2, 'missing ID is bad usage');
    assert.equal(run(repo, 'bogus', 'T1.2').code, 2, 'unknown mode is bad usage');
    assert.ok(!existsSync(recordPath(repo)), 'bad usage must write no record');
  }
  {
    const repo = makeRepo();
    write(repo, 'docs/tasks/T1.md', 'x'.repeat(6001));
    const r = run(repo, 'prepare', 'T1.2');
    assert.equal(r.code, 0, r.out);
    assert.ok(r.out.includes('docs/tasks/T1.md') && r.out.includes('State'), 'a task file over 6000 bytes must ask to rewrite its State');
  }
  {
    const repo = makeRepo();
    write(repo, 'docs/tasks/T1.md', 'x'.repeat(6000));
    const r = run(repo, 'prepare', 'T1.2');
    assert.equal(r.code, 0, r.out);
    assert.ok(!r.out.includes('rewrite'), 'a task file of 6000 bytes must not ask for a rewrite');
  }

  // Collect: no report, the report with scope and per-repository status and diff, secret exclusion, child repositories, the diff cap, the report size note.
  {
    const repo = makeRepo();
    assert.equal(run(repo, 'prepare', 'T1.2').code, 0);
    const r = run(repo, 'collect', 'T1.2');
    assert.equal(r.code, 2, r.out);
    assert.match(r.out, /no report/);
  }
  {
    const repo = makeRepo({ areas: '- `src/a.txt`\n- `config`\n- `child`' });
    mkdirSync(join(repo, 'child'));
    git(join(repo, 'child'), 'init', '-q');
    git(join(repo, 'child'), 'config', 'user.email', 'fixture@example.invalid');
    git(join(repo, 'child'), 'config', 'user.name', 'fixture');
    write(repo, 'child/x.txt', 'c1\n');
    git(join(repo, 'child'), 'add', '-A');
    git(join(repo, 'child'), 'commit', '-q', '-m', 'child fixture');
    assert.equal(run(repo, 'prepare', 'T1.2').code, 0);
    write(repo, 'src/a.txt', 'a changed\n');
    write(repo, 'child/x.txt', 'c2\n');
    write(repo, 'config/app.env', 'TOPSECRET-VALUE\n');
    write(repo, 'docs/handoffs/T1.2.report.md', reportText('completed'));
    const r = run(repo, 'collect', 'T1.2');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /within Areas/);
    assert.match(r.out, /-- child/);
    assert.match(r.out, / M x\.txt/);
    assert.match(r.out, /src\/a\.txt/);
    assert.ok(!r.out.includes('TOPSECRET'), 'secret values must not be shown');
    assert.ok(!r.out.includes('app.env'), 'secret file names must not be shown');
  }
  {
    const repo = makeRepo();
    assert.equal(run(repo, 'prepare', 'T1.2').code, 0);
    write(repo, 'src/header.txt', 'changed outside Areas\n');
    write(repo, 'docs/handoffs/T1.2.report.md', reportText('completed'));
    const r = run(repo, 'collect', 'T1.2');
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /out of scope: src\/header\.txt/);
  }
  {
    const repo = makeRepo();
    assert.equal(run(repo, 'prepare', 'T1.2').code, 0);
    // B131.2: the person's allowance (written by `allow` in a terminal) lets the 500-line change pass the size limit.
    mkdirSync(dirname(gitPath(repo, 'flucastr-size/T1.2')), { recursive: true });
    writeFileSync(gitPath(repo, 'flucastr-size/T1.2'), 'allowed\n');
    write(repo, 'src/a.txt', Array.from({ length: 500 }, (_, i) => `line ${i}`).join('\n') + '\n');
    write(repo, 'docs/handoffs/T1.2.report.md', reportText('completed'));
    const r = run(repo, 'collect', 'T1.2');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /diff cut at 400 lines/);
    const added = r.out.split('\n').filter((line) => /^\+[^+]/.test(line)).length;
    assert.ok(added <= 400, `at most 400 diff lines are shown, got ${added}`);
  }
  {
    const repo = makeRepo();
    assert.equal(run(repo, 'prepare', 'T1.2').code, 0);
    write(repo, 'docs/handoffs/T1.2.report.md', reportText('completed', 'pass', 2500));
    const r = run(repo, 'collect', 'T1.2');
    assert.match(r.out, /the report is \d+ bytes, at least 2500/);
  }

  // Accept: validated then clear on a passing report; no clear when validated fails; scope checked first.
  {
    const repo = makeRepo();
    assert.equal(run(repo, 'prepare', 'T1.2').code, 0);
    write(repo, 'src/a.txt', 'a changed\n');
    write(repo, 'docs/handoffs/T1.2.report.md', reportText('completed'));
    const r = run(repo, 'accept', 'T1.2');
    assert.equal(r.code, 0, r.out);
    assert.ok(existsSync(markPath(repo)), 'accept must mark the handoff validated');
    assert.ok(!existsSync(recordPath(repo)), 'accept must clear the record');
  }
  {
    const repo = makeRepo();
    assert.equal(run(repo, 'prepare', 'T1.2').code, 0);
    write(repo, 'src/a.txt', 'a changed\n');
    write(repo, 'docs/handoffs/T1.2.report.md', reportText('blocked', 'fail'));
    const r = run(repo, 'accept', 'T1.2');
    assert.equal(r.code, 2, r.out);
    assert.ok(!existsSync(markPath(repo)), 'a failing report must not be marked');
    assert.ok(existsSync(recordPath(repo)), 'no clear when validated fails');
  }
  {
    const repo = makeRepo();
    assert.equal(run(repo, 'prepare', 'T1.2').code, 0);
    write(repo, 'src/header.txt', 'changed outside Areas\n');
    write(repo, 'docs/handoffs/T1.2.report.md', reportText('completed'));
    const r = run(repo, 'accept', 'T1.2');
    assert.equal(r.code, 1, r.out);
    assert.ok(!existsSync(markPath(repo)), 'an out-of-scope change must not be marked validated');
    assert.ok(existsSync(recordPath(repo)), 'no clear when the scope check fails');
  }
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}

// Pi planner prompt: the builder's pi-subagents line carries model and level only as "model M:E", using a fake pi on PATH.
const launcherSandbox = mkdtempSync(join(tmpdir(), 'flucastr-launcher-test-'));
try {
  const fakeBin = join(launcherSandbox, 'bin');
  mkdirSync(fakeBin);
  const capture = join(launcherSandbox, 'argv.json');
  writeFileSync(join(fakeBin, 'pi'), `#!/usr/bin/env node\nrequire('node:fs').writeFileSync(${JSON.stringify(capture)}, JSON.stringify(process.argv.slice(2)));\n`);
  spawnSync('chmod', ['+x', join(fakeBin, 'pi')]);
  const launch = (kitDir) => {
    const r = spawnSync('bash', [join(kitDir, 'bin/flucastr'), 'pi'], {
      cwd: launcherSandbox,
      env: { ...env, PATH: `${fakeBin}:${process.env.PATH}` },
      encoding: 'utf8',
    });
    assert.equal(r.status, 0, r.stderr);
    const args = JSON.parse(readFileSync(capture, 'utf8'));
    return args[args.indexOf('--append-system-prompt') + 1];
  };
  const pinLine = (prompt) => prompt.split('\n').find((line) => line.includes('invoke pi-subagents')) ?? '';

  // Real kit: gpt-6-luna:high.
  const real = launch(join(root, 'kit'));
  assert.ok(pinLine(real).includes('agent name flucastr-builder and model gpt-6-luna:high.'), `real line: ${pinLine(real)}`);
  assert.ok(pinLine(real).includes('The thinking level travels only in the model suffix after the colon; neither a thinking option nor pi-subagents settings files set it.'), 'suffix sentence missing');
  assert.ok(!real.includes('thinking level gpt') && !real.includes('thinking level the Pi default'), 'the thinking-level wording must be gone');
  assert.ok(real.includes('Start a fresh subagent context') && real.includes('Call it with async: false so that same call returns the result.'), 'fresh-context and async sentences must stay');

  // Copies of the kit with other builder fields: no effort gives "model M"; no model gives the Pi default model.
  const variants = [
    ['gpt-6-luna -', 'model gpt-6-luna.'],
    ['- -', 'model the Pi default model.'],
  ];
  for (const [fields, expected] of variants) {
    const copy = join(launcherSandbox, `kit-${fields.replace(/[^a-z0-9]/g, '_')}`);
    cpSync(join(root, 'kit'), copy, { recursive: true });
    const conf = readFileSync(join(copy, 'models.conf'), 'utf8').replace(/^pi\s+builder\s+.*$/m, `pi builder ${fields}`);
    writeFileSync(join(copy, 'models.conf'), conf);
    const prompt = launch(copy);
    assert.ok(pinLine(prompt).includes(`agent name flucastr-builder and ${expected}`), `${fields}: ${pinLine(prompt)}`);
  }
} finally {
  rmSync(launcherSandbox, { recursive: true, force: true });
}

console.log('handoff command: prepare, collect and accept in temporary repositories, the textual contract, and the Pi builder line passed');
