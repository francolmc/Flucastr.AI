# State contract

## Canonical literal rules and correspondence

- `core/agents/builder.md`, “Rules”: “Work only when `status: approved`; otherwise change nothing and return `blocked`, `ENV`.”
- `core/skills/plan-change/references/rules.md`, “States”: “`draft`: the planner writes it.”
- `core/skills/plan-change/references/rules.md`, “States”: “`approved`: the planner sets it after the user says “yes”.”
- `core/skills/execute-plan/SKILL.md`, “Before starting”: “Set `status: in progress`. Set `done` only when `verify` (or the segment check) passed; `partial` only with a `blocked` return. Closing belongs to the planner.”
- `core/skills/plan-change/references/rules.md`, “States”: “`done`: the builder sets it when `verify` passes. In a plan with segments, `done` means “segment completed and its verification passed”; the planner sets it back to `approved` with `segment: N+1` and, after the final segment, completes the full `verify`.”
- `core/skills/execute-plan/references/detalle.md`, “Segment”: “By default an execution ends when the active segment is complete.”
- `core/skills/execute-plan/references/detalle.md`, “Segment”: “Only with `continuity: continuous` may you continue through approved segments of the same story in one run; never move to another story.”
- `core/skills/execute-plan/references/detalle.md`, “Segment”: “Advance only if verification passes, the work stays in Scope, and no user decision is needed. While advancing keep `status: in progress`; when pausing set `status: partial` with a resumable note (progress, remaining work, cause).”
- `core/skills/execute-plan/SKILL.md`, “Pausing”: “If the harness warns that execution may be cut off, persist progress and the next action in *Notes*; do not return `done`. The state stays `in progress`.”
