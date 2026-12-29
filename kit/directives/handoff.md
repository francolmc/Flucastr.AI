# Handoff directive

§H1 Work passes between planner and builder only as files.
- §H24 The builder reads the repository, never the planner's conversation, and writes only in Areas.

## Location and lifecycle

- §H2 Handoff: `docs/handoffs/<ID>.md`.
  - §H25 Report: `docs/handoffs/<ID>.report.md`.
  - §H26 `<ID>` is the backlog task or subtask ID (e.g. `B12.1`).
- §H3 The planner writes the handoff.
  - §H27 The builder writes the report.
- §H4 Both are temporary, never archived.
  - §H28 Once the task is in `Done` or `Won't` and durable facts are saved, run the kit's `bin/flucastr-handoff close <TASK>`.

## Handoff (planner → builder)

§H5 Sections, in this order.
- §H29 Keep it under 3 KB.

- §H6 `# <ID> <title>`
- §H7 **Goal:** what to build, in one or two lines.
- §H53 **Request:** the person's own words about this work, verbatim and in their language, never summarized or translated; if they do not fit, put them verbatim in the task sheet and name it here.
  - §H54 A Scenario that contradicts them is reported, not built.
- §H8 **Areas:** the only files or folders the builder may change, one per line as `` - `path` `` with nothing else on the line.
  - §H30 It may read the rest of the repository, never secrets.
- §H9 **Scenarios:** one or more, each in this form:
  - §H10 **Given** the starting state, **When** the action, **Then** the observable result.
  - §H11 Each scenario must be checkable by running something or reading a file; a scenario that cannot be checked is rewritten.
- §H12 **`## Check`:** one ``- `<command>` `` per line, or one ``- none — <reason>``; `prepare` refuses it when missing, empty or malformed.
- §H13 **Notes:** constraints, risks, existing files to match or preserve, and anything the builder must not decide alone.

§H14 For a single-repository project, keep Areas paths relative to the main project root.
- §H31 For a confirmed multi-repository workspace, keep the handoff and report in the main root's `docs/handoffs/`.
- §H32 Areas use the same format: paths relative to the main root, so a child repository's path starts with its folder; no labels.
- §H33 Name repositories and roles in Notes.
- §H34 In scenarios, write repository-specific commands with an explicit working directory (for example, `cd child-repo && npm test`), never as if the main root were that repository.

§H15 The handoff exists only within a task the person approved (see `autonomy.md`).
- §H35 Measure handoff bytes immediately before delegating, also after any edit.
- §H36 If measurement fails or size is at least 3,000 decimal bytes, do not delegate.
- §H37 Count bytes, not characters.
- §H38 Reduce without losing requirements, approval or scope, or propose a split; never truncate automatically.
- §H39 This is guidance, not an automatic barrier.

## Report (builder → planner)

§H16 Fields and order: `templates/report.md`.
- §H40 Under 2,500 decimal bytes.
- §H41 State **Status:** completed, blocked or interrupted; never call pending validation passed.
- §H42 The builder measures its report with `wc -c` before finishing and keeps it under 2,500 bytes.
- §H43 The planner measures the report with `wc -c` before validating it; at 2,500 bytes or more, it records the excess as a deviation without truncating, rewriting or validating silently, and goes on.

- §H17 Fill every field.
  - §H44 **Existing** (what was read, reused and preserved, or why nothing applied) is required: the planner does not validate a report without it.
- §H18 **Attempts:** blocked step, count, exact commands/observations and results; rerun only after a fix for a named cause.
  - §H45 Never reword failures.
  - §H52 A scenario with a difference pending the person's approval, or only partly checked, is never `pass`: write `fail`, or `not run` if it was not checked.

§H19 Security, scope or authorization doubt: stop immediately; do not guess or widen permissions.
- §H46 If interrupted and able, distinguish completed/pending work and why.
- §H47 No report required if unable to write one.

## Rules

- §H20 Do only what the handoff asks, nothing more.
  - §H48 If unclear or wrong, stop and report; do not guess.
- §H21 Scope: only the planner runs the kit's `bin/flucastr-handoff` (`delegating.md`), which wraps `flucastr-scope`.
  - §H49 Any result but 0 blocks validation; `flucastr-scope clear <ID>` retakes it.
  - §H50 Never accept a failing fix.
- §H22 Quality: after a 0 scope result, run `bin/flucastr-quality mutate <ID>`; cover each survivor or record why.
  - §H51 Run it in background.
- §H23 The planner validates one task at a time: it checks the report's evidence against the scenarios, then moves the task to `Done`.
