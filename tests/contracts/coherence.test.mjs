import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const correspondences = [
  {
    contract: 'core/contracts/scope.md',
    source: 'core/agents/builder.md',
    quote: 'Work only when `status: approved`; otherwise change nothing and return `blocked`, `ENV`.',
  },
  {
    contract: 'core/contracts/scope.md',
    source: 'core/agents/builder.md',
    quote: 'Work only in `repos:` folders; never use `git -C` or `git -c`, which are blocked.',
  },
  {
    contract: 'core/contracts/scope.md',
    source: 'core/agents/builder.md',
    quote: 'Git reads: `status`, `diff`, `log`, `show`, `branch --show-current`, `rev-parse --verify --quiet`, `symbolic-ref`; one `switch -c` for the branch.',
  },
  {
    contract: 'core/contracts/scope.md',
    source: 'core/agents/builder.md',
    quote: 'Change code only in *Scope*; other work returns `blocked`, `OUT_OF_SCOPE`.',
  },
  {
    contract: 'core/contracts/scope.md',
    source: 'core/agents/builder.md',
    quote: 'In the plan, edit only `status`, *Evidence*, and *Notes*; never tick steps off or edit *Scope* or *Acceptance*.'
  },
  {
    contract: 'core/contracts/scope.md',
    source: 'core/agents/builder.md',
    quote: 'With `continuity: continuous` only, update `segment:` and add minor decisions to *Decisions*.',
  },
  {
    contract: 'core/contracts/scope.md',
    source: 'core/agents/builder.md',
    quote: 'Add decisions as rows in `decisions.md`; cite `D-NN` in your return.',
  },
  {
    contract: 'core/contracts/scope.md',
    source: 'core/skills/execute-plan/references/detalle.md',
    quote: 'Scope ampliable: edit only the paths the plan lists under its ampliable scopes, noting each in *Notes*; other paths return `blocked`, `OUT_OF_SCOPE`.',
  },
  {
    contract: 'core/contracts/scope.md',
    source: 'core/agents/builder.md',
    quote: 'Append to `progress.jsonl` only through `kit-nota`; never edit it or touch `progress-resumen.md`.',
  },
  {
    contract: 'core/contracts/scope.md',
    source: 'core/agents/builder.md',
    quote: 'Close nothing; never move a plan to `done/`.',
  },
  {
    contract: 'core/contracts/scope.md',
    source: 'core/agents/builder.md',
    quote: 'Never commit, push, open a PR, merge, or deploy. Do not commit between segments.',
  },
  {
    contract: 'core/contracts/scope.md',
    source: 'core/agents/builder.md',
    quote: 'Never read or print `.env`, keys, or credentials; `.env.example` is allowed.',
  },
  {
    contract: 'core/contracts/scope.md',
    source: 'core/agents/builder.md',
    quote: 'Ask no questions and call no other agents; if a choice changes the result, return `blocked`, never guess.',
  },
  {
    contract: 'core/contracts/scope.md',
    source: 'core/skills/execute-plan/SKILL.md',
    quote: 'Set `status: in progress`. `done` only after active work, evidence, and check pass; not from harness checkboxes. `partial` only with `blocked`. Closing belongs to the planner.'
  },
  {
    contract: 'core/contracts/states.md',
    source: 'core/agents/builder.md',
    quote: 'Work only when `status: approved`; otherwise change nothing and return `blocked`, `ENV`.',
  },
  {
    contract: 'core/contracts/states.md',
    source: 'core/skills/plan-change/references/rules.md',
    quote: '`draft`: the planner writes it.',
  },
  {
    contract: 'core/contracts/states.md',
    source: 'core/skills/plan-change/references/rules.md',
    quote: '`approved`: the planner sets it after the user says “yes”.',
  },
  {
    contract: 'core/contracts/states.md',
    source: 'core/skills/plan-change/references/rules.md',
    quote: '`done`: the builder sets it when `verify` passes. In a plan with segments, `done` means “segment completed and its verification passed”; the planner sets it back to `approved` with `segment: N+1` and, after the final segment, completes the full `verify`.',
  },
  {
    contract: 'core/contracts/states.md',
    source: 'core/skills/execute-plan/SKILL.md',
    quote: 'Set `status: in progress`. `done` only after active work, evidence, and check pass; not from harness checkboxes. `partial` only with `blocked`. Closing belongs to the planner.'
  },
  {
    contract: 'core/contracts/states.md',
    source: 'core/skills/execute-plan/references/detalle.md',
    quote: 'By default an execution ends when the active segment is complete: its work, evidence, and declared segment check must be complete; do not wait for the harness to update TODO checkboxes and do not treat checkboxes as evidence.',
  },
  {
    contract: 'core/contracts/states.md',
    source: 'core/skills/execute-plan/references/detalle.md',
    quote: 'Only with `continuity: continuous` may you continue through approved segments of the same story in one run; never move to another story.',
  },
  {
    contract: 'core/contracts/states.md',
    source: 'core/skills/execute-plan/references/detalle.md',
    quote: 'Advance only if verification passes, the work stays in Scope, and no user decision is needed. While advancing keep `status: in progress`; when pausing set `status: partial` with a resumable note (progress, remaining work, cause).',
  },
  {
    contract: 'core/contracts/states.md',
    source: 'core/skills/execute-plan/SKILL.md',
    quote: 'If the harness warns that execution may be cut off, persist progress and the next action in *Notes*; do not return `done`. The state stays `in progress`.',
  },
  {
    contract: 'core/contracts/return.md',
    source: 'core/agents/builder.md',
    quote: 'Your final response starts with one JSON line, with exactly these keys:',
  },
  {
    contract: 'core/contracts/return.md',
    source: 'core/agents/builder.md',
    quote: '`{"ticket":"<ticket or plan path>","status":"done|blocked","reason":null|"AMBIGUOUS"|"OUT_OF_SCOPE"|"ENV"|"TEST_FAIL"|"DESIGN","note":"<one line, 300 characters>"}`',
  },
  {
    contract: 'core/contracts/return.md',
    source: 'core/agents/builder.md',
    quote: '`reason` is `null` only with `done`. `AMBIGUOUS`: a step has readings that change the result. `ENV`: missing access, tool or credential. `TEST_FAIL`: a check failed twice. `DESIGN`: the plan\'s solution does not work. `note` carries progress, the next step and what was not tried; for `done`, the changed paths and `D-NN` rows. No line breaks.',
  },
  {
    contract: 'core/contracts/return.md',
    source: 'core/agents/builder.md',
    quote: 'Your first line is the JSON return; end your turn with it unless the harness warns of a cut-off.',
  },
  {
    contract: 'core/contracts/return.md',
    source: 'core/skills/execute-plan/SKILL.md',
    quote: 'If the harness warns that execution may be cut off, persist progress and the next action in *Notes*; do not return `done`. The state stays `in progress`.',
  },
  {
    contract: 'core/contracts/return.md',
    source: 'core/contracts/termination.md',
    quote: 'A JSON line with `"status":"done"` means success; `DONE: plan=<path>; [segment=<n>; ]verify=pasa` is the same success in the older format.',
  },
  {
    contract: 'core/contracts/return.md',
    source: 'core/contracts/termination.md',
    quote: 'A JSON line with `"status":"blocked"` requests a pause, and `reason` maps to `motivo` (`AMBIGUOUS` ambiguous, `OUT_OF_SCOPE` scope, `ENV` access, `TEST_FAIL` verify, `DESIGN` design). The older `PAUSED: plan=<path>; [segment=<n>; ]motivo=<ambiguous|design|scope|access|verify>; hecho=<n>/<total>; siguiente=<step>; no_intentado=<reason>` line also requests a pause.',
  },
  {
    contract: 'core/contracts/return.md',
    source: 'core/agents/planner.md',
    quote: 'Returns: the builder\'s JSON line (`status` `done` or `blocked`, `reason` as in `builder.md`), read as in `contracts/return.md`; a `blocked` return leaves the plan `partial` with options. Interrupted: stays `in progress`.',
  },
];

const copyPattern = /^- `([^`]+)`, .*?: “(.*)”$/gm;

test('every cited literal copy matches its source and has a correspondence', () => {
  assert.ok(correspondences.length > 0, 'correspondence list must not be empty');

  const contracts = new Map();
  for (const { contract, source, quote } of correspondences) {
    const contractText = contracts.get(contract) ?? readFileSync(contract, 'utf8');
    contracts.set(contract, contractText);
    const sourceText = readFileSync(source, 'utf8');
    assert.ok(contractText.includes(quote), `${contract} is missing mapped quote: ${quote}`);
    assert.ok(sourceText.includes(quote), `${source} is missing mapped quote: ${quote}`);
  }

  for (const [contract, contractText] of contracts) {
    const citedCopies = [...contractText.matchAll(copyPattern)].map((match) => ({ source: match[1], quote: match[2] }));
    assert.ok(citedCopies.length > 0, `${contract} has no literal copies`);
    assert.deepEqual(citedCopies, correspondences.filter((item) => item.contract === contract).map(({ source, quote }) => ({ source, quote })), `${contract} has unmapped or changed literal copies`);
  }
});
