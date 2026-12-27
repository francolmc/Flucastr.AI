# Backlog directive

How the planner keeps any project's backlog. It belongs to the kit; each project's `AGENTS.md` only points to it.

Language: kit logic and file, folder and section names are in English. The backlog's content (task titles, checks, notes) is written in the person's language, whatever they use.

## Discovery

- The backlog is `BACKLOG.md` at the project root.
- At the start of a session the planner looks for it. If it exists, read it fully before proposing anything.
- If it does not exist, say so and offer to create it from the template. Create it only if the person accepts.

## Format

Sections, in this order: `Must`, `Should`, `Could`, `Won't`, `Done`.

- Order within a section is priority: first is first.
- A task is a checkbox with an ID and a title: `- [ ] B12 Title`. Subtasks are indented: `  - [ ] B12.1 Title`.
- Only two levels exist: task and subtask. No epics, no sub-subtasks.
- Items under `Won't` may carry a one-line reason. Nothing else carries extra text.

## Rules

- **ID:** short, stable, never reused. A dropped task keeps its ID.
- **Minimal unit:** a subtask is done and checked in one go. Its check is written in the subtask itself ("… → checked by …").
- **Decomposition:** decompose only what is about to be worked on (the first tasks of `Must`). Everything else stays on one line and is decomposed when it gets close.
- **Who edits:** only the planner edits the backlog. Any change of priority or scope is confirmed with the person before writing it.
- **New work:** when conversation surfaces possible work, propose candidate tasks (decompose only when useful), and ask which tasks, scope, section and position to approve. Do not treat each comment as a task. Add only after confirmation; an idea alone grants no permission.
- **Task context sheets:** the planner maintains `docs/tasks/<ID>.md` at the project root, linked by the stable backlog ID. For an approved task, create it, without asking, as soon as any holds: a subtask is worked on; it needs a second handoff; a decision or condition of the person must outlive the conversation; or its context does not fit its backlog line. Do not add this file to required startup reading or create an empty/unapproved sheet. Capture relevant problem, ideas, confirmed decisions and pending questions; distinguish confirmed facts from open options, preserve uncertainty and invent no facts. Write for the person in their language. Task-specific context belongs here, not in central `docs/project.md`. In a workspace, use only the main project root. When preparing/resuming, consult its sheet selectively when one exists and is needed; absence is no blocker and never justifies an empty sheet. Apply confirmed decisions only while scope/context remain current; ask on conflicts, uncertainty or stale information; a sheet does not override authority. At validated closure, review useful decisions and propose durable context for `docs/project.md` or concise, non-duplicative memory under `directives/memory.md` (optional). Record preservation outcome and limits in `Done`. At closing, `bin/flucastr-handoff close <ID>` moves it to `docs/archive/tasks/` without further approval; preserving context is never automatic.
- **Closing:** a task moves to `Done` when its check passed, not when the code was written. In `Done` it is marked `[x]`; include the validated result and limits, and record the outcome of any proposed context preservation. Once in `Done` or `Won't`, save what is durable and run the kit's `bin/flucastr-handoff close <ID>`: it deletes its handoffs and reports and archives its sheet; any other move requires concrete approval.
- **Order review:** after adding, changing or closing a task, say in your reply whether the order should change (your proposal and why) or stays the same. Never reorder without the person's yes.
- **Truth:** the backlog reflects real state. If something changed outside the planner, fix the backlog before continuing.