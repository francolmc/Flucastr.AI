# Launching the builder

Run before every launch (first run, relaunch, next segment):

`node "<kit-root>/scripts/kit-preflight.mjs" <plan>`

It checks, in one pass: plan `approved`, the builder procedure, the plan seal, each `repos:` folder (branch, clean base, base up to date), `review-plan` warnings, and installed skills. Read its output, not the rules, to decide the next move.

## Order of operations

The builder refuses to start on a dirty base. Anything that leaves the tree dirty (staged removals, new files, edits outside `changes/<name>/`) must be resolved **before** the first launch, so decide it during Exploration, not after approval. Exception: a sole regular `.flucastr/lock.json` with exact unprepared Git status `??` or ` M` is warned about and preserved; staging, deletion, type change, rename/copy or any neighboring change still blocks. Never ask the person to run a command that dirties the tree without saying so first and saying how it ends (commit it, or undo it with `git restore --staged -- <path>`). `git rm --cached` stages a deletion: the tree is dirty until the person commits it.

## A blocker is a solution, not a status

When preflight (or anything else) blocks, the same message carries the exact command that clears it, who runs it (the person for commit, stash, pull, switch; you for plan edits), and what to expect afterwards. Do not report a blocked state and wait.

## Seal

After the person's yes at Gate 1: `node "<kit-root>/scripts/kit-preflight.mjs" sellar <plan>`. The seal covers Goal, Scope, Verification, Steps, Acceptance, Tickets and Design (plus `tramo-N.md` and `tickets/ticket-*.md`; the builder's evidence and notes in `tickets/` do not count). Evidence, Notes, Coverage and Decisions may change freely. A later edit to a sealed section needs a new yes and a new seal; `kit run` refuses a plan whose seal no longer matches. Exception: for a correction by `atascos.md` rule 4 with `escalada` absent or `auto`, reseal without asking for a new yes, unless the fix falls in the damage list (a) to (e) of that rule; `escalada: pedir` still requires the person's yes for every sealed edit.

Ask for approval only after `review-plan` is clean or its warnings are explained, and every *Evidence* cell you own is filled.

## Wording

Say "Git index (staging)" for Git's index and "registro de cambios" for `changes/README.md`; never "índice" alone. Do not tell the person a skill "must be installed" unless `kit doctor --skills` shows it missing: `kit run` already carries the builder procedure in its prompt.

## Privacy

For files the person marked as sensitive, inspect with commands that print names or sizes (`git ls-files`, `stat`, `wc -c`). Never print their contents and never use screenshots on them.

## If the builder says `blocked` for `ENV`

Read `builder-<segment>-<run>.log` before diagnosing, quote the line that shows the cause, and relaunch only after the cause is cleared and preflight is `LISTO`. Do not edit the approved plan to "fix" a launch problem.
