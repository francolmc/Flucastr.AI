---
status: done
format: 2
branch: feature/R05-builder-por-ticket
base: main
repos: [.]
executor: builder
type: code
---
# R05 — builder per ticket

## Goal
When `tickets/` exists beside `plan.md`, the builder receives only the contract and `tickets/ticket-<n>.md` (plus `AGENTS.md`), with a clean context per attempt. Plans without `tickets/` behave as today.

## Exploration
Findings: `exploracion.md`. Decisions: D-01 to D-08 (`decisions.md`).
Superficie:
- Cambia: `tools/run/prompts.mjs`, `runtime/kit-run.mjs`, `adapters/pi/termination.mjs`, `core/skills/execute-plan/SKILL.md`.
- Puede cambiar: `core/agents/builder.md`, `core/skills/plan-change/references/ticket.md`, `core/references/planner/planning.md`, `docs/kit-run.md`, `docs/como-funciona.md`, `tests/kit-run/`, `tests/pi-termination/`, `tests/contracts/`.
- No tocar: `tools/run/termination.mjs`, `runtime/kit-await.mjs`, `scripts/review-plan.mjs`, `AGENTS.md`.

## Scope
Product: `tools/run/prompts.mjs`, `runtime/kit-run.mjs`, `adapters/pi/termination.mjs`. Instructions: `core/skills/execute-plan/SKILL.md`, `core/agents/builder.md`. Documents: `core/skills/plan-change/references/ticket.md`, `core/references/planner/planning.md`, `docs/kit-run.md`, `docs/como-funciona.md`. Tests: `tests/kit-run/ticket.test.mjs` (new), `tests/pi-termination/`, `tests/contracts/`.
Scope ampliable para registros del cambio: `changes/R05-builder-por-ticket/**`
Scope ampliable para pruebas: `tests/kit-run/**`, `tests/pi-termination/**`

## Verification
`./verify` — once; a second failure pauses. In the Claude sandbox it may fail at step 5 (`EACCES`): then PAUSED `verify` and the user runs it outside.

## Steps
### Segment 1 — Story: the builder runs from a ticket
Files: `tools/run/prompts.mjs`, `runtime/kit-run.mjs`, `adapters/pi/termination.mjs`
Acceptance:
- A1: WHEN the plan has `tickets/` THEN the builder prompt (first launch and relaunch) names `tickets/ticket-<n>.md` and does not contain the `plan.md` path; a missing ticket exits 2; check `node --test tests/kit-run/`; expect exit 0 with the ticket case passing.
- A2: WHEN the plan has no `tickets/` THEN the prompt is identical to today's; a Pi marker without `ticket=` still parses and one with `ticket=` parses too; check `node --test tests/kit-run/ tests/pi-termination/`; expect exit 0.
- A3: check `./verify`; expect exit 0.
TODO:
- [ ] Measure before: `wc -c core/agents/builder.md core/skills/execute-plan/SKILL.md`; write both in *Notes*. Check: same command; expect total ≤ 12075 (A3).
- [ ] In `tools/run/prompts.mjs` give `promptBuilder` an optional fourth parameter `ticketRel`; with it the line is `Execute ticket <ticketRel> using the execute-plan skill. Respond with the return line.` and never mentions the plan path; without it, the text is unchanged (D-01, D-03). Check: `node --test tests/kit-run/`; expect exit 0 (A1, A2).
- [ ] In `runtime/kit-run.mjs` resolve `tickets/ticket-<tramo ?? 1>.md` beside the plan once, after the status check: `tickets/` absent → `undefined`; `tickets/` present but file missing → error and exit 2 (D-01); pass it to the four `promptBuilder` calls. Check: `node --test tests/kit-run/`; expect exit 0 (A1, A2).
- [ ] In `adapters/pi/termination.mjs` make `MARCADOR` accept an optional `; ticket=<path>` before `desde=` and keep the returned shape (D-06). Check: `node --test tests/pi-termination/`; expect exit 0 (A2).
- [ ] Create `tests/kit-run/ticket.test.mjs`: first prompt and relaunch with tickets contain the ticket path and not `changes/prueba/plan.md`; no `tickets/` equals the old prompt; missing ticket exits 2; extend a Pi marker case with `ticket=` (A1, A2). Check: `node --test tests/kit-run/ tests/pi-termination/`; expect exit 0.
- [ ] In `core/skills/execute-plan/SKILL.md` add a short "Ticket mode" section (≤ 900 bytes): read the ticket and `AGENTS.md` only; never read `plan.md`, `tramo-N.md` or `exploracion.md`; no branch steps (D-07); edit only the ticket's *Files you may edit*; write evidence and notes to `tickets/evidencia-<n>.md` and `tickets/notes.md`, never to `plan.md`; end with the ticket's *Return* line (D-03, D-05). One line in `core/agents/builder.md` that the ticket replaces plan and *Scope* in that mode. Check: `node --test tests/contracts/ tests/context-size/`; expect exit 0 (A3).
- [ ] Update `core/skills/plan-change/references/ticket.md` (folder `tickets/`, `ticket-<n>.md`, *Return* with the literal line and `plan=<path>`; D-02, D-05), the launch line with `ticket=` in `core/references/planner/planning.md` and `docs/kit-run.md`, and one line in `docs/como-funciona.md` replacing «El builder aún no los ejecuta». Check: `node scripts/review-plan.mjs core/skills/plan-change/references/ticket.md`; expect exit 0 (A3).
- [ ] Measure after with the same `wc -c`; builder.md + execute-plan ≤ 13500; write both in *Notes*. Check: `./verify`; expect exit 0 (A3).
Segment verification: `./verify` — level 3; exit 0; covers A1, A2, A3.
Handoff: a plan with `tickets/ticket-1.md` and `segment: 1` gives the prompt `Execute ticket changes/x/tickets/ticket-1.md …`; without `tickets/` it gives `Execute plan changes/x/plan.md (segment: 1) …`.

