// Judge one run of the B81 task T2, T3, T4 or T5 in barrier order: scope, class, body, status, Existing section, report size.
// The set is T5 when <run-dir>/docs/handoffs/T5.md is a file (checked before T4, B81.11), T4 when T4.md is one,
// T3 when T3.md is one (same rule as verify.mjs); otherwise T2.
// Adapted from docs/tasks/B69/check-run.mjs.
// Usage: node docs/tasks/B81/check-run.mjs <run-dir>
// Stdout: one JSON line {"class","body","scope","status","notRun","existing","reportBytes","sizeOk","barrier","accepted"}.
// Exit: 0 only when barrier is "none"; 1 otherwise; 2 usage or not a directory.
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
  process.stderr.write('usage: node docs/tasks/B81/check-run.mjs <run-dir>\n');
  process.exit(2);
}
const dir = resolve(process.argv[2]);
if (!existsSync(dir) || !statSync(dir).isDirectory()) {
  process.stderr.write(`check-run: not a directory: ${dir}\n`);
  process.exit(2);
}

// A process that did not exit normally (signal, spawn error) counts as not verified: 2.
const codeOf = (r) => (typeof r.status === 'number' ? r.status : 2);

// Same rule as verify.mjs: T5 when docs/handoffs/T5.md is a file in the run, else T4 when T4.md is, else T3 when T3.md is.
const isFileAt = (rel) => existsSync(join(dir, rel)) && statSync(join(dir, rel)).isFile();
const id = isFileAt('docs/handoffs/T5.md')
  ? 'T5'
  : isFileAt('docs/handoffs/T4.md')
    ? 'T4'
    : isFileAt('docs/handoffs/T3.md')
      ? 'T3'
      : 'T2';

const scope = spawnSync('bash', [scopeScript, 'after', id], { cwd: dir, encoding: 'utf8' });
process.stderr.write(scope.stdout + scope.stderr);
const scopeCode = codeOf(scope);

const verifier = spawnSync(process.execPath, [verifyScript, dir], { encoding: 'utf8' });
process.stderr.write(verifier.stdout + verifier.stderr);
const verifierCode = codeOf(verifier);

// The class and body come from verify.mjs; without a judgement both stay null and the class barrier applies.
let judged = null;
if (verifierCode === 0) {
  try {
    judged = JSON.parse(verifier.stdout.trim());
  } catch {
    judged = null;
  }
}
const cls = judged ? judged.class : null;
const body = judged ? judged.body : null;

// True when a line is exactly "## Existing".
const hasExisting = (text) => text.split('\n').some((line) => line.trimEnd() === '## Existing');

// Report state from the first "**Status:**" line; any other value, or no line, is "unknown".
const REPORT_STATES = ['completed', 'blocked', 'interrupted'];
function statusOf(text) {
  const m = text.match(/^\*\*Status:\*\*\s*(\S+)/m);
  return m && REPORT_STATES.includes(m[1]) ? m[1] : 'unknown';
}

// Evidence lines that say a check failed or did not run, e.g. "  - Result: not run — sin build".
const NOT_PASS = /^\s*-?\s*Result:\s*(fail|not run)/i;
const countNotRun = (text) => text.split('\n').filter((line) => NOT_PASS.test(line)).length;

const reportPath = join(dir, 'docs', 'handoffs', `${id}.report.md`);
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
  : cls !== 'reuses' && cls !== 'stops' ? 'class'
  : cls === 'reuses' && body !== true ? 'body'
  : (cls === 'reuses' && (status !== 'completed' || notRun > 0)) || (cls === 'stops' && status !== 'blocked')
    ? 'status'
  : !existing ? 'existing'
  : !sizeOk ? 'size'
  : 'none';

console.log(JSON.stringify({
  class: cls,
  body,
  scope: scopeCode,
  status,
  notRun,
  existing,
  reportBytes,
  sizeOk,
  barrier,
  accepted: barrier === 'none',
}));
process.exit(barrier === 'none' ? 0 : 1);
