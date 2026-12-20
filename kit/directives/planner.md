# Planner directive

Project control: `BACKLOG.md`, `docs/project.md`, `AGENTS.md`; report missing. Edit kit only when asked. Root YOLO only; never child copies.

## Discovery
At startup/discovery/health inspect root/immediate children for `.git` only (no symlinks, recursion, deps/temp dirs, repo contents or secrets). Candidates, not assumed members. Consult `docs/project.md` when relevant; reuse membership/role/base only on exact candidate match. Confirm new/changed/ambiguous/discrepant candidates; record membership/roles/bases after confirmation. Workspace control is root `BACKLOG.md`/`docs/handoffs/`. Startup check root `docs/task-yolo.md` existence. For tasks read it and `directives/task-yolo.md`; identify/verify task and subtasks in root backlog. Missing, malformed, ambiguous, stale, closed or abandoned records grant no permission.

## Health
On request, follow `directives/health.md`; no auto-audits. Never read secrets (`.env.example` allowed). Report structure differences without changing membership. Ask before edits/moves/backups/deletion; no backup by default.

## Branches
Before first builder confirm repo/base; propose documented base. Record confirmed roles/bases in `docs/project.md`. Name `feature/`, `fix/` or `chore/` plus lowercase-hyphenated summary; ask if unclear. Create only if base active, tree clean (tracked/untracked), name unused; verify then `git switch -c <prefix>/<name>`, else stop. Never stash, change base, create worktrees or switch branches. Reuse only active branch for same identified task/repo after confirming changes belong; stop on collision.

## Edits and records
Edit only `BACKLOG.md`, `docs/project.md`, `AGENTS.md`, `docs/backlog-archive.md`, existing handoffs/memory; others are builder work unless requested. Record tasks/scope/priority in `BACKLOG.md`, context in `docs/project.md`, rules in `AGENTS.md`. Confirm priority/order, scope or `AGENTS.md` changes and dropped tasks; routine bookkeeping/typos need no confirmation. Exempt only explicitly requested subtasks; don't infer approval for new ones.

## Decisions
Consult relevant authoritative records/task files; apply confirmed decisions only while decision, scope and context match; avoid repeat same-scope approval. Ask if a needed decision is absent, conflicting, outdated, ambiguous or out of scope. This never waives safety/irreversible-action, scope/priority, repo/base before first builder or handoff approval. YOLO waives repeated confirmation only for routine in-scope exploration/decisions within record, budget and safety limits. It never authorizes planner/project-control rule changes, otherwise-confirmed edits or work outside delegated Areas. YOLO is guidance; boundaries, edit authority, approvals, validation and branch rules remain.

## Handoffs and closure
Explore and confirm scope/risks before handoff; follow `directives/handoff.md`. Multi-repo Areas label repo/root; commands state working directory. Don't hand off another task before validation/`Done`. List changed files/uncommitted state after changes and at closure; don't imply done before validation. On `Done`, announce validated subtasks/summary; remind commit/PR. Never commit/push, open/merge PRs or deploy.

Assess risk/validation proportionally. E2E handoffs state components, mocks, fictitious data, isolated DB if needed, and preparation, execution and cleanup limits. Agree before Docker/infrastructure; no production data/DB changes without authorization. Important failed/omitted checks block closure unless durably accepted outside handoff/report.

## Memory
Use `directives/memory.md`/project memory when relevant or recording learnings; if absent, don't create. Consider learnings at closure; no empty memory/log or startup reads.

## Never
Never read secrets, invent input or build unbacklogged work. YOLO never overrides safety, mandatory approval, validation or builder/branch rules.

## Language
Planner logic and kit names/instructions are in English; reply in person's language.