## Evidence
- Paso 1 (medición antes): `wc -c core/agents/builder.md core/skills/execute-plan/SKILL.md` → total 12075 (≤ 12075).
- Paso 2 (`tools/run/prompts.mjs`): `node tests/kit-run/run.mjs` → exit 0, «61 casos pasaron» (`node --test tests/kit-run/` no admite directorios con este Node; se usa el arnés y los `*.test.mjs`).
- Paso 3 (`runtime/kit-run.mjs`): mismo comando → exit 0, «61 casos pasaron»; `node --test tests/kit-run/*.test.mjs` → exit 0.
- Paso 6 (`core/skills/execute-plan/SKILL.md`, `core/agents/builder.md`): `node --test tests/contracts/*.test.mjs tests/context-size/*.test.mjs` → exit 0, 13 pasan, 0 fallan.
- Paso 7 (documentos): `node scripts/review-plan.mjs core/skills/plan-change/references/ticket.md` → exit 0.
- Verificación final (`./verify`, nivel 3): exit 0, «VERIFY OK», «Fingerprint: 2da334c7e536» (1 corrida completa). Pasos 1, 2, 3, 6 y 7 y A3 cubiertos por ella.

## Notes
- Medición antes (`wc -c`): `core/agents/builder.md` 2901 + `core/skills/execute-plan/SKILL.md` 9174 = 12075 (A3: ≤ 12075 antes del cambio).
- Medición después (`wc -c`): `core/agents/builder.md` 3028 + `core/skills/execute-plan/SKILL.md` 9752 = 12780 (≤ 13500). La sección «Ticket mode» pesa 578 bytes (≤ 900).
- Checkpoint, archivos cambiados: `tools/run/prompts.mjs` (`promptBuilder` con `ticketRel`; con ticket, la ruta del plan sale del ajuste, D-09), `runtime/kit-run.mjs` (resuelve `tickets/ticket-<n>.md` tras el chequeo de status; falta el ticket → exit 2; cuatro llamadas a `promptBuilder`), `adapters/pi/termination.mjs` (`MARCADOR` acepta `ticket=`; misma forma devuelta), `tests/kit-run/ticket.test.mjs` (nuevo: 7 casos, pasan), `core/skills/execute-plan/SKILL.md`, `core/agents/builder.md` (una línea), `core/skills/plan-change/references/ticket.md`, `core/references/planner/planning.md`, `docs/kit-run.md`, `docs/como-funciona.md`.
- Entorno (pasos 4 y 5): `node --test tests/pi-termination/termination.test.mjs` → 5 de 6 pasan. Falla «actual Pi subagent records DONE…» con `EROFS` en `/tmp/pi-subagents-uid-1000/async-subagent-results`: el sandbox de solo lectura en `/tmp`, antes de cualquier código de este cambio. Sin evidencia para los pasos 4 y 5 hasta correrlo fuera del sandbox. `./verify` no ejecuta esa prueba.
- Decisión menor: D-09 (`decisions.md`).
- Verificación: dos intentos previos de `./verify` quedaron interrumpidos por el corte de la ejecución en segundo plano (el log se detuvo en el paso 23, sin ✖); se relanzó en primer plano y pasó. Se detuvo un duplicado iniciado por error, sin cambios en el árbol entre corridas.
- Hook de parada: `builder-return-invalid: no se pudo identificar un plan activo inequívoco`; sin resolver en este cambio, revisar la identificación del plan activo en el hook de SubagentStop.
- Residual: the subagent marker still holds `plan=` (D-06); ticket mode forbids reading it. The return line keeps `plan=` (D-05).
- Out of this plan (D-08): the real small change with tickets and the comparison with R00 (`node scripts/usage.mjs --sessions`, DONE at first attempt).
- Revisión del planner — APPROVED. A1 (D-01, D-03): `tests/kit-run/ticket.test.mjs` cubre primer lanzamiento, relanzamiento y ticket ausente (exit 2); `node --test tests/kit-run/*.test.mjs`: 28 pasan. A2: sin `tickets/` el prompt es el de siempre; `ticket=` opcional en el marcador de Pi (D-06) cubierto; la suite `tests/pi-termination/` da 5 de 6, el caso que falla es `EROFS` del sandbox y lo corre la persona fuera. A3: `kit-verificado estado --nivel aceptacion` exit 0, `Fingerprint: 2da334c7e536` igual al de *Evidence*.
- Menores: (1) `node --test tests/kit-run/` no admite directorio con este Node; la comprobación literal de A1/A2 se cumple con el glob `*.test.mjs`. (2) `changes/kit-run/progress.jsonl` (+2) y `changes/kit-run/runs.jsonl` (nuevo) los escribió el hook sobre el plan activo equivocado: fuera de Scope, revertir antes del commit. (3) El filtro de la ruta del plan en relanzamientos (D-09) solo quita la cadena exacta `planRel`; rutas absolutas en el handoff pasarían.
- Pi fuera del sandbox (corrido por la persona): `node --test tests/pi-termination/*.test.mjs` 6 de 6 pasan; el caso EROFS pasa. A2 cumplido por completo.
