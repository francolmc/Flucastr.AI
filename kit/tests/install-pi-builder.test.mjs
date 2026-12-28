import assert from 'node:assert/strict';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const kit = resolve(new URL('..', import.meta.url).pathname);
const current = readFileSync(join(kit, 'agents/flucastr-builder.md'), 'utf8');
const shipped = readFileSync(join(kit, 'agents/flucastr-builder.shipped'), 'utf8').split('\n').filter(Boolean);

// Published versions of agents/flucastr-builder.md (commits 496cdf2, 4b20c08, 7c392fe, 53610cb), kept as text so the test does not need git.
// They keep {{KIT}} unsubstituted, as the kit ships them. 53610cb is the version before B139.2 (git show 53610cb:kit/agents/flucastr-builder.md).
const published = {
  "53610cb": "---\nname: flucastr-builder\ndescription: Build one Flucastr handoff using the installed kit's builder protocol.\ntimeoutMs: 1800000\n---\n\nYou are the Flucastr builder. Follow `{{KIT}}/agents/builder.md` and `{{KIT}}/directives/handoff.md` exactly. For the handoff ID and task, read `docs/handoffs/<ID>.md` and any repository files you need to see what already exists. Do not read secrets, the backlog, other handoffs, or inherit the planner's conversation. Touch only paths listed in Areas, run every scenario, and write `docs/handoffs/<ID>.report.md`. For a multi-repository handoff, stay at the main root, honor root-relative authorized paths, and run repository-specific commands from their explicit working directories; retain root-relative behavior for a single repository. Never commit, push, open or merge a PR, deploy, or read secrets. If blocked or unclear, report that without guessing.\n",
  "496cdf2": "---\nname: flucastr-builder\ndescription: Build one Flucastr handoff using the installed kit's builder protocol.\n---\n\nYou are the Flucastr builder. Follow `{{KIT}}/agents/builder.md` and `{{KIT}}/directives/handoff.md` exactly. For the handoff ID and task, read only `docs/handoffs/<ID>.md` and files it names. Do not read the backlog, project documents, other handoffs, or inherit the planner's conversation. Touch only paths listed in Areas, run every scenario, and write `docs/handoffs/<ID>.report.md`. Never commit, push, open or merge a PR, deploy, or read secrets. If blocked or unclear, report that without guessing.\n",
  "4b20c08": "---\nname: flucastr-builder\ndescription: Build one Flucastr handoff using the installed kit's builder protocol.\n---\n\nYou are the Flucastr builder. Follow `{{KIT}}/agents/builder.md` and `{{KIT}}/directives/handoff.md` exactly. For the handoff ID and task, read only `docs/handoffs/<ID>.md` and files it names. Do not read the backlog, project documents, other handoffs, or inherit the planner's conversation. Touch only paths listed in Areas, run every scenario, and write `docs/handoffs/<ID>.report.md`. For a multi-repository handoff, stay at the main root, honor repository labels and root-relative authorized paths, and run repository-specific commands from their explicit working directories; retain root-relative behavior for a single repository. Never commit, push, open or merge a PR, deploy, or read secrets. If blocked or unclear, report that without guessing.\n",
  "7c392fe": "---\nname: flucastr-builder\ndescription: Build one Flucastr handoff using the installed kit's builder protocol.\n---\n\nYou are the Flucastr builder. Follow `{{KIT}}/agents/builder.md` and `{{KIT}}/directives/handoff.md` exactly. For the handoff ID and task, read `docs/handoffs/<ID>.md` and any repository files you need to see what already exists. Do not read secrets, the backlog, other handoffs, or inherit the planner's conversation. Touch only paths listed in Areas, run every scenario, and write `docs/handoffs/<ID>.report.md`. For a multi-repository handoff, stay at the main root, honor repository labels and root-relative authorized paths, and run repository-specific commands from their explicit working directories; retain root-relative behavior for a single repository. Never commit, push, open or merge a PR, deploy, or read secrets. If blocked or unclear, report that without guessing.\n"
};

