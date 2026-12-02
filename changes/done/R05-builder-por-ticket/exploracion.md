# Exploration — R05-builder-por-ticket

## Findings (checked in the repo)
- `tools/run/prompts.mjs:17` `promptBuilder(planRel, tramo, ajuste)` is called at `runtime/kit-run.mjs:266,270,276,296`; the prompt is the contract plus `Execute plan <planRel> (segment: n)`.
- `runtime/kit-run.mjs:197` reads `fm.segment`; the A# gate (`ejecutarPuerta`) and `escribirEstado` read `plan.md` from the harness, not the builder.
- `adapters/pi/termination.mjs:7` `MARCADOR` is anchored with `desde=(\d+)$`; an extra `ticket=` field would stop it matching.
- `tools/run/termination.mjs:8,10` validates `DONE: plan=…; segment=…`.
- `core/skills/execute-plan/SKILL.md` step 1 "Read the complete plan" and the branch steps (2) assume `plan.md`.
- Sizes: `builder.md` 2901 + `execute-plan/SKILL.md` 9174 = 12075 of 13500.
- `kit-await` and `state.json` work by plan and segment number; they do not change (D-01).

## Evaluation
- Ticket = segment number (chosen) vs named tickets: named tickets change `runs.jsonl`, `state.json`, `kit-await`, Pi and hooks; too large for one segment.

## Assumptions
- The tickets of a plan are written by the planner before approval (R04).
- R05 itself uses `format: 2`: its builder still reads plan steps.

Superficie:
- Cambia: `tools/run/prompts.mjs`, `runtime/kit-run.mjs`, `adapters/pi/termination.mjs`, `core/skills/execute-plan/SKILL.md`.
- Puede cambiar: `core/agents/builder.md`, `core/skills/plan-change/references/ticket.md`, `core/references/planner/planning.md`, `docs/kit-run.md`, `docs/como-funciona.md`, `tests/kit-run/`, `tests/pi-termination/`, `tests/contracts/`.
- No tocar: `tools/run/termination.mjs`, `runtime/kit-await.mjs`, `scripts/review-plan.mjs`, `AGENTS.md`.
