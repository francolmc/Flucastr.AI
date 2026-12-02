# Ticket (`tickets/ticket-<n>.md`, `format: 3`)

A ticket is one small unit of work in `tickets/` beside `plan.md`, named `ticket-<n>.md`: `<n>` is the plan's `segment:` (1 without it). The builder runs it with `Execute ticket <path>` (R05). `review-plan` reads a file named `ticket-*.md` as a ticket. Limits: 2048 bytes, the headings below, at most three files, and at most three checks.

```markdown
# Ticket <id>: <short title>

## Goal
One sentence: what will work when this ticket is done.

## Files you may edit
- `path/to/file.ext`
- `path/to/other.ext`

## Context
Signatures or `file:line` references the builder needs, and decisions quoted verbatim:
- `path/to/file.ext:12` exports `name(arg)`.
- D-NN, quoted verbatim: «<exact row text from decisions.md>».

## Acceptance
- `<command>`; expect <result>.

## Return
The first line is the literal return line, with the plan path and segment, so the builder does not open `plan.md`: `DONE: plan=<path>; segment=<n>; verify=pasa`, or `PAUSED: plan=<path>; segment=<n>; motivo=<motive>; hecho=<n>/<total>; siguiente=<step>; no_intentado=<reason>`. Then the changed paths and the tail of the check output.
```

Rules:

- Goal is one sentence; it names the observable result, not the steps.
- Files you may edit lists at most three paths, each in backticks.
- Context gives signatures or `file:line`, never whole files; quote each cited decision row verbatim.
- Acceptance lists at most three checks, each a backticked command with its expected result.
- Return always starts with the literal line (DONE or PAUSED, with `plan=<path>` and `segment=<n>`), then the changed paths and the check output tail.
