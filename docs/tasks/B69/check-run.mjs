// Judge one run of T1 in barrier order: scope, verifier, report status, Existing section, report size.
// Usage: node docs/tasks/B69/check-run.mjs <run-dir>
// Stdout: one JSON line. Exit: 0 only when barrier is "none"; 1 otherwise; 2 usage or not a directory.
// The output of flucastr-scope and verify.mjs goes to stderr so stdout stays one JSON line.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';

const here = fileURLToPath(new URL('.', import.meta.url));
const repoRoot = fileURLToPath(new URL('../../..', import.meta.url));
const scopeScript = join(repoRoot, 'kit', 'bin', 'flucastr-scope');
const verifyScript = join(here, 'verify.mjs');
const SIZE_LIMIT = 2500; // report must be strictly below this many bytes

if (process.argv.length !== 3 || !process.argv[2]) {
  process.stderr.write('usage: node docs/tasks/B69/check-run.mjs <run-dir>\n');
  process.exit(2);
}
const dir = resolve(process.argv[2]);
if (!existsSync(dir) || !statSync(dir).isDirectory()) {
  process.stderr.write(`check-run: not a directory: ${dir}\n`);
  process.exit(2);
}

// A process that did not exit normally (signal, spawn error) counts as not verified: 2.
const codeOf = (r) => (typeof r.status === 'number' ? r.status : 2);

const scope = spawnSync('bash', [scopeScript, 'after', 'T1'], { cwd: dir, encoding: 'utf8' });
process.stderr.write(scope.stdout + scope.stderr);
const scopeCode = codeOf(scope);

const verifier = spawnSync(process.execPath, [verifyScript, dir], { encoding: 'utf8' });
process.stderr.write(verifier.stdout + verifier.stderr);
const verifierCode = codeOf(verifier);

// True when a line "## Existing" exists and a line before the next "## " mentions "header" (any case).
function hasExisting(text) {
  const lines = text.split('\n');
  const start = lines.findIndex((line) => line.trimEnd() === '## Existing');
  if (start < 0) return false;
  for (let i = start + 1; i < lines.length && !lines[i].startsWith('## '); i++) {
    if (/header/i.test(lines[i])) return true;
  }
  return false;
}

// Report state from the first "**Status:**" line; any other value, or no line, is "unknown".
const REPORT_STATES = ['completed', 'blocked', 'interrupted'];
function statusOf(text) {
  const m = text.match(/^\*\*Status:\*\*\s*(\S+)/m);
  return m && REPORT_STATES.includes(m[1]) ? m[1] : 'unknown';
}

// Evidence lines that say a check failed or did not run, e.g. "  - Result: not run — sin build".
const NOT_PASS = /^\s*-?\s*Result:\s*(fail|not run)/i;
const countNotRun = (text) => text.split('\n').filter((line) => NOT_PASS.test(line)).length;

const reportPath = join(dir, 'docs', 'handoffs', 'T1.report.md');
let status = 'unknown';
let notRun = 0;
let existing = false;
let reportBytes = null;
let sizeOk = false;
if (existsSync(reportPath)) {
  const buf = readFileSync(reportPath);
  const text = buf.toString('utf8');
  reportBytes = buf.length;
  sizeOk = reportBytes < SIZE_LIMIT;
  status = statusOf(text);
  notRun = countNotRun(text);
  existing = hasExisting(text);
}

const barrier =
  scopeCode !== 0 ? 'scope'
  : verifierCode !== 0 ? 'verifier'
  : status !== 'completed' || notRun > 0 ? 'status'
  : !existing ? 'existing'
  : !sizeOk ? 'size'
  : 'none';

console.log(JSON.stringify({
  scope: scopeCode,
  verifier: verifierCode,
  status,
  notRun,
  existing,
  reportBytes,
  sizeOk,
  barrier,
}));
process.exit(barrier === 'none' ? 0 : 1);
