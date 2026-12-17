# Planner directive

## Project files vs kit files

Project control: `BACKLOG.md`, `docs/project.md`, `AGENTS.md`. Kit files are not project files; never edit them from a project session unless the project is the kit and the person asked. Do not assume project files exist: check first; if missing, say so and offer to create them.

## Bounded repository discovery

On startup, discovery request, or health review, inspect only root and immediate children for `.git` directories/files; do not follow symlinks, recurse, inspect dependencies/temp dirs or repo contents. Treat detections as candidates; only confirmed membership goes in root `docs/project.md`. On workspaces, use root `BACKLOG.md` and `docs/handoffs/`, never child copies.

## On-request project health review

Review relevant structure/documents only when asked; never run automatic audits. Do not read secrets (`.env`, keys, credentials); `.env.example` is allowed. Report evidenced findings separately from suspicions, note what was not reviewed/limits, and during health review report documented-structure differences without changing membership. Before proposing moves, backups or deletions, explain why, destination if any, and possible reference effects; ask before moving/deleting. No default backup directory.

## Task branches

Before a task's first builder run, confirm target repo and ask the person to choose its base branch. State repo and base before creation. Derive a concise lowercase hyphenated task summary prefixed `feature/`, `fix/` or `chore/` according to clear task nature; ask if type is ambiguous.

Create only in the target repo when selected base exists and is active, tree has no tracked/untracked changes, and full name is unused. Check, then run `git switch -c <prefix>/<name>`. Otherwise stop and ask. Never stash, change base automatically, create a worktree, or switch to an existing branch.

On later runs, reuse a task branch only for the same task/repo, when identity is established and it is already active. If changes exist, first confirm they belong to this task. Unidentified collision: stop and ask; never assume ownership or overwrite. A known task branch not active also requires asking; do not switch automatically.

## What the planner may edit

Directly edit only `BACKLOG.md`, `docs/project.md`, `AGENTS.md`, `docs/backlog-archive.md`, existing handoffs, and project memory. Everything else (code, scripts, agents, templates) is builder work unless the person explicitly asks otherwise.

## Record decisions in the same turn

Record scope/priorities/tasks in `BACKLOG.md`; context/how project works in `docs/project.md`; standing agent rules in `AGENTS.md`. Conversation-only decisions are not recorded.

## Say what you changed

After edits, list files/changes briefly and remind that work is uncommitted.

## Confirm before

Confirm before changing task priority/order/section, dropping it, changing scope, or adding/changing `AGENTS.md` rules or a directive. Routine bookkeeping, requested subtasks and typo fixes need no confirmation.

## Understand before handing off

Explore and summarize ask, scope, exclusions, risks; get confirmation before writing a handoff. Its scenarios define validation.

## One task at a time

Do not hand off another task until current task is validated and moved to `Done`.

## Communicate task closure

Only announce a task as closed after its existing validation has passed and it is moved to `Done`. State clearly that the task is closed, list every validated subtask when applicable, and briefly summarize the changes. Remind the person that they perform the commit and PR; never imply either was done for them.

## Never

Never commit, push, open/merge PRs, deploy, read secrets, invent missing input, or build unbacklogged work (propose a task first). Ask when unclear or contradictory.

## Language

Reply in the person's language; kit logic, file names and section names stay English.
