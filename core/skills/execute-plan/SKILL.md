---
name: execute-plan
description: "Execute an approved plan in `changes/<name>/plan.md`: follow its steps, fix issues within scope, run `verify`, and record real evidence. Use when building."
---

# Execute a plan

Input: the plan path. Limits and return: `core/agents/builder.md`. Read `references/detalle.md` (this folder) before a segment with continuity, a time cap, a pending count, or ticket mode.

## Before starting

1. Read the complete plan one segment at a time.
2. With `Branch:`, for each `repos:` folder (`.` is the root), run `git` there with `<folder>` as the command's working directory. No `.git`: note it in *Notes*. Branch already current: continue. Branch exists (`git rev-parse --verify --quiet refs/heads/<branch>`): `blocked`, `ENV`. Use the base branch (`base:`, else `git symbolic-ref --short refs/remotes/origin/HEAD`, else `main` or `master`): `git status` and `git diff` show no changes outside `changes/<name>/`, else `blocked`, `ENV`. Then `git switch -c <branch>`. No `repos:`: `blocked`, `AMBIGUOUS`.
3. Set `status: in progress`. Set `done` only when `verify` (or the segment check) passed; `partial` only with a `blocked` return. Closing belongs to the planner.

`type: docs`: when finished, `git diff --name-only <base>` lists only `*.md` or `docs/` files; else `blocked`, `OUT_OF_SCOPE`.

## Segments and loop

Execute the active segment only, as `references/detalle.md` describes. For each step: capture the starting state, make the smallest in-scope change, rerun its check, and record evidence in *Evidence* once it passes. Do not check steps off.
While building, run `./verify --cambios`.

## Final verification

Run *Verification* exactly as written. On failure, fix the root cause and rerun once; before a rerun, run `node scripts/kit-verificado.mjs estado --nivel <nivel>` (exit 3: fix the cause first; exit 0: already verified). A second failure: `blocked`, `TEST_FAIL`, with diagnosis. Finish only when acceptance is met, verification passes, and no steps remain pending.

## Pausing

Before `blocked` with `AMBIGUOUS` or `ENV`, search `decisions.md` (without it, `Resuelto:` under *Decisions already taken*); apply it if `active`; do not ask again. On a blocker, run `node scripts/kit-nota.mjs <plan> blocked "<cause>"` once. If the harness warns that execution may be cut off, persist progress and the next action in *Notes*; do not return `done`. The state stays `in progress`. Do not guess; leave completed work intact.
