---
status: done
format: 2
branch: feature/R07-reglas-a-hooks
base: main
repos: [.]
executor: builder
segment: 1
type: code
---
# R07 — Reglas a hooks

## Goal
After each builder return the harness, not the prompt, rejects with a clear reason: a diff outside the ticket's "Files you may edit", an unparseable return, and a ticket marked done with a red check. Decisions: D-01 to D-04.

## Exploration
Hoy `ejecutarPuerta` (`tools/run/puerta.mjs`) corre kit-check, kit-scope y kit-close tras DONE, pero ambos leen solo el plan: con `tickets/` (R05) el Scope y los A# del ticket no se contrastan. Un retorno sin línea válida termina `INVALIDO` sin relanzar (`runtime/kit-run.mjs` ~l.455, `docs/kit-run.md:89`).
Superficie:
- Cambia: `runtime/kit-scope.mjs`, `tools/check/parse.mjs`, `runtime/kit-run.mjs`.
- Puede cambiar: `tools/run/puerta.mjs` (solo si la puerta debe pasar el ticket), `tests/kit-scope/`, `tests/kit-run/`, `docs/kit-run.md`, `docs/como-funciona.md`.
- No tocar: `guardrails/`, `tools/run/clasificar.mjs` (la clase `tarea` ya existe), `old/`, `changes/done/`.

## Scope
Product: `runtime/kit-scope.mjs`, `tools/check/parse.mjs`, `runtime/kit-run.mjs`.
Scope ampliable para pruebas: `tests/kit-scope/**`, `tests/kit-run/**`.
Scope ampliable para documentación: `docs/kit-run.md`, `docs/como-funciona.md`.
Scope ampliable para registros del cambio: `changes/R07-reglas-a-hooks/**`.
Fuera: `guardrails/**`, `tools/run/clasificar.mjs`.

## Verification
`./verify` — exit 0 (A3).

## Steps
### Segment 1 — Story: the harness enforces ticket scope, checks and a valid return
Dependencies: Not applicable.
Contracts to keep: sin `tickets/` el comportamiento de kit-scope, kit-check y kit-run no cambia; las líneas `DONE`/`PAUSED` y el JSON siguen válidos.
Concrete example of the expected result: ticket con `` `a.txt` ``; el builder toca `b.txt`; la puerta devuelve `fuera de alcance: b.txt` y se relanza al builder.
Files: `runtime/kit-scope.mjs`, `tools/check/parse.mjs`, `runtime/kit-run.mjs`
WHEN the builder edits a file outside the ticket THEN it is returned naming that file (A1); WHEN the return is neither JSON nor a classic line THEN it is returned as `retorno_invalido`, not infra (A2).
Acceptance:
- A1: out-of-ticket file is rejected by kit-scope and sent back; a ticket `done` with a red Acceptance check is sent back with command and tail; check `node --test tests/kit-scope/ tests/kit-run/`; expect exit 0 with the new cases.
- A2: invalid return relaunches the builder with signal `retorno_invalido` (clase `tarea`), and after the quota ends `INVALIDO`; check `node --test tests/kit-run/retorno-invalido.test.mjs`; expect exit 0.
- A3: `./verify` passes; check `./verify`; expect exit 0, 3-line summary.
TODO:
- [ ] In `runtime/kit-scope.mjs`, when `tickets/ticket-<segment|1>.md` exists beside the plan, build the Scope from its `## Files you may edit` (D-01). Check: `node --test tests/kit-scope/`; expect exit 0.
- [ ] In `tools/check/parse.mjs`, with that ticket read its `## Acceptance` commands as rows A# (D-02). Check: `node --test tests/kit-run/`; expect exit 0.
- [ ] In `runtime/kit-run.mjs` treat the no-valid-return case as `fallaTarea` with the reason text and signal `retorno_invalido` (D-03). Check: `node --test tests/kit-run/retorno-invalido.test.mjs`; expect exit 0.
- [ ] Add `tests/kit-scope/ticket.test.mjs` and `tests/kit-run/retorno-invalido.test.mjs`: out-of-ticket file (A1), red ticket check (A1), invalid return relaunch and quota end (A2), no `tickets/` unchanged (A1). Check: `node --test tests/kit-scope/ tests/kit-run/`; expect exit 0.
- [ ] Update `docs/kit-run.md` (l.89) and `docs/como-funciona.md` for D-03 (A2). Check: `grep -c retorno_invalido docs/kit-run.md`; expect 1 or more.
- [ ] Run `./verify` once at the end (A3). Check: `./verify`; expect exit 0.
Segment verification: `node --test tests/kit-scope/ tests/kit-run/` — level 1; exit 0; covers A1, A2; A3 is the final `./verify` step.
Handoff: ticket mode is detected as `kit-run.mjs` does (l.236-238): `tickets/` beside the plan, file `ticket-<segment|1>.md`. Registry files (`changes/<name>/**`) stay allowed (D-01). Keep `spawnSync` out of new code (AGENTS.md invariant).

## Evidence
A3: `./verify` exit 0, `VERIFY OK`, `Fingerprint: 96bab20e6e49` (registrado; `node scripts/kit-verificado.mjs estado --nivel aceptacion` → `ya verificado`).
A1 (kit-scope con ticket, D-01; kit-check con ticket, D-02): `node --test tests/kit-scope/ticket.test.mjs tests/kit-run/retorno-invalido.test.mjs` → 7/7 pasan.
`node tests/kit-scope/run.mjs` → exit 0.
`node --test tests/kit-scope/alcance.test.mjs tests/kit-scope/ticket.test.mjs tests/kit-run/ticket.test.mjs tests/kit-run/retorno-json.test.mjs tests/kit-run/retorno-invalido.test.mjs tests/kit-run/estado.test.mjs tests/kit-run/evidencia.test.mjs tests/kit-run/fuera-sandbox.test.mjs tests/kit-run/pegado.test.mjs` → 99 pass, 0 fail.
A2 (retorno_invalido, D-03): `node tests/kit-run/run.mjs` → exit 0, «kit-run: 63 casos pasaron»; `node --test tests/kit-run/lanzador.test.mjs` → exit 0; `node --test tests/kit-run/retorno-invalido.test.mjs` → 2/2 pasan.

## Notes
- Discrepancia con el plan: `node --test tests/kit-scope/ tests/kit-run/` no corre en Node v24.22.1 («Cannot find module» al pasar directorios). Es previo al cambio. Se corrieron las mismas suites por archivo, como hace `./verify`; el comando del plan no se modificó.
- `./verify` se lanzó varias veces; un intento con límite de 590 s no devolvió resultado. El registrado es la corrida que terminó con `VERIFY OK`.
- Riesgo residual fuera de Scope, sin cambiar: `tools/check/cierre.mjs` (kit-close) lee Evidence, casillas y A# del plan, no `tickets/evidencia-<n>.md`; en modo ticket puede bloquear cuando el cierre se haga con el plan.
- Decisiones: D-01, D-02 y D-03 aplicadas; no hubo decisiones nuevas. No se hizo commit, push ni PR.
