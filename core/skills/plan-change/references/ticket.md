# Ticket (`tickets/ticket-<n>.md`)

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
The first line is the JSON return, with the ticket path as `ticket`, so the builder does not open `plan.md`: `{"ticket":"<ticket path>","status":"done|blocked","reason":null|"<REASON>","note":"<one line>"}`. Then the changed paths and the tail of the check output.
```

Rules:

- Goal is one sentence; it names the observable result, not the steps.
- Files you may edit lists at most three paths, each in backticks.
- Context gives signatures or `file:line`, never whole files; quote each cited decision row verbatim.
- Acceptance lists at most three checks, each a backticked command with its expected result.
- Copy each criterion's command literally from the plan into `Acceptance`; the gate matches it exactly.
- Return always starts with the JSON line (`status` `done` or `blocked`, `ticket` set to the ticket path), then the changed paths and the check output tail.

## Plan side

Tickets run only with `kit run`; the subagent path does not support them (D-01). Use `format: 2` with one `### Segment N` per ticket: `tickets/ticket-<n>.md` belongs to segment N. Scope accumulates: ticket N may edit the files of tickets 1..N, and its exclusions apply only to itself. The seal covers `tickets/ticket-*.md`, never the builder's evidence or notes.

`format: 3` does not close yet (D-03): with `tickets/` beside the plan, `review-plan` warns. Its planned layout is `## Goal`, `## Scope`, a brief `## Design` with IDs, `## Tickets` (table header `id | objetivo | depende de | A#`, one row per ticket), and `## Acceptance` (global); exploration goes to `exploracion.md`.
