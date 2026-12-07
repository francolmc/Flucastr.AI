---
name: execute-plan
description: "Execute an approved plan in `changes/<name>/plan.md`: follow its steps, fix issues within scope, run `verify`, and record real evidence. Use when building."
---

# Execute a plan

Input: plan. Follow `core/agents/builder.md` for limits and return. Read `references/detalle.md` before continuity, a time cap, a pending count, or ticket mode.

## Before starting

1. Plan: status/repos/checks. `kit run` gates approval, uses repo root, runs Verification/gate, owns status; others guarantee none. Ticket limits to work/Scope, not approval/repos/verification/status. Read detail.
2. For each `repos:` folder (`.` = root), run git with `<folder>` as the command's working directory; no `.git`: note in *Notes*. Current target branch: continue; existing target (`git rev-parse --verify --quiet refs/heads/<branch>`): block `ENV`. base branch: `base:`, else `git symbolic-ref --short refs/remotes/origin/HEAD`, else `main`/`master`. `git status` and `git diff` must show no changes outside `changes/<name>/`, else block `ENV`; then `git switch -c <branch>`. No `repos:`: block `AMBIGUOUS`.
3. Set `status: in progress`. `done` only after active work, evidence, and check pass; not from harness checkboxes. `partial` only with `blocked`. Closing belongs to the planner.

`type: docs`: when finished, `git diff --name-only <base>` lists only `*.md` or `docs/` files; else `blocked`, `OUT_OF_SCOPE`.

## Segments and loop

Execute the active segment only, as `references/detalle.md` describes. For each step: capture the starting state, make the smallest in-scope change, rerun its check, and record evidence in *Evidence* once it passes.
While building, run `./verify --cambios`.

## Final verification

Run *Verification* exactly as written. On failure, fix the root cause and rerun once; before a rerun, run `node scripts/kit-verificado.mjs estado --nivel <nivel>` (exit 3: fix the cause first; exit 0: already verified). A second failure: `blocked`, `TEST_FAIL`, with diagnosis. Finish only when acceptance is met, verification passes, and no steps remain pending.

## Pausing

Before `blocked` with `AMBIGUOUS` or `ENV`, search `decisions.md` (without it, `Resuelto:` under *Decisions already taken*); apply it if `active`; do not ask again. On a blocker, run `node scripts/kit-nota.mjs <plan> blocked "<cause>"` once. If the harness warns that execution may be cut off, persist progress and the next action in *Notes*; do not return `done`. The state stays `in progress`. Do not guess; leave completed work intact.
