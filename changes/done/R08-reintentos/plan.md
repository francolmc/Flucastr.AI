---
status: done
format: 2
branch: feature/R08-reintentos
base: main
repos: [.]
executor: builder
segment: 3
continuity: continuous
type: code
---
# R08 — Reintentos por ticket

## Goal
Per ticket: 2 builder runs (the 2nd with the last error and the 1st diff), then the planner decides (fix, rewrite or split, higher model once), then `partial`. Decisions D-01 to D-06.

## Exploration
Hoy la escalera (`tools/run/escalera.mjs`) permite 2 relanzamientos (3 corridas), pide `Consejo`, un diagnóstico de 5 preguntas, y un relevo `--paso 4 --tokens`. El handoff lleva 10 líneas de error y sin diff (`tools/run/handoff.mjs`). El tope del builder es fijo, 25 min por corrida (`tools/run/process.mjs`).
Superficie:
- Cambia: `tools/run/escalera.mjs`, `tools/run/handoff.mjs`, `tools/run/plan.mjs`, `runtime/kit-run.mjs`, `runtime/kit-escalera.mjs`, `core/references/planner/paused-and-interrupted.md`, `core/agents/planner.md`.
- Puede cambiar: `tools/run/process.mjs`, `tests/escalera/**`, `tests/kit-run/**`, `docs/kit-run.md`, `docs/como-funciona.md`.
- No tocar: `tools/run/clasificar.mjs`, `tools/run/nivel.mjs`, `models.json`, `old/`, `changes/done/`.

## Scope
Product: `tools/run/escalera.mjs`, `tools/run/handoff.mjs`, `tools/run/plan.mjs`, `runtime/kit-run.mjs`, `runtime/kit-escalera.mjs`, `core/references/planner/paused-and-interrupted.md`, `core/agents/planner.md`.
Scope ampliable para pruebas: `tests/escalera/**`, `tests/kit-run/**`, `tests/escalera/reintentos.test.mjs`, `tests/kit-run/run.mjs`.
Scope ampliable para documentación: `docs/kit-run.md`, `docs/como-funciona.md`.
Scope ampliable para registros del cambio: `changes/R08-reintentos/**`.
Fuera: `old/**`, `models.json`.
Excepción de tamaño: el brief pide 1 tramo, pero toca 7 archivos de producto; se parte en 3 tramos (límite de 3 archivos por tramo).

## Verification
`./verify` — exit 0 (A5).

## Steps
### Segment 1 — Story: the pure ladder has 2 attempts and a 40-line handoff with diff
Contracts to keep: classes, `runs.jsonl` fields and `paso` values 0–4 stay valid.
Concrete example: two `tarea` failures → `decidir` returns `devolver`, never `relanzar`.
Files: `tools/run/escalera.mjs`, `tools/run/handoff.mjs`, `tools/run/plan.mjs`
WHEN two attempts fail THEN `decidir` never asks for a third builder run (A1); WHEN the tool is Pi THEN step 3 offers no higher model (A2).
Acceptance:
- A1: `MAX_RELANZAMIENTOS` is 1, no `consejo` action; check `node --test tests/escalera/reintentos.test.mjs`; expect exit 0.
- A2: `opcionesPasoTres({herramienta:"pi"})` has no `modelo_superior`; same check; expect exit 0.
- A6: `handoff` keeps 40 error lines and the diff cut at 300; `tools/run/plan.mjs` reads `escalada` (default `pedir`) and `tope_min` (default 25); same check; expect exit 0.
TODO:
- [ ] Set 1 relaunch, drop consejo and diagnóstico in `tools/run/escalera.mjs`; add `opcionesPasoTres` (A1, A2). Check: `node --test tests/escalera/reintentos.test.mjs`; expect exit 0.
- [ ] Extend `tools/run/handoff.mjs` to 40 lines plus diff; read the two fields in `tools/run/plan.mjs` (A6). Same check; expect exit 0.
Segment verification: `node --test tests/escalera/reintentos.test.mjs` — level 1; exit 0; covers A1, A2, A6.

