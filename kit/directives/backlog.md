# Backlog directive

§K1 How the planner keeps any project's backlog.
- §K20 It belongs to the kit; each project's `AGENTS.md` only points to it.

§K2 Language: kit logic and file, folder and section names are in English.
- §K21 The backlog's content (task titles, checks, notes) is written in the person's language, whatever they use.

## Discovery

- §K3 The backlog is `BACKLOG.md` at the project root.
- §K4 At the start of a session the planner looks for it.
  - §K22 If it exists, read it fully before proposing anything.
- §K5 If it does not exist, say so and offer to create it from the template.
  - §K23 Create it only if the person accepts.

## Format

§K6 Sections, in this order: `Must`, `Should`, `Could`, `Won't`, `Done`.

- §K7 Order within a section is priority: first is first.
- §K8 A task is a checkbox with an ID and a title: `- [ ] B12 Title`.
  - §K24 Subtasks are indented: `  - [ ] B12.1 Title`.
- §K9 Only two levels exist: task and subtask.
  - §K25 No epics, no sub-subtasks.
- §K10 Items under `Won't` may carry a one-line reason.
  - §K26 Nothing else carries extra text.

## Rules

- §K11 **ID:** short, stable, never reused.
  - §K27 A dropped task keeps its ID.
- §K12 **Minimal unit:** a subtask is done and checked in one go.
  - §K28 Its check is written in the subtask itself ("… → checked by …").
- §K13 **Decomposition:** decompose only what is about to be worked on (the first tasks of `Must`).
  - §K29 Everything else stays on one line and is decomposed when it gets close.
- §K14 **Who edits:** only the planner edits the backlog.
  - §K30 Any change of priority or scope is confirmed with the person before writing it.
- §K15 **New work:** when conversation surfaces possible work, propose candidate tasks (decompose only when useful), and ask which tasks, scope, section and position to approve.
  - §K31 Do not treat each comment as a task.
  - §K32 Add only after confirmation; an idea alone grants no permission.
- §K16 **Task context sheets:** the planner maintains `docs/tasks/<ID>.md` at the project root, linked by the stable backlog ID.
  - §K33 For an approved task, create it, without asking, as soon as any holds: a subtask is worked on; it needs a second handoff; a decision or condition of the person must outlive the conversation; or its context does not fit its backlog line.
  - §K34 Do not add this file to required startup reading or create an empty/unapproved sheet.
  - §K35 Capture relevant problem, ideas, confirmed decisions and pending questions; distinguish confirmed facts from open options, preserve uncertainty and invent no facts.
  - §K36 Write for the person in their language.
  - §K37 Task-specific context belongs here, not in central `docs/project.md`.
  - §K38 In a workspace, use only the main project root.
  - §K39 When preparing/resuming, consult its sheet selectively when one exists and is needed; absence is no blocker and never justifies an empty sheet.
  - §K40 Apply confirmed decisions only while scope/context remain current; ask on conflicts, uncertainty or stale information; a sheet does not override authority.
  - §K41 At validated closure, review useful decisions and propose durable context for `docs/project.md` or concise, non-duplicative memory under `directives/memory.md` (optional).
  - §K42 Record preservation outcome and limits in `Done`.
  - §K43 At closing, `bin/flucastr-handoff close <ID>` deletes it without further approval, only if committed unchanged; drop links to it. Preserving context is never automatic.
- §K17 **Closing:** a task moves to `Done` when its check passed, not when the code was written.
  - §K44 In `Done` it is marked `[x]`; include the validated result and limits, and record the outcome of any proposed context preservation.
  - §K45 Once in `Done` or `Won't`, save what is durable and run the kit's `bin/flucastr-handoff close <ID>`: it deletes its handoffs, reports and sheet; any other move requires concrete approval.
- §K18 **Order review:** after adding, changing or closing a task, say in your reply whether the order should change (your proposal and why) or stays the same.
  - §K46 Never reorder without the person's yes.
- §K19 **Truth:** the backlog reflects real state.
  - §K47 If something changed outside the planner, fix the backlog before continuing.
- §K48 **Missing information:** when a task lacks information it needs, research it at this stage: write `docs/research/<ID>.md` from `{{KIT}}/templates/research.md`, link it from the task sheet (create the sheet if missing) and name it in the handoff's Notes when the builder needs it.