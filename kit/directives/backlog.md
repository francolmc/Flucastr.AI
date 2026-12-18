# Backlog directive

Rules the planner follows to create and maintain the backlog of any project. This document belongs to the kit; each project's `AGENTS.md` only points to it.

Language: this directive and all kit logic are in English, as are file and folder names and section names. The backlog's content (task titles, checks, notes) is written in the person's language, so they can read it; follow whatever language the person uses.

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
- **New work:** when the planner finds a new task mid-work, it proposes a section and position; it is added only after the person confirms.
- **Closing:** a task moves to `Done` when its check passed, not when the code was written. In `Done` it is marked `[x]`.
- **Truth:** the backlog reflects real state. If something changed outside the planner, fix the backlog before continuing.
- **Task YOLO:** the planner may maintain only the root `docs/task-yolo.md` authorization record as directed by `directives/task-yolo.md`; this does not change backlog authority, status, or the two-level task limit.
