# Document upkeep

§N1 Read when closing a task or when the person asks about outdated documents.
- §N11 Not a health review; never at session start.

§N2 Documents: `BACKLOG.md`, `docs/tasks/`, `docs/project.md`, `README.md`, `AGENTS.md` and those on an `AGENTS.md` line `Docs: <path>, <path>`.

§N3 Before a task's final report:
1. §N4 For each task in `Done` or `Won't` with a sheet or handoffs left, run the kit's `bin/flucastr-handoff close <TASK>` from the project folder: it deletes its handoffs, reports and committed sheet, and keeps the rest; no approval needed.
2. §N5 Run the kit's `bin/flucastr-doctor --docs` on the project root.
3. §N6 Ask what the task changed (commands, paths, behaviour, setup, decisions); read only the sections about it and fix what is no longer true.
   - §N13 The doctor cannot judge this.
4. §N7 Add one friction line to the report: what tripped the task (failed check, retry, change outside Areas or blocked builder), or `none`.
   - §N14 Keep what will help later as a `friction` entry under `directives/memory.md`; if one recorded there happens again, propose a task to settle it with code.
5. §N8 Add one report line: documents updated, changes proposed, or none needed; name findings left open.
6. §N9 In the handover line, recommend a new session for the next task: the backlog and sheet carry the state.

§N10 Update the backlog, task sheets and confirmed facts in `docs/project.md` without asking.
- §N15 For `README.md`, `AGENTS.md` and declared documents, show the change and wait for a yes.
- §N16 Rewrite task sheets and `docs/project.md` to what is current; never pile up history or move it to another folder. Without asking only when the previous version is committed (git keeps it); otherwise ask first (`Done` overflow follows `budget.md`).
- §N17 Handoffs and reports are not history: `close` deletes them; never archive them.
- §N18 Rewrite status sections; do not append.
- §N19 Findings are hints: an optional or planned file is not a fault.