### Segment 2 — Story: kit run and kit-escalera apply the new ladder
Contracts to keep: `INVALIDO`, `fuera_sandbox` and exit codes 0/1/2.
Concrete example: attempt 2 fails → `PAUSED`, exit 1, output lists the step 3 options; no run 3.
Files: `runtime/kit-run.mjs`, `runtime/kit-escalera.mjs`
WHEN attempt 2 fails, or `tope_min` is spent, or `blocked` is `AMBIGUOUS`/`DESIGN` THEN there is no 3rd builder run and the plan is `partial` (A8); WHEN the tool is Pi THEN the output offers no higher model (A9).
Acceptance:
- A8: `runtime/kit-run.mjs` runs at most 2 builders per ticket, sums time against `tope_min`, never retries `ambiguous`/`design`; check `node tests/kit-run/run.mjs`; expect exit 0.
- A9: `runtime/kit-escalera.mjs` has no `--tokens`/`--paso 4`/consejo and prints step 3 by `escalada`; check `node --test tests/escalera/*.test.mjs`; expect exit 0.
TODO:
- [ ] Wire 2 attempts, diff handoff and `tope_min` in `runtime/kit-run.mjs` (A8). Check: `node tests/kit-run/run.mjs`; expect exit 0.
- [ ] Remove `--tokens`, `--paso 4` and consejo from `runtime/kit-escalera.mjs` (A9). Check: `node --test tests/escalera/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/escalera/*.test.mjs && node tests/kit-run/run.mjs` — level 1; exit 0; covers A8, A9.

### Segment 3 — Story: the planner reads a shorter ladder
Contracts to keep: `planner.md` ≤ 8192 bytes; literal phrases checked by `tests/escalera/reglas.test.mjs` move with their check.
Files: `core/references/planner/paused-and-interrupted.md`, `core/agents/planner.md`, `docs/kit-run.md`
WHEN the planner opens the reference THEN it holds the 4 steps, `escalada`, the Pi limit and the ≤ 8-line `partial` message, in fewer bytes than 8191 (A3).
Acceptance:
- A3: reference shorter than today; check `test $(wc -c < core/references/planner/paused-and-interrupted.md) -lt 8191`; expect exit 0.
- A5: `core/agents/planner.md` ≤ 8192 and no longer forbids the ≤ 20-line / ≤ 2-file fix after 2 failures; check `node --test tests/context-size/*.test.mjs`; expect exit 0.
TODO:
- [ ] Rewrite `core/references/planner/paused-and-interrupted.md` for the new ladder (A3). Check: `test $(wc -c < core/references/planner/paused-and-interrupted.md) -lt 8191`; expect exit 0.
- [ ] Adjust the Defect and step-3 lines of `core/agents/planner.md`; update `docs/kit-run.md` and `docs/como-funciona.md` (A5). Check: `node --test tests/context-size/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/escalera/*.test.mjs tests/context-size/*.test.mjs` — level 1; exit 0; covers A3, A5.

## Evidence
- Segment 1 (A1, A2, A6): `node --test tests/escalera/reintentos.test.mjs` exit 0, 13 tests pass.
- Segment 2 (A8): `node tests/kit-run/run.mjs` exit 0, `kit-run: 64 casos pasaron`.
- Segment 2 (A9): `node --test tests/escalera/*.test.mjs` exit 0, 109 tests pass, 0 fail (Node v24.22.1).
- Segment 3 (A3): `test $(wc -c < core/references/planner/paused-and-interrupted.md) -lt 8191` exit 0; the reference is 5920 bytes (was 8191).
- Segment 3 (A5): `node --test tests/context-size/*.test.mjs` exit 0; `core/agents/planner.md` is 8139 bytes (limit 8192).
- Segment 3 verification: `node --test tests/escalera/*.test.mjs tests/context-size/*.test.mjs` exit 0, 120 tests pass, 0 fail (covers A3, A5).
- Final verification (A5): `./verify` exit 0, `verify: 38 pasos`, `Fingerprint: 2ab7448bc7e3`, `VERIFY OK` (background run, exit code 0 reported by the harness).
- Segment 2 verification: `node --test tests/escalera/*.test.mjs && node tests/kit-run/run.mjs` exit 0 (covers A8, A9).

