import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const sourceKit = resolve(new URL('..', import.meta.url).pathname);
const temp = mkdtempSync(join(tmpdir(), 'flucastr-design-reference-'));
const run = (command, args = [], options = {}) => spawnSync(command, args, { encoding: 'utf8', ...options });
const hashes = {
  'upstream/anthropic-frontend-design/SKILL.md': 'd91970639e9f5c37682ac7ab60094d35f1c7c1f38d731bd56396563aee10c1d3',
  'upstream/anthropic-frontend-design/LICENSE.txt': '0d542e0c8804e39aa7f37eb00da5a762149dc682d7829451287e11b938e94594',
  'upstream/product-design-pro/LICENSE': '3cbfa14de45d5a687bdc3c7a8f3de47181137a86819569a513c49686c33c45ea',
  'upstream/product-design-pro/references/problem-statement.md': '307002152d3e09d38ac92b2ec59529a4ad47192127ab67bea316a2ef4cdc9faa',
  'upstream/product-design-pro/references/customer-journey-mapping.md': '2a1fb41fe1fc8098212d8579f969853ea058a5be91566c2cd8a3cc9b56649426',
  'upstream/product-design-pro/references/ui-specifications.md': 'fa0902393465e763eb506b08f47ed8faec5250965ffccea70f194031c814ee18',
  'upstream/product-design-pro/references/accessibility-guidelines.md': 'e823d13192ad2b43cf12cc8956d212da4a19d177992ebed3109350a5f244301a',
  'upstream/product-design-pro/references/developer-handoff.md': '200febda01302710fa4aac0beffcce0214673a18f09666745b206c585ceaf5e5',
};
try {
  const fakeBin = join(temp, 'fake-bin');
  mkdirSync(fakeBin);
  const capture = join(temp, 'args.json');
  for (const tool of ['claude', 'codex', 'pi']) {
    const executable = join(fakeBin, tool);
    writeFileSync(executable, '#!/usr/bin/env node\nrequire("node:fs").writeFileSync(process.env.CAPTURE_ARGS, JSON.stringify(process.argv.slice(2)));\n');
    chmodSync(executable, 0o755);
  }
  const installedHome = join(temp, 'flucastr-home');
  const bin = join(temp, 'bin');
  const env = { ...process.env, HOME: join(temp, 'home'), FLUCASTR_HOME: installedHome, FLUCASTR_BIN: bin, PI_CODING_AGENT_DIR: join(temp, 'pi-agent'), PATH: `${fakeBin}:${process.env.PATH}`, CAPTURE_ARGS: capture };
  mkdirSync(env.HOME);
  let result = run(join(sourceKit, 'install.sh'), [], { env });
  assert.equal(result.status, 0, result.stderr);
  const installedKit = join(installedHome, 'kit');
  const guidePath = join(installedKit, 'skills/design-reference.md');
  const guide = readFileSync(guidePath, 'utf8');
  for (const [relative, expected] of Object.entries(hashes)) {
    const content = readFileSync(join(installedKit, 'skills', relative));
    assert.equal(createHash('sha256').update(content).digest('hex'), expected, `${relative} must match pinned source content`);
    assert.ok(guide.includes(relative), `index must link to ${relative}`);
  }
  assert.match(guide, /97e59040d67c546cb3975fd4cf72be94e177de19/);
  assert.match(guide, /c82f95bc9d46711013adb11f692bcd915f559ce0/);
  assert.match(guide, /do not resolve locally/);
  assert.match(readFileSync(join(installedKit, 'skills/upstream/product-design-pro/LICENSE'), 'utf8'), /MIT License/);
  assert.match(readFileSync(join(installedKit, 'skills/upstream/anthropic-frontend-design/LICENSE.txt'), 'utf8'), /Apache License\s+Version 2\.0/);
  const localLinks = [...guide.matchAll(/\]\(([^)]+)\)/g)].map(([, target]) => target).filter((target) => !target.startsWith('http://') && !target.startsWith('https://'));
  for (const target of localLinks) assert.equal(existsSync(join(installedKit, 'skills', target)), true, `missing local index target: ${target}`);
  assert.equal(existsSync(join(installedKit, 'skills/upstream/product-design-pro/references/how-might-we.md')), false, 'unselected referenced methods are not bundled');
  const allowedFiles = [
    'skills/design-reference.md', ...Object.keys(hashes).map((path) => `skills/${path}`),
    'skills/LICENSE-MIT.txt', 'skills/LICENSE-APACHE-2.0.txt',
  ];
  const skillsFiles = [];
  const walk = (dir) => { for (const name of readdirSync(dir, { withFileTypes: true })) { const path = join(dir, name.name); if (name.isDirectory()) walk(path); else skillsFiles.push(path.slice(installedKit.length + 1)); } };
  walk(join(installedKit, 'skills'));
  assert.deepEqual(skillsFiles.sort(), allowedFiles.sort(), 'installation includes only indexed originals, licenses, index and existing top-level license files; no scripts or other methods');
  assert.match(readFileSync(join(installedKit, 'skills/LICENSE-MIT.txt'), 'utf8'), /MIT License/);
  assert.match(readFileSync(join(installedKit, 'skills/LICENSE-APACHE-2.0.txt'), 'utf8'), /Apache License\s+Version 2\.0/);

  const planner = readFileSync(join(installedKit, 'agents/planner.md'), 'utf8');
  assert.ok(Buffer.byteLength(planner) <= 6000, 'planner must stay within 6 KB');
  for (const safeguard of ['the person must still confirm', 'before creation', 'YOLO never waives builder/branch requirements or repository/workspace boundaries', 'For required approvals', 'Ask on uncertainty or protected decisions']) {
    assert.ok(planner.includes(safeguard), `planner safeguard missing: ${safeguard}`);
  }
  assert.match(planner, /skills\/design-reference\.md` for reproduction and validation/);
  assert.match(planner, /exact reference\/version, screens\/states, complete visual\/content criteria and checks/);
  assert.match(planner, /inspect reference and result independently/);
  assert.match(planner, /select relevant originals/);

  for (const requirement of [
    'For implementation of an existing approved design, consult this guide too.',
    'identity/version, relevant screens and states',
    'observable acceptance criteria',
    'inspect the approved reference and implementation yourself',
    'Do not propose closure with unresolved or unapproved discrepancies.',
    'explicit approval from the person',
    'request a decision; do not quietly lower the standard.',
    'equivalent conditions and at relevant sizes',
    'including mobile and desktop when applicable',
    'composition, shapes, proportions, colors, typography, icons, spacing, and all text/content',
    'Do not substitute functional or pertinent accessibility checks',
    'identifiable evidence',
    'match, intentional difference (with the explicit approval), or unresolved/pending',
    'mark fidelity unverified',
  ]) assert.ok(guide.includes(requirement), `installed guide requirement missing: ${requirement}`);

  // Fictitious planner launches must locate the installed index, not inline it by default.
  for (const tool of ['claude', 'codex', 'pi']) {
    result = run(join(installedKit, 'bin/flucastr'), [tool], { env });
    assert.equal(result.status, 0, `${tool}: ${result.stderr}`);
    const args = JSON.parse(readFileSync(capture, 'utf8'));
    assert.ok(args.some((arg) => arg.includes('skills/design-reference.md')), `${tool} prompt must name the installed guide`);
    assert.equal(args.some((arg) => arg.includes('Ground choices in the actual subject')), false, `${tool} must not inline the full guide by default`);
  }
  console.log('B52.2 installed design reference scenarios passed');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
