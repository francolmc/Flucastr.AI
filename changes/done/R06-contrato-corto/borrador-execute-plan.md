---
name: execute-plan
description: "Execute an approved plan in `changes/<name>/plan.md`: follow its steps, fix issues within scope, run `verify`, and record real evidence. Use when building."
---

# Execute a plan

Input: the plan path. Limits and return: `core/agents/builder.md`.

## Before starting

1. Read the whole plan, one segment at a time.
2. With `Branch:`, for each `repos:` folder (`.` is the root), run `git` there. No `.git`: note it in *Notes*. Branch already current: continue. Branch exists (`git rev-parse --verify --quiet refs/heads/<branch>`): `blocked`, `ENV`. Base (`base:`, else `git symbolic-ref --short refs/remotes/origin/HEAD`, else `main` or `master`): `git status` and `git diff` show no changes outside `changes/<name>/`, else `blocked`, `ENV`. Then `git switch -c <branch>`. No `repos:`: `blocked`, `AMBIGUOUS`.
3. Set `status: in progress`. Set `done` only when `verify` (or the segment check) passed; `partial` only with `blocked`.

`type: docs`: when finished, `git diff --name-only <base>` lists only `*.md` or `docs/` files, else `blocked`, `OUT_OF_SCOPE`.

## Segment

With `segment: <n>`, execute only that segment: its `### Segment N — Story: ...` value, WHEN/THEN, `A#` criteria, TODO items and *Handoff*. Unmet dependency: `blocked`, `AMBIGUOUS`. Older plans: their steps and criteria; read each `tramo-<n>.md` just before using it.

An execution ends when the active segment is complete. Only with `continuity: continuous` may you advance through approved segments of the same story, never another story, and only if its check passes, the work stays in Scope and no decision is needed. Add a checkpoint to *Notes* per segment: files changed, diff summary, check result. `Revisión: por tramo` waits for review. Plans without continuity keep their existing procedure.

In continuous mode, a check failing twice for one cause, work leaving Scope, or a user decision: pause as `blocked` with completed and remaining work. Time caps: with no recorded duration for the exact check, 3 minutes (level 1) or 10 minutes (levels 2–3); with one, twice that (`timeout <2x-segundos>s <comando>`). On expiry, leave the checkbox pending and return `blocked`, `TEST_FAIL`. Record minor in-scope decisions in *Decisions* and continue. Pausing sets `status: partial` with a resumable note (progress, remaining work, cause); the planner reapproves before resumption.

## Loop

For each `- [ ]` step, in order:

- Read each file once, capture its starting state, make the smallest in-scope change, rerun the same check, compare.
- After each unit and at each segment's close, run the `Comprobación rápida` from `AGENTS.md` (level 1) when present, else the step's check. Run `Segment verification:` at its level; the full *Verification* once, at the end.
- As soon as a check passes, record its evidence in *Evidence*, before the next step. Do not check steps off.
- No explicit check: leave the step unchecked and add a *Notes* line naming the missing check. Interrupted: leave it unchecked and note the resumption point.
- Pending steps come from `state.json`; without it, count with the block below (a read error is not zero).
- Fix related issues in scope and note them. Add decisions as rows in `decisions.md`; never write `notes.md` or `handoff.md`.
- Show only the tail and errors of long output; wait for long commands in one call (`core/references/builder/esperas.md`).

```bash pendientes-plan
#!/usr/bin/env bash
set -e
awk '
  /^- \[ \]/ { n++ }
  END { print n+0 }
' "$1"
```

Proportional tests: test only what you changed and its direct dependents (each A#: happy path and edges); at most one regression test per bug; tests exercise the real product. While building, run related tests only; the final gate runs the full suite. Never narrow a declared command.

## Final verification

Run *Verification* exactly as written, after the other steps; if it passes, record its evidence. If it fails, find the root cause, fix it, and rerun once. Before a rerun, run `node scripts/kit-verificado.mjs estado --nivel <nivel>`: exit 3 means the same tree already failed, so fix the cause first; exit 0 means already verified. A second failure: `blocked`, `TEST_FAIL`, with diagnosis. The harness records `Fingerprint:`; do not copy it.

## Pausing

Before `blocked` with `AMBIGUOUS` or `ENV`, search `decisions.md` (without it, `Resuelto:` under *Decisions already taken*); apply an `active` decision; do not ask again. On a blocker, run `node scripts/kit-nota.mjs <plan> blocked "<cause>"` once. On a cut-off warning, persist progress and the next action in *Notes* and end without JSON; the state stays `in progress`. Do not guess; leave completed work intact.

## Ticket mode

With `Execute ticket <path>`: read only the ticket and `AGENTS.md`; no branch steps; edit only *Files you may edit*; write evidence to `tickets/evidencia-<n>.md` and notes to `tickets/notes.md`, never to `plan.md`.
