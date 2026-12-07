# Execute a plan: detail

Read this file from `execute-plan/SKILL.md` for segments, continuity, the execution loop, proportional tests, the pending count, and ticket mode. Outside the 5120 B cap (D-07).

Kit scripts the skill names as `node scripts/<x>` live in `<kit-root>/scripts/`, not in the project; `<kit-root>` is the path in `~/.flucastr-ai/raiz` (a `kit run` prompt already states it as `Kit root:`).

## Segment

If the plan frontmatter contains `segment: <n>`, execute that segment. `### Segment N — Story: ...` is a self-contained story: read its value, dependencies, scope, WHEN/THEN, `A#` criteria, TODO items, and *Handoff*; check each referenced `A#` and execute only that story's TODO items. Unmet declared dependencies: stop, record where to resume, and return `blocked` with `AMBIGUOUS`. For older plans, follow their steps and criteria. Read each `tramo-<n>.md` just before using it.

By default an execution ends when the active segment is complete: its work, evidence, and declared segment check must be complete; do not wait for the harness to update TODO checkboxes and do not treat checkboxes as evidence. Only with `continuity: continuous` may you continue through approved segments of the same story in one run; never move to another story. After each segment add a checkpoint to *Notes*: files changed, diff summary, check result. When the story (without continuity, the segment) is complete, stop for the planner's review in a fresh context: `/compact` or a new session. If the plan declares `Revisión: por tramo`, wait for that review before continuing. Plans without continuity keep their existing procedure. Without `continuity: continuous`, completing the active segment sets `status: done`, even if later segments remain; with `continuity: continuous`, this rule does not apply.

In continuous mode, a check that fails twice for the same cause returns `blocked`, `TEST_FAIL`: diagnose and fix once within scope; if the cause returns, pause with completed work, remaining work, and reason. Pause too if work must leave scope or needs a user decision. Time caps: with no recorded duration for the exact check in an equivalent environment, 3 minutes (Comprobación rápida, level 1) or 10 minutes (Verification, levels 2–3), and record the real duration; with one, twice that (for example `timeout <2x-segundos>s <comando>`). On expiry, or when a check takes more than twice its measured duration, leave the checkbox pending and return `blocked`, `TEST_FAIL`. Record minor in-scope decisions under `Decisions` and continue; `segment:` may advance within the same story. Advance only if verification passes, the work stays in Scope, and no user decision is needed. While advancing keep `status: in progress`; when pausing set `status: partial` with a resumable note (progress, remaining work, cause). The planner reviews it and reapproves before resumption.

Use the `Segment verification:` line for its check; if this is the plan's final segment, also run the complete *Verification*. Without `segment:`, the plan has one segment. When a story ends, leave a summary for the planner.

Scope ampliable: edit only the paths the plan lists under its ampliable scopes, noting each in *Notes*; other paths return `blocked`, `OUT_OF_SCOPE`.

## Execution loop

For each `- [ ]` step, in order:

- Group independent reads into one call and read each file once; rereading relevant material after edits or recovery is allowed. Edit files with the harness's file-editing tool.
- Workflow: read the file to change; capture its starting state with a command and record the output; make the smallest in-scope change (never omit, defer, or simplify requested work); rerun the same command and compare it with the recorded output.
- If a line declares `Falla antes`, run that command before changing anything and record its output in *Notes* (ticket mode: `tickets/notes.md`), never in *Evidence*. If it passes and Notes has no earlier record of that command failing, return `blocked`, `AMBIGUOUS`; with that record (relaunch or resume), continue.
- After each coherent unit and at each segment's close, run the `Comprobación rápida` from `AGENTS.md` (Level 1, no Docker) if present; otherwise the step's check. Run the full *Verification* once, at the end, and `Segment verification:` at its declared level.
- As soon as a step's check passes, record its evidence in *Evidence* before starting the next step; do not accumulate evidence until the segment ends. Never record evidence for a step whose check failed. Do not check steps off: the harness records progress in `state.json`.
- If a step has no explicit check, leave it unchecked and add a *Notes* line naming the step and the missing check; do not invent one or claim completion. If interrupted or incomplete, leave it unchecked and record the exact resumption point in *Notes*.
- Pending steps come from `state.json`. For a plan without it, count `- [ ]` items with the `bash pendientes-plan` block below (plan path as `$1`); a read error is not zero.
- Fix related issues within scope and record them in *Notes*; record minor decisions there too (with continuity, under *Decisions*).
- With `decisions.md`, add decisions as new rows there instead. Do not write `notes.md` or `handoff.md`: the harness generates `handoff.md` (≤15 lines) from `state.json`.
- Long output (builds, `verify`, listings): show only the tail and errors; use quiet options when available.
- Wait for long commands (`verify`, builds) with one call, using the recipe for your tool in `core/references/builder/esperas.md` (kit root). Never loop with `sleep`, `tail`, or status polling.

