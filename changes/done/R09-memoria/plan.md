---
status: done
format: 2
branch: feature/R09-memoria
base: main
repos: [.]
executor: builder
type: code
---
# R09 — Memoria que ayuda

## Goal
A short project template and a capped, run-backed `memory/lessons.md` that the planner reads when exploring and prunes on closure. Decisions D-01 to D-05.

## Exploration
`templates/AGENTS.project.md` has 25 lines but a `## Estructura` section (architecture-like). Consumers: `define-project` and `prepare-project` skills, `tools/verify/install-simulation.sh` (needs the file to exist and keep `idioma` and `repos`). `memory/` has no `lessons.md`; nothing mentions lessons. `core/agents/planner.md` is 8139 of 8192 bytes. `./verify` ends at step 28. Runs are rows of `changes/*/runs.jsonl` (`plan`, `tramo`, `fecha`).
Superficie:
- Cambia: `templates/AGENTS.project.md`, `memory/lessons.md` (new), `tools/check/lecciones.mjs` (new), `core/agents/planner.md`, `verify`.
- Puede cambiar: `tests/lessons/lecciones.test.mjs` (new), `tests/context-size/sizes.test.mjs`, `docs/como-funciona.md`, `README.md`.
- No tocar: `core/agents/builder.md`, `core/skills/execute-plan/`, `scripts/review-plan.mjs`, `old/`, `changes/done/`.
Assumption: `memory/lessons.md` is the kit's file; wiring it into installed projects is Memory-AI's later job.

## Scope
Product: `templates/AGENTS.project.md`, `memory/lessons.md`, `tools/check/lecciones.mjs`, `core/agents/planner.md`, `verify`.
Scope ampliable para pruebas: `tests/lessons/**`, `tests/context-size/**`.
Scope ampliable para documentación: `docs/como-funciona.md`, `README.md`.
Scope ampliable para registros del cambio: `changes/R09-memoria/**`.

## Verification
`./verify` — exit 0 (A3).

## Steps
### Segment 1 — Story: lean template and a checked lessons file
Contracts to keep: template keeps `idioma:` and `repos:`; `planner.md` ≤ 8192 bytes; `install-simulation.sh` passes.
Concrete example: a lesson without `corrida:` makes `node tools/check/lecciones.mjs memory/lessons.md` exit 1 naming the line.
Files: `templates/AGENTS.project.md`, `memory/lessons.md`, `tools/check/lecciones.mjs`, `core/agents/planner.md`, `verify`, `tests/lessons/lecciones.test.mjs`, `tests/context-size/sizes.test.mjs`
WHEN a lesson lacks a run id, has fewer than 2 changes, or the 31st is added THEN the checker exits 1 (A1); WHEN the template is read THEN it has ≤ 60 lines and no architecture section (A2); WHEN `./verify` runs THEN it passes (A3).
Acceptance:
- A1: checker rejects missing run id, <2 changes and >30 lessons, accepts a valid file; check `node --test tests/lessons/lecciones.test.mjs`; expect exit 0.
- A2: template ≤ 60 lines with `idioma:`, `repos:`, a quick-check line, tests-per-area line and 3 to 5 constraints; check `test $(wc -l < templates/AGENTS.project.md) -le 60`; expect exit 0.
- A3: `./verify` passes, including step 29 and `tests/context-size`; check `./verify`; expect exit 0.
TODO:
- [ ] Rewrite `templates/AGENTS.project.md` per D-01, drop `## Estructura` (A2). Check: `test $(wc -l < templates/AGENTS.project.md) -le 60`; expect exit 0.
- [ ] Create `tools/check/lecciones.mjs` and `tests/lessons/lecciones.test.mjs` (A1). Check: `node --test tests/lessons/lecciones.test.mjs`; expect exit 0.
- [ ] Create `memory/lessons.md` with the rules header, no lessons yet (A1). Check: `node tools/check/lecciones.mjs memory/lessons.md`; expect exit 0.
- [ ] Add two pointers to `core/agents/planner.md`, compacting other text if needed (D-04). Check: `node --test tests/context-size/*.test.mjs`; expect exit 0.
- [ ] Add step 29 in `verify` running `tests/lessons/lecciones.test.mjs` (A3). Check: `node --test tests/lessons/*.test.mjs`; expect exit 0.
Segment verification: `./verify` — level 3; exit 0; covers A1, A2, A3.

## Evidence
- Paso 1 (A2, plantilla): `test $(wc -l < templates/AGENTS.project.md) -le 60` salida 0; 23 líneas; `idioma:` y `repos:` presentes (2). `node --test tests/context-size/*.test.mjs` pasa (0 fallos).
- Paso 2 (A1, revisor): `node --test tests/lessons/lecciones.test.mjs` salida 0; 13 pruebas, 0 fallos.
- Paso 3 (A1, cabecera): `node tools/check/lecciones.mjs memory/lessons.md` salida 0 («lecciones: 0 de 30 ok»).
- Paso 4 (punteros D-04): `core/agents/planner.md` 8176 bytes (≤ 8192); `node --test tests/context-size/*.test.mjs` pasa; frases literales que comprueba `tools/verify` presentes.
- Verificación final (`./verify`, A1–A3): salida 0, «VERIFY OK», 39 pasos; `Fingerprint: f43ac8941fe1`.
- Paso 5 (verify, paso 29): `verify` con paso 29 `node --test tests/lessons/*.test.mjs`; `bash -n verify` sin errores; `node --test tests/lessons/*.test.mjs` salida 0 (13 pruebas).

## Notes
- Sin `segment:`: un solo tramo. Branch `feature/R09-memoria` ya es la actual; sin cambios previos fuera de `changes/R09-memoria/`.
- Rutas tocadas: `templates/AGENTS.project.md`, `memory/lessons.md` (nuevo), `tools/check/lecciones.mjs` (nuevo), `core/agents/planner.md`, `verify`, y en ámbito ampliable de pruebas `tests/lessons/lecciones.test.mjs` (nuevo). D-01 a D-05 aplicados según `decisions.md`; sin decisiones nuevas.
- `planner.md` conserva las frases literales que comprueban `tools/verify` (agent, workflow, verification, small-change, segment y workspace contracts); la prueba de ruta `tools/verify` queda para la verificación final.
- Revisión (planner): APPROVED. Diff dentro de Scope; A1 (13 pruebas), A2 (23 líneas) y A3 (`./verify` OK, Fingerprint f43ac8941fe1, nivel aceptacion ya verificado). Menor: para caber en 8192 B se compactó texto de `planner.md` (se quitó «markers» y «read and»); sin efecto en frases que comprueban pruebas. Memory-AI queda para después.
