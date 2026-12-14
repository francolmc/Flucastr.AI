---
name: plan-change
description: "Plan `changes/<name>/plan.md`; linked active segments; tickets via `kit run` only."
---

# Plan a Change

Normal handoff: plan. Include linked active `tramo-N.md` (`references/segments.md`; builder `execute-plan` rules). Tickets replace plans only via `kit run`; the harness, not tickets, guarantees approval, Verification, and status (`references/ticket.md`, `docs/kit-run.md`). Explore with evidence; never cite unseen files. Ask behavior questions; evaluate and validate before stories. One plan per cross-layer flow.

## Template

`changes/<name>/plan.md`. Start from `templates/plan.md`; `references/template.md` is an identical copy and the field guide.

```markdown
---
status: draft
format: 2   # default; tickets/ticket-<n>.md run only with kit run, see references/ticket.md
branch: feature/<name>
base: <branch>   # optional
repos: [<folder>, ...]
executor: builder   # planner for user request or atascos rule 1
segment: 1   # segmented plans
continuity: continuous   # optional
type: code   # docs: only documents
---
# <Change>
## Goal
## Exploration (optional)
## Evaluation (optional)
## Assumptions (optional)
## Decisions already taken (optional)
## Decisions (optional)
## Validation (optional)
## Scope
## Verification
## Stop conditions (optional)
## Steps
```

`format: 2` uses `references/template.md`: Goal, Scope, Verification, Steps; each segment needs Files, A# check, TODO, Segment verification. Else all fields required. Refer precisely to applicable plan information; keep detail; reject vague, missing, inaccessible references. Human-review sufficiency.
For code plans, `## Exploration` inventories `Superficie:` as `Cambia`, `Puede cambiar`, and `No tocar`. Trace product paths to importers, tests, wrappers, docs, verification scripts, and byte caps. Classify evidenced paths; state exclusions, not time limits. In `## Scope`, optional `Scope ampliable para <clase>:` lines list user-approved backticked paths or globs; classes: `pruebas`, `inventarios`, `envoltorios`, `documentación`, `registros del cambio`.

Each `## Steps` story is a `### Segment N — Story: <outcome>`, dependencies first; see `references/story-example.md`.

```markdown
Dependencies: External — <system, tool, requirement, or external contract needed and reason>; identify the real dependencies. (optional)
Contracts to keep: <interfaces and behavior; or "Not applicable">. (optional)
Paths likely to change: <if a test uses one, say whether it can move or be archived and which test must be updated; or "Not applicable">. (optional)
Concrete example of the expected result: <action and result; or "Not applicable">. (optional)
```

Builder writes:

```markdown
## Evidence
## Notes
```

Without IDs, record decisions under `Resuelto:` with rationale and traceability; do not create `decisions.md` solely for those decisions. Keep `notes.md` for continuity and memory. IDs require a matching `decisions.md` record; cite, never restate.

## Segment rules

- **Verifiable segments:** each covers declared A#, has one level 1 `Segment verification:` (exact command, expected exit) and a `Handoff:` with an example (optional with `format: 2`). One functional unit, at most three product files; split only for another checkable A#. Level 2 only ends a story; Level 3 only ends the plan.
- **Atomic steps:** one line, one action, one explicit check, and its expected result, about 20 words. `Segment verification:` is additional and never replaces an individual check.
- `executor:` is `builder` unless the user explicitly asks for planner execution or the narrow exception in rule 1 of `atascos.md` applies; apply the executability test.
- `repos:` is required (`[.]` for one repository). Statuses: `draft`, `approved`, `in progress`, `done`, `partial`.

## Short Plans by Default

- Max 8 KB and 3 segments; `review-plan` enforces both. Excess stays `pending` in the same plan (`core/skills/plan-change/references/cobertura.md`). `Excepción de tamaño: <reason>` with a reason raises the cap to 12 KB.
- Two changes in one request: ask the user their order before writing.
- Verify only what you touch and its direct dependents: for each A#, the happy path and that criterion's edges.
- Explore until scope, each tramo, and each task are clear: fill each tramo's `Context`, `Edge cases`, `Contracts to keep`, `Concrete example of the expected result`, and `Do not touch`, and leave `Open questions:` empty. With `tramo-listo: 1`, `review-plan` checks this. Ask behavior questions before approval, never inside the plan; deliver complete tramos only.

## References

Read what applies:

- `references/template.md`: short template (`format: 2`, the default).
- `references/ticket.md`: tickets (`tickets/ticket-<n>.md`), run only with `kit run` under `format: 2`.
- `core/skills/plan-change/references/cobertura.md`: Request and Coverage.
- `references/rules.md`: before writing a plan: scope, `base:`, executor test, assumptions, durations, states.
- `references/segments.md`: two or more segments, `tramo-N.md`, `/compact`, `Resuelto:`, continuity and sensitivity tests.
- `references/verification.md`: choosing Verification levels (`Comprobación rápida`, Level 2), `type: docs`, risk.
- `references/records.md`: before writing `decisions.md` or `notes.md`.
- Screens or UI flow: load `design-experience`; approve `pantallas.md` first.

## Before Requesting Approval

Run executability test; record executor; reread as builder. Verify each A# has a step and check; dependencies ordered; no orphans/contradictions; ≤3 product files/story. For each story verify real dependencies (including external dependencies beyond the segments and their reasons), contracts to preserve, paths likely to change, a concrete example of the expected result, and whether the path may move or be archived and which test must be updated. Any may be “Not applicable”. Without `format: 2`, identify these. Run `review-plan`; report path; after “yes”, set `status: approved`.

If the builder returns `partial`, fix the plan and set `approved` before relaunching; add no stop-condition text, only the next step.
