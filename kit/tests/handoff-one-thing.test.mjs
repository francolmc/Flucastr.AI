import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const bin = join(root, 'kit/bin/flucastr-handoff');
const read = (path) => readFileSync(resolve(root, path), 'utf8');

// Textual contract: the rule lines that say one result per handoff, the scenario limit, the retry's previous report.
const rule = (text, id) => {
  const line = text.split('\n').find((candidate) => candidate.includes(`§${id} `));
  assert.ok(line, `rule §${id} is missing`);
  return line;
};
const delegating = read('kit/directives/delegating.md');
const directive = read('kit/directives/handoff.md');
const template = read('kit/templates/handoff.md');
const builder = read('kit/agents/builder.md');
const builderAgent = read('kit/agents/flucastr-builder.md');

assert.match(rule(delegating, 'D4'), /one result/);
assert.match(rule(delegating, 'D4'), /over 3 scenarios/);
assert.ok(!delegating.includes('smaller runs'), 'delegating.md must drop "do not cut it into smaller runs"');
assert.match(rule(directive, 'H7'), /one sentence/);
assert.match(rule(directive, 'H9'), /one to three/);
assert.match(rule(directive, 'H29'), /3,000 bytes/);
assert.match(rule(directive, 'H29'), /split the work into subtasks, never compress it/);
for (const id of ['H35', 'H36', 'H37', 'H38', 'H39']) assert.ok(!directive.includes(`§${id} `), `handoff.md must no longer list §${id}`);
assert.match(template, /<One sentence: what to build\.>/);
assert.match(template, /One to three scenarios/);
assert.match(rule(builder, 'C18'), /## Previous report/);
assert.match(rule(builderAgent, 'W4'), /## Previous report/);

// Behaviour, in temporary git repositories only.
const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-one-thing-test-'));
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
const recordPath = (repo, id) => gitPath(repo, `flucastr-scope/${id}`);

// A handoff with one Areas item, the Check, the given scenarios, and four Notes items (they are not scenarios).
const handoffText = (id, scenarios = ['1'], extra = '') =>
  `# ${id} fixture\n\n## Goal\nWork.\n\n## Areas\n- \`src/a.txt\`\n\n## Check\n- none — docs only\n\n## Scenarios\n` +
  scenarios.map((n) => `- **Given** case ${n}, **When** b, **Then** c.`).join('\n') +
  '\n\n## Notes\n- Constraint one.\n- Constraint two.\n- Constraint three.\n- Constraint four.\n' + extra;
const reportText = (id) => `# ${id} Report\n\n**Status:** completed\n\n## Evidence\n- Scenario: fixture\n  - Command or observation: \`fixture\`\n  - Result: pass - fixture ok\n`;

// A fixture repository with a committed product file, a handoff for the ID, and an uncommitted notes file recorded before the snapshot.
const makeRepo = (id, handoff) => {
  const repo = mkdtempSync(join(sandbox, 'repo-'));
  git(repo, 'init', '-q');
  write(repo, '.git/flucastr-last-task', 'B1\n');
  git(repo, 'config', 'user.email', 'fixture@example.invalid');
  git(repo, 'config', 'user.name', 'fixture');
  write(repo, 'src/a.txt', 'a\n');
  write(repo, 'notes.txt', 'notes\n');
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'fixture');
  write(repo, 'notes.txt', 'notes edited before the snapshot\n');
  if (handoff !== null) write(repo, `docs/handoffs/${id}.md`, handoff);
  return repo;
};
const handoffOf = (repo, id) => readFileSync(join(repo, `docs/handoffs/${id}.md`), 'utf8');
const count = (text, needle) => text.split(needle).length - 1;

try {
  // B171.3: more than 3 scenarios warns, records and exits 0; 3 prints no warning; Areas, Check and Notes items are not counted.
  {
    const repo = makeRepo('B1.2', handoffText('B1.2', ['1', '2', '3', '4']));
    const r = run(repo, 'prepare', 'B1.2');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /flucastr-handoff: warning: docs\/handoffs\/B1\.2\.md has 4 items under ## Scenarios; at most 3/);
    assert.match(r.out, /Consider splitting it into subtasks without merging scenarios/);
    assert.ok(existsSync(recordPath(repo, 'B1.2')), 'a handoff with 4 scenarios is still recorded');
    assert.equal(handoffOf(repo, 'B1.2'), handoffText('B1.2', ['1', '2', '3', '4']), 'a first try gets no change from the warning');
  }
  {
    const repo = makeRepo('B1.2', handoffText('B1.2', ['1', '2', '3']));
    const r = run(repo, 'prepare', 'B1.2');
    assert.equal(r.code, 0, r.out);
    assert.doesNotMatch(r.out, /warning/, 'a 3-scenario handoff prints no warning');
    assert.ok(existsSync(recordPath(repo, 'B1.2')), 'a 3-scenario handoff must be recorded');
    assert.ok(!handoffOf(repo, 'B1.2').includes('## Previous report'), 'a first try gets no previous report');
  }
  {
    // B171.3: a handoff without ## Check is still refused, with exit 2 and nothing recorded.
    const text = handoffText('B1.2').replace('## Check\n- none — docs only\n\n', '');
    const repo = makeRepo('B1.2', text);
    const r = run(repo, 'prepare', 'B1.2');
    assert.equal(r.code, 2, r.out);
    assert.match(r.out, /has no ## Check section/);
    assert.ok(!existsSync(recordPath(repo, 'B1.2')), 'a handoff without Check must write no record');
    assert.equal(handoffOf(repo, 'B1.2'), text, 'a refused handoff must not change');
  }

  // Previous report: a retry (B1.1b) names the newest report of B1.1 or B1.1a, once, at the end of the handoff.
  {
    const repo = makeRepo('B1.1b', handoffText('B1.1b'));
    write(repo, 'docs/handoffs/B1.1.report.md', reportText('B1.1'));
    write(repo, 'docs/handoffs/B1.1a.report.md', reportText('B1.1a'));
    write(repo, 'docs/handoffs/B1.1b.report.md', reportText('B1.1b'));
    utimesSync(join(repo, 'docs/handoffs/B1.1.report.md'), 1000000000, 1000000000);
    utimesSync(join(repo, 'docs/handoffs/B1.1a.report.md'), 1100000000, 1100000000);
    utimesSync(join(repo, 'docs/handoffs/B1.1b.report.md'), 1200000000, 1200000000);
    const r = run(repo, 'prepare', 'B1.1b');
    assert.equal(r.code, 0, r.out);
    const text = handoffOf(repo, 'B1.1b');
    assert.ok(text.endsWith('\n## Previous report\ndocs/handoffs/B1.1a.report.md\n'), `the handoff must end with the newest report: ${text.slice(-120)}`);
    assert.equal(count(text, '## Previous report'), 1, 'the section must appear once');
  }
  {
    const repo = makeRepo('B1.1b', handoffText('B1.1b'));
    write(repo, 'docs/handoffs/B1.1.report.md', reportText('B1.1'));
    const r = run(repo, 'prepare', 'B1.1b');
    assert.equal(r.code, 0, r.out);
    assert.ok(handoffOf(repo, 'B1.1b').endsWith('\n## Previous report\ndocs/handoffs/B1.1.report.md\n'), 'one report of B1.1 is named');
  }
  {
    // A section the planner wrote stays as it is, and no second one is added.
    const planned = handoffText('B1.1b', ['1'], '\n## Previous report\ndocs/handoffs/B1.1.report.md\n');
    const repo = makeRepo('B1.1b', planned);
    write(repo, 'docs/handoffs/B1.1.report.md', reportText('B1.1'));
    const r = run(repo, 'prepare', 'B1.1b');
    assert.equal(r.code, 0, r.out);
    assert.equal(handoffOf(repo, 'B1.1b'), planned, 'a planner-written section must stay unchanged');
  }
  {
    // No report of B1.1 or B1.1a: nothing is added.
    const repo = makeRepo('B1.1b', handoffText('B1.1b'));
    const r = run(repo, 'prepare', 'B1.1b');
    assert.equal(r.code, 0, r.out);
    assert.equal(handoffOf(repo, 'B1.1b'), handoffText('B1.1b'), 'no previous report, no change');
  }
  {
    // B1.2 is a first try: a B1.1 report is not its previous report, and B1.1 itself has no previous report.
    const repo = makeRepo('B1.2', handoffText('B1.2'));
    write(repo, 'docs/handoffs/B1.1.report.md', reportText('B1.1'));
    assert.equal(run(repo, 'prepare', 'B1.2').code, 0);
    assert.equal(handoffOf(repo, 'B1.2'), handoffText('B1.2'), 'B1.2 gets nothing');
    const own = makeRepo('B1.1', handoffText('B1.1'));
    write(own, 'docs/handoffs/B1.1.report.md', reportText('B1.1'));
    assert.equal(run(own, 'prepare', 'B1.1').code, 0);
    assert.equal(handoffOf(own, 'B1.1'), handoffText('B1.1'), 'B1.1 gets nothing');
  }
  {
    // B171.3: the added section counts toward the 3000-byte limit: 2990 bytes without it, over 3000 with it. That warns, and goes on:
    // the handoff is recorded and the section is still added.
    const base = handoffText('B1.1b');
    const padded = base + 'x'.repeat(2990 - Buffer.byteLength(base));
    assert.equal(Buffer.byteLength(padded), 2990);
    const repo = makeRepo('B1.1b', padded);
    write(repo, 'docs/handoffs/B1.1.report.md', reportText('B1.1'));
    const r = run(repo, 'prepare', 'B1.1b');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /warning: docs\/handoffs\/B1\.1b\.md is 3\d{3} bytes; at least 3000 bytes/);
    assert.ok(existsSync(recordPath(repo, 'B1.1b')), 'a long handoff is still recorded');
    assert.ok(handoffOf(repo, 'B1.1b').endsWith('\n## Previous report\ndocs/handoffs/B1.1.report.md\n'), 'the section is still added');
  }
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}

console.log('handoff one thing: scenario limit, previous report for retries, and the kit rule texts passed');
