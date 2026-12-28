# Document upkeep

Read when closing a task or when the person asks about outdated documents. Not a health review; never at session start.

Documents: `BACKLOG.md`, `docs/tasks/`, `docs/project.md`, `README.md`, `AGENTS.md` and those on an `AGENTS.md` line `Docs: <path>, <path>`.

Before a task's final report:
1. For each task now in `Done` or `Won't`, run the kit's `bin/flucastr-handoff close <TASK>` from the project folder: it deletes its handoffs and reports, keeps other files and archives closed sheets; no approval needed. With none, run `bin/flucastr-archive`.
2. Run the kit's `bin/flucastr-doctor --docs` on the project root.
3. Ask what the task changed (commands, paths, behaviour, setup, decisions); read only the sections about it and fix what is no longer true. The doctor cannot judge this.
4. Add one friction line to the report: what tripped the task (failed check, retry, change outside Areas or blocked builder), or `none`. Keep what will help later as a `friction` entry under `directives/memory.md`; if one recorded there happens again, propose a task to settle it with code.
5. Add one report line: documents updated, changes proposed, or none needed; name findings left open.
6. In the handover line, recommend a new session for the next task: the backlog and sheet carry the state.

Update the backlog, task sheets and confirmed facts in `docs/project.md` without asking. For `README.md`, `AGENTS.md` and declared documents, show the change and wait for a yes. Never delete information: move history verbatim to `docs/archive/`, asking first (`Done` overflow follows `budget.md`). Handoffs and reports are not history: `close` deletes them; never archive them. Rewrite status sections; do not append. Findings are hints: an optional or planned file is not a fault.