### Canonical counter

```bash pendientes-plan
#!/usr/bin/env bash
set -e
awk '
  /^- \[ \]/ { n++ }
  END { print n+0 }
' "$1"
```

## Proportional tests

- Test only what you created or modified and its direct dependents: for each A#, the happy path and that criterion's edges.
- At most one regression test per bug.
- Every test exercises the real product; a fixture may feed it but never replaces or rewrites what is under test.
- While building, run only the tests related to the diff (import graph or the runner's related-tests option; otherwise the test files covering the changed paths). The final gate runs the full suite.
- This never narrows a declared command: Check, Segment verification:, and Verification run exactly as written.

## Verification record

After `verify` passes, record in *Evidence* the `Fingerprint: <12 hex>` line that `verify` prints.

## Type docs

With `type: docs`, when finished, `git diff --name-only <base>` must list only `*.md` or `docs/` files; otherwise return `blocked`, `OUT_OF_SCOPE`.

## Step reports

Before each step run `node scripts/kit-nota.mjs <plan> start <n>`; once its check passes, run `... done <n>`, with `<n>` the step's number (for example `2.1`). Only the plan's steps are reported: a kit-nota failure never stops the work. In ticket mode, do not use `kit-nota` for step reports.

## Ticket mode

When the launch says `Execute ticket <path>`, the ticket replaces the plan and *Scope* for work instructions:

- In ticket mode, this section prevails over the rules that require reading or writing the plan (`status: in progress`, `kit-nota`, the decisions registry, Evidence, Notes): those are never read or written, and evidence and notes go to `tickets/`. Block with `blocked`, `ENV` only when the launcher gives no guarantee of approval and verification.

- Read the ticket and `AGENTS.md` only. Never read `plan.md`, `tramo-N.md` or `exploracion.md`. Use the ticket as the source for allowed files, steps, acceptance, checks, evidence, and return instructions. The ticket does not establish plan approval, `repos:`, verification guarantees, or harness state ownership; rely on explicit launch guarantees for approval and verification, otherwise block (first bullet). In `kit run`, the runtime reads and gates the approved plan, supplies the repository root as the working directory, runs the plan Verification and mechanical gate, and owns plan status; the builder must not infer or edit those plan details. `kit run` does not claim these guarantees for another launcher.
- No branch steps: the planner created the branch before launch (D-07). Ignore `repos:` and `Branch:`.
- Edit only the paths in the ticket's *Files you may edit*.
- Write evidence to `tickets/evidencia-<n>.md` and notes to `tickets/notes.md`, never to `plan.md`.
- Evidence format (the ticket gate reads it; anything else does not count): one block per run, **with no label line**: `$ <command>` exactly as the ticket writes it, the output, and `exit N`; a blank line separates blocks. Each block is read on its own: a block never takes the `exit` of another.
- Do not label blocks with `A#`: the ticket does not carry the plan's numbers (the numbers `kit-check` shows for ticket checks are not the plan's), and a block labelled with another `A#` does not count. A plan criterion is covered by a block whose command is exactly the one its line declares with `check with` and whose exit is `0`; a command that merely contains it does not count.
- Finish with the JSON return of `builder.md`, whose `ticket` is the ticket path.