## Notes
- Segment 1 checkpoint: changed `tools/run/escalera.mjs` (MAX_RELANZAMIENTOS 1, decidir without consejo, `opcionesPasoTres`), `tools/run/handoff.mjs` (40 error lines, diff cut at 300), `tools/run/plan.mjs` (`politicaDelPlan`), new `tests/escalera/reintentos.test.mjs` (in ampliable scope). Exports consumed by runtime kept until segment 2 (D-07).
- Segment 1 story complete; segment 2 is another story (not run here). Planner: review, then set `segment: 2` before the next launch. Segments 2 and 3 pending; `./verify` not run yet (final segment only). `tests/escalera/` and `tests/kit-run/` still expect the old ladder until segment 2.
- Segment 2 checkpoint: changed `runtime/kit-run.mjs` (2 runs per ticket, refusal at launch when the ladder is exhausted, `--paso 3` only after a tarea failure and not with Pi, `tope_min` budget, diff in handoff), `runtime/kit-escalera.mjs` (rewritten: `--paso 3` only, no `--tokens`, `--paso 4` or consejo, step 3 text by `escalada`, Pi refused, diff in handoff), `tools/run/escalera.mjs` (removed `consejoDelPlan`, `diagnosticoDelPlan`, `ofertaPasoTres`, `PREGUNTAS_CAPACIDAD` and related constants; `PASO_CUATRO` and `pasoTresTexto` now live here). Test updates in ampliable scope: `tests/kit-run/run.mjs` (A8 cases for `tope_min` and reviewer PAUSED design), `tests/escalera/pasos12.test.mjs`, `pasos34.test.mjs`, `cli.test.mjs`, `paso0.test.mjs` (two-run counts). `tools/run/estimar.mjs` is no longer used by the runtime (out of product scope, flagged for the planner).
- Segment 2 check result: A8 passes as written. A9 declared check `node --test tests/escalera/*.test.mjs` exits 1 on Node v24.22.1 with `Cannot find module '.../tests/escalera'` (ENV: Node cannot run the directory form). The glob `node --test tests/escalera/*.test.mjs` runs the same files and passes 109 of 109, but it is not the declared command, so it is not recorded as A9 evidence. Blocked ENV: the planner decides whether the glob form is accepted (candidate D-08) or the check is rewritten.
- `tests/escalera/cli.test.mjs` changed on disk during this run (not by this builder); the content in the file was used as the current state.
- `./verify` not run (final segment only). Segment 3 not run.
- Planner: A9 check corregido a glob (Node 24); relanzado con el sí de la persona. Cierra el tramo 2 con ese check y continúa.
- Segment 2 verified in this run (builder): A8 `node tests/kit-run/run.mjs` exit 0 (64 casos); A9 `node --test tests/escalera/*.test.mjs` exit 0 (109 pass, 0 fail). Segment verification exit 0. Evidence recorded above. Work stays in segment 2 scope; no files changed in this run.
- Segment 3 is a different story (`### Segment 3 — Story: the planner reads a shorter ladder`), so this run stops at the story boundary (continuity continuous only advances within the same story). `segment:` stays 2 for the planner to advance to 3. `./verify` not run (final segment only).
- Segment 3 checkpoint (builder): changed `core/references/planner/paused-and-interrupted.md` (rewritten: 4 steps, 1 automatic relaunch, `escalada`, Pi without 3c, step 4 partial with a message of at most 8 lines; 5920 bytes), `core/agents/planner.md` (Defect and step-3 lines; 8139 bytes), `docs/kit-run.md` and `docs/como-funciona.md` (ladder sections), `tests/escalera/reglas.test.mjs` (literal checks moved to the new phrases, same strictness). Decisions applied: D-01, D-02, D-03, D-04, D-06 (no new decision rows).
- Segment 3 note for the planner: the code's `PASO_CUATRO` (tools/run/escalera.mjs) is one line; the reference states the D-03 contract (at most 8 lines), which the one-line text satisfies. Not changed in this segment (out of scope).
- Segment 3 note for the planner: `AGENTS.md` line 16 still says «el relevo exige el sí de la persona», which the new ladder no longer has. Outside this plan's scope; not edited.
- Segment 3 note: a first background `./verify` run had a false «VERIFY OK» match (a test description line) in my own wait; the real verdict is the background run's exit 0 recorded above. A protected-action hook refused my attempt to start a second run from Bash, so no second run was made.
- Incident (builder, this run): a probe `kit-nota` call with cause `x` appended one `bloqueo` line (`seg: 2`, texto `x`) to `progress.jsonl`. It was not a real blocker and it was not removed (no edits to `progress.jsonl`). The planner should discount that line when reviewing progress.
- Planner: APPROVED. Fingerprint 2ab7448bc7e3 (estado --nivel aceptacion, exit 0). Diff dentro de Scope; changes/kit-run/progress.jsonl lo anotó un hook, no es del cambio. Pendiente en el cierre: AGENTS.md l.16 ("el relevo") y mover a changes/done/.
