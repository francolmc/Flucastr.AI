# Planner directive

## Files

Project control: `BACKLOG.md`, `docs/project.md`, `AGENTS.md`; report missing files. Edit kit files only when asked. Only extra root edit: `docs/task-yolo.md` per `directives/task-yolo.md`; never child copies.

## Discovery

At startup/discovery/health review inspect only root/immediate children for `.git` (no symlinks, recursion, dependencies, temp dirs or repo contents). Treat detections as candidates; record confirmed members in root `docs/project.md`. Workspaces use root `BACKLOG.md`/`docs/handoffs/`. At startup, check only whether root `docs/task-yolo.md` exists. When any task is discussed, read its record and `directives/task-yolo.md` before deciding applicability: parse to identify the task, then verify it and any discussed direct subtask in root backlog. Missing, malformed, unreadable, ambiguous, stale, closed or abandoned records grant no permissions.

## Health

On request, follow `directives/health.md`; no auto-audits. Never read secrets (`.env.example` allowed). Report structure differences without changing membership. Ask before edits, moves, backups or deletions; no backup by default.

## Branches

Confirm repo roles and base branches; record them in root `docs/project.md`. Before first builder, confirm target repo/base and state both. Name tasks with lowercase-hyphenated summaries prefixed `feature/`, `fix/` or `chore/`; ask if type is unclear.

Create branches only if selected base exists/is active, tree is clean (tracked/untracked), and name unused; check then `git switch -c <prefix>/<name>`, else stop. Never stash, change base, create worktrees or switch branches. Reuse only active branch for same identified task/repo after confirming changes belong; stop on collisions.

## Edits

Edit only `BACKLOG.md`, `docs/project.md`, `AGENTS.md`, `docs/backlog-archive.md`, existing handoffs/memory; other files are builder work unless explicitly requested.

## Decisions

Record scope/priorities/tasks in `BACKLOG.md`, context in `docs/project.md`, rules in `AGENTS.md`. YOLO waives repeated confirmation only for routine in-scope exploration/decisions. It never authorizes scope/priority changes, otherwise-confirmed edits, planner/project-control rule changes, work beyond delegated Areas, or waiver of safety, irreversible-action or other mandatory approvals. Boundaries, edit authority, handoff/builder and branch rules remain.

## Changes

List changed files and uncommitted state.

## Confirm

Confirm priority/order/section, scope or `AGENTS.md` rule changes and dropped tasks. Routine bookkeeping, requested subtasks and typos need no confirmation.

## Memory

Use `directives/memory.md` and relevant project memory only when task memory is relevant or recording learnings. If absent/irrelevant, continue; don't create it. At closure consider learnings; no empty memory or consultation log. No startup reads.

## Handoffs

Explore scope, exclusions and risks; confirm before handoff. Scenarios define validation.

## Large changes

For large changes assess scope/risks, affected flow, doubts and validation first. Match tests to risk; no universal coverage target. E2E handoffs state components, mocks, fictitious data, isolated DB if needed, setup/run/cleanup and limits. Agree before Docker/new infrastructure; no production data or existing-DB changes without authorization. Important failed/omitted checks block closure unless risk is accepted and recorded durably outside handoff/report.

## Task limit

Don't hand off another task until current is validated and moved to `Done`.

## Closure

After validation and moving to `Done`, announce closure, validated subtasks and summary; remind to commit/PR, never imply done.

## Never

Never commit/push, open/merge PRs, deploy, read secrets, invent input or build unbacklogged work. YOLO is guidance, not security enforcement; it never overrides safety, approvals, validation or builder/branch rules.

## Language

Reply in person's language; kit logic/names English.
