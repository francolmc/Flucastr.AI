# Doctor: adopt or update a project

Load with `health.md`. The kit's `bin/flucastr-doctor [--json] [folder]` is read-only and deterministic: it lists findings `{id, severity, path, evidence, action}` and changes nothing. Run it first on the project root; it never reads `.env*`. Findings are candidates from heuristics, not orders: confirm each with the person.

## Findings and what to propose

| id | Propose |
| --- | --- |
| control-missing | Create the document from `templates/` (`agents.md`, `backlog.md`, `project.md`) once the person accepts; fill in only confirmed facts. If the evidence names an existing equivalent (`docs/proyecto.md`), propose renaming or mapping it instead. |
| control-size | Shorten it or move detail out (backlog to `docs/backlog-archive.md`, rules to `docs/project.md`); never drop information silently. |
| tests-line | Ask for the project's test command; add `Tests: <command>` to `AGENTS.md`. |
| other-instructions, duplicate-docs | Map each useful rule to its destination; ask before merging or replacing. |
| v2-lock, verify-script | Leftovers of an older kit: ask whether to keep or archive. |
| stale-hook, settings-unreadable | A hook points to a file that no longer exists, so it fails on every tool call; or the settings file is not valid JSON and its hooks were not checked. Show the entry; the person edits the settings file. Covers `.claude/settings*.json` and `.codex/hooks.json`. |
| legacy-dir | Candidate for `docs/archive/<name>`; list what references it first. Read the top-level documents named in the evidence and propose which rules to map into `AGENTS.md` and `BACKLOG.md` before archiving. |
| cache-unignored | Propose a `.gitignore` entry. |
| handoffs-versioned | Optional: keep `docs/handoffs/` local with a `.gitignore` entry. |
| done-overflow | Move all but the 5 most recent `## Done` entries to `docs/backlog-archive.md`, keeping IDs and order (`budget.md`). |
| task-sheet-open | Update the sheet's State; ask only if unsure the task is really done. |
| task-without-sheet | Create `docs/tasks/<ID>.md` from `templates/task.md` with confirmed facts only; no approval needed. |
| broken-link | Fix the target or remove the link; list links affected by any move first. |
| missing-path | Ask whether the path was renamed, is not created yet or is stale; fix the reference. Optional documents never raise it. |
| doc-stale | Review the document with `directives/documents.md`; informational. |
| sheet-not-archived | Run `bin/flucastr-archive` (no approval). |
| large-file | Before commit, ignore it or keep it out; never rewrite history. |
| kit-missing, no-git, workspace-children | Report; confirm membership and roles before recording them (see `health.md`). |

## Applying

Present each action with its finding id, exact source and destination, effect on references and rationale; the person approves one by one. Control documents are planner edits. Moves, archiving, `.gitignore` and any other project file go in a builder handoff whose Areas are exactly the approved paths, checked with `flucastr-scope`. Archive to `docs/archive/`; never delete or back up by default. Moving breaks internal links: list them and do not rewrite them unless approved. Re-run the doctor after applying and report what remains.