// POSIX cksum of text, as "sum size": the same fingerprint the shipped list holds.
const fingerprint = (text) => {
  const result = spawnSync('cksum', [], { input: text, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim().split(/\s+/).slice(0, 2).join(' ');
};

// B131.4: the Pi builder carries the 30-minute cap as pi-subagents frontmatter (milliseconds).
assert.match(current, /^---\n(?:.*\n)*?timeoutMs: 1800000\n(?:.*\n)*?---\n/, 'flucastr-builder.md frontmatter must set timeoutMs: 1800000');
// B139.2: the Pi agent loads the builder write guard in its child sessions, with the kit path still to be filled in by install.sh.
assert.match(current, /^---\n(?:.*\n)*?subagentOnlyExtensions: \{\{KIT\}\}\/extensions\/builder-write-guard\.ts\n(?:.*\n)*?---\n/, 'flucastr-builder.md frontmatter must set subagentOnlyExtensions to the guard');

// 1. The shipped list holds the current fingerprint and the published ones.
assert.ok(shipped.every((line) => /^\d+ \d+$/.test(line)), 'every shipped line must be "cksum size"');
assert.ok(shipped.includes(fingerprint(current)), 'kit/agents/flucastr-builder.shipped lacks the current flucastr-builder.md fingerprint');
for (const [name, text] of Object.entries(published)) {
  assert.ok(shipped.includes(fingerprint(text)), `kit/agents/flucastr-builder.shipped lacks the fingerprint of ${name}`);
}

// 2. install.sh behaviour in temporary folders only.
const temp = mkdtempSync(join(tmpdir(), 'flucastr-b100-'));
const home = join(temp, 'home');
const installHome = join(temp, 'install-home');
const bin = join(temp, 'bin');
const piDir = join(temp, 'pi');
const piBuilder = join(piDir, 'agents', 'flucastr-builder.md');
const dest = join(installHome, 'kit');
const withKit = (text, kitPath) => text.replaceAll('{{KIT}}', kitPath);
const expectedText = withKit(current, dest);
const runInstall = () => spawnSync(join(kit, 'install.sh'), [], {
  encoding: 'utf8',
  env: {
    ...process.env,
    HOME: home,
    FLUCASTR_HOME: installHome,
    FLUCASTR_BIN: bin,
    PI_CODING_AGENT_DIR: piDir,
  },
});
const reset = () => {
  rmSync(piDir, { recursive: true, force: true });
  mkdirSync(join(piDir, 'agents'), { recursive: true });
};
const noConflict = (result, name) => assert.doesNotMatch(result.stderr, /pi-subagents|outdated/, `${name}: no warning expected: ${result.stderr}`);

try {
  mkdirSync(home, { recursive: true });

  // Each published version is replaced by the current one, whatever kit path it was made with.
  for (const [name, text] of Object.entries(published)) {
    reset();
    writeFileSync(piBuilder, withKit(text, join(temp, 'old-kit', name)));
    const result = runInstall();
    assert.equal(result.status, 0, `${name}: ${result.stderr}`);
    assert.equal(readFileSync(piBuilder, 'utf8'), expectedText, `${name}: must become the current version`);
    assert.ok(result.stdout.includes(`pi-subagents agent updated: ${piBuilder}`), `${name}: stdout lacks the update line: ${result.stdout}`);
    noConflict(result, name);
  }

  // B139.2: the current version made with another kit path is an unedited version too: it becomes the current one, with no warning.
  reset();
  writeFileSync(piBuilder, withKit(current, join(temp, 'other-kit')));
  const otherKit = runInstall();
  assert.equal(otherKit.status, 0, `other kit path: ${otherKit.stderr}`);
  assert.equal(readFileSync(piBuilder, 'utf8'), expectedText, 'other kit path: must become the current version');
  assert.ok(otherKit.stdout.includes(`pi-subagents agent updated: ${piBuilder}`), `other kit path: ${otherKit.stdout}`);
  noConflict(otherKit, 'other kit path');

  // An unedited current file, or a missing one, behaves as before.
  reset();
  writeFileSync(piBuilder, expectedText);
  let result = runInstall();
  assert.equal(result.status, 0, `current: ${result.stderr}`);
  assert.ok(result.stdout.includes(`pi-subagents agent already installed: ${piBuilder}`), `current: ${result.stdout}`);
  noConflict(result, 'current');

  reset();
  result = runInstall();
  assert.equal(result.status, 0, `absent: ${result.stderr}`);
  assert.equal(readFileSync(piBuilder, 'utf8'), expectedText, 'absent: must be installed');
  assert.ok(result.stdout.includes(`pi-subagents agent installed: ${piBuilder}`), `absent: ${result.stdout}`);
  noConflict(result, 'absent');

  // Edited, foreign, or linked files stay as they are, with the current warning and the outdated hint.
  const oldText = withKit(Object.values(published)[0], join(temp, 'old-kit', 'link'));
  const elsewhere = join(temp, 'elsewhere', 'flucastr-builder.md');
  mkdirSync(join(temp, 'elsewhere'), { recursive: true });
  writeFileSync(elsewhere, oldText);
  const conflicts = {
    'one line changed': { make: () => writeFileSync(piBuilder, withKit(current.replace('run every scenario', 'run some scenarios'), dest)) },
    'changed guard file name': { make: () => writeFileSync(piBuilder, withKit(current.replace('extensions/builder-write-guard.ts', 'extensions/other-guard.ts'), dest)) },
    'foreign file': { make: () => writeFileSync(piBuilder, 'mine, not the kit\n') },
    'link to a published version': { make: () => symlinkSync(elsewhere, piBuilder), link: true },
  };
  assert.ok(current.includes('run every scenario'), 'the edit fixture must match the current text');
  for (const [name, { make, link }] of Object.entries(conflicts)) {
    reset();
    make();
    const before = link ? null : readFileSync(piBuilder, 'utf8');
    result = runInstall();
    assert.equal(result.status, 0, `${name}: ${result.stderr}`);
    assert.doesNotMatch(result.stdout, /updated/, `${name}: must not be updated`);
    assert.match(result.stderr, new RegExp(`Warning: pi-subagents agent conflict; leaving existing ${piBuilder.replaceAll('.', '\\.')} unchanged\\.`), `${name}: ${result.stderr}`);
    assert.ok(result.stderr.includes("It may be outdated: delete it and reinstall to take the kit's version."), `${name}: hint missing: ${result.stderr}`);
    if (link) {
      assert.equal(lstatSync(piBuilder).isSymbolicLink(), true, `${name}: link must stay a link`);
      assert.equal(readlinkSync(piBuilder), elsewhere, `${name}: link target must stay`);
    } else {
      assert.equal(readFileSync(piBuilder, 'utf8'), before, `${name}: content must stay`);
    }
    assert.equal(readFileSync(elsewhere, 'utf8'), oldText, `${name}: the linked file must stay`);
  }
  // B139.2: a fresh install into paths with spaces holds the installed absolute path and the guard exists; an unedited older version there is updated.
  const spaced = join(temp, 'spaced home');
  const spacedPi = join(temp, 'spaced pi agent');
  const spacedBin = join(temp, 'spaced bin');
  const spacedKit = join(spaced, 'kit');
  const spacedAgent = join(spacedPi, 'agents', 'flucastr-builder.md');
  const runSpaced = () => spawnSync(join(kit, 'install.sh'), [], {
    encoding: 'utf8',
    env: { ...process.env, HOME: home, FLUCASTR_HOME: spaced, FLUCASTR_BIN: spacedBin, PI_CODING_AGENT_DIR: spacedPi },
  });
  result = runSpaced();
  assert.equal(result.status, 0, `spaced: ${result.stderr}`);
  assert.ok(result.stdout.includes(`pi-subagents agent installed: ${spacedAgent}`), `spaced: ${result.stdout}`);
  const spacedText = readFileSync(spacedAgent, 'utf8');
  assert.ok(spacedText.includes(`\nsubagentOnlyExtensions: ${join(spacedKit, 'extensions/builder-write-guard.ts')}\n`), `spaced: ${spacedText}`);
  assert.equal(spacedText.includes('{{KIT}}'), false, 'spaced: no {{KIT}} may remain');
  assert.equal(existsSync(join(spacedKit, 'extensions/builder-write-guard.ts')), true, 'spaced: the installed guard must exist');
  result = runSpaced();
  assert.equal(result.status, 0, `spaced again: ${result.stderr}`);
  assert.ok(result.stdout.includes(`pi-subagents agent already installed: ${spacedAgent}`), `spaced again: ${result.stdout}`);
  writeFileSync(spacedAgent, withKit(published['53610cb'], spacedKit));
  result = runSpaced();
  assert.equal(result.status, 0, `spaced older: ${result.stderr}`);
  assert.equal(readFileSync(spacedAgent, 'utf8'), spacedText, 'spaced older: an unedited older version must become the current one');
  assert.ok(result.stdout.includes(`pi-subagents agent updated: ${spacedAgent}`), `spaced older: ${result.stdout}`);
  noConflict(result, 'spaced older');

  console.log('pi-subagents builder update: shipped fingerprints, published versions replaced, edited and foreign files kept.');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
