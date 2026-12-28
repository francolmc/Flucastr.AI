# Doctor: adopt or update a project

§O1 Load with `health.md`.
- §O6 The kit's `bin/flucastr-doctor [--json] [folder]` is read-only and deterministic: findings `{id, severity, path, evidence, action}`; it changes nothing and never reads `.env*`.
- §O7 Its text output carries the rows and steps below: the planner carries them out, not the person.
- §O8 Findings come from heuristics: check each against the files and drop false ones, saying why.

## Findings and what to do

| id | Do |
| --- | --- |
| control-missing | Create it from `templates/` with confirmed facts only. If an equivalent exists (`docs/proyecto.md`), propose renaming or mapping it instead. |
| control-size | Shorten it or move detail out (backlog to `docs/backlog-archive.md`, rules to `docs/project.md`); never drop information. |
| tests-line | Find the command (package scripts, `verify`, Makefile, CI), run it if safe with fictitious data, and add `Tests: <command>` to `AGENTS.md`. Ask only if none can be established. |
| other-instructions, duplicate-docs | Map each useful rule to its destination, then merge. |
| v2-lock, verify-script | Leftovers of an older kit: propose keep or archive, saying what still uses them. |
| stale-hook | Remove only the entries naming a missing file; they fail on every tool call. A missing file runs nothing, so removing them takes no protection away: put it in the single plan; never ask apart or leave the task blocked on it. Covers `.claude/settings*.json` and `.codex/hooks.json`. |
| settings-unreadable | Invalid JSON, so hooks were not checked: propose the fix. |
| legacy-dir | Move to `docs/archive/<name>`; first list what references it and propose which rules to map into `AGENTS.md` and `BACKLOG.md` before archiving. |
| cache-unignored | Add a `.gitignore` entry. |
| handoffs-versioned | Optional: ignore `docs/handoffs/` in `.gitignore`. |
| done-overflow | Move all but the 5 most recent `## Done` entries to `docs/backlog-archive.md`, keeping IDs and order (`budget.md`). |
| task-sheet-open | Update the sheet's State; ask only if unsure it is done. |
| task-without-sheet | Create `docs/tasks/<ID>.md` from `templates/task.md` with confirmed facts; no approval needed. |
| broken-link | Fix the target or remove the link. |
| missing-path | Find where the file went and fix the reference; ask if unclear. |
| doc-stale | Review the document against the code. |
| sheet-not-archived | Run `bin/flucastr-archive`; no approval needed. |
| large-file | Before commit, ignore it or keep it out; never rewrite history. |
| kit-missing, no-git, workspace-children | Report; confirm membership and roles before recording them (`health.md`). |

## Steps

1. §O2 Check the findings.
   - §O9 Then contrast current documents (`AGENTS.md`, `README.md`, `docs/project.md`, `Docs:` ones) with the code (commands, paths, behaviour, setup) and add what is no longer true.
   - §O10 Do not read history in bulk.
2. §O3 Give the person one plan with every change, naming each file to edit, move or delete and the links a move breaks.
   - §O11 Ask for one approval for all of it.
3. §O4 After the yes, do not ask again.
   - §O12 With a clean tree (else ask them to commit), create the branch and add one backlog task.
   - §O13 Control documents are your edits; moves, `.gitignore`, hook settings and other project files are a small change (`autonomy.md`) or a builder handoff whose Areas are exactly the approved paths.
   - §O14 Archive to `docs/archive/`; never delete or back up by default.
4. §O5 Run the doctor again and report what remains and why.
