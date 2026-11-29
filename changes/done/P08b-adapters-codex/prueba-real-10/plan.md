---
status: partial
format: 2
branch: feature/P08b-adapters-codex
base: main
repos: [.]
executor: builder
segment: 1
type: docs
---
# Prueba real 10

## Goal
Comprobar un builder subagente con un cambio mínimo aislado.

## Scope
Solo `changes/P08b-adapters-codex/prueba-real-10/resultado.md` y este plan; se reconocen como cambios preexistentes autorizados del trabajo principal `tools/verify/codex-launcher.sh`, `core/references/planner/codex-waits.md`, `scripts/kit-termino-codex.mjs`, `tests/kit-await/codex.test.mjs` y `changes/P08b-adapters-codex/`. No alterarlos.

## Verification
`test "$(cat changes/P08b-adapters-codex/prueba-real-10/resultado.md)" = "Corrida 10 completada"` — salida 0.

## Steps
### Segment 1 — Story: Registrar una corrida
Files: `changes/P08b-adapters-codex/prueba-real-10/resultado.md`
WHEN el builder termina THEN queda el texto de la corrida (A1).
Acceptance:
- A1: existe el texto exacto; check `test "$(cat changes/P08b-adapters-codex/prueba-real-10/resultado.md)" = "Corrida 10 completada"`; exit 0.
TODO:
- [x] Escribir `Corrida 10 completada` en `changes/P08b-adapters-codex/prueba-real-10/resultado.md` (A1). Check: `test "$(cat changes/P08b-adapters-codex/prueba-real-10/resultado.md)" = "Corrida 10 completada"`; exit 0.
Segment verification: `test "$(cat changes/P08b-adapters-codex/prueba-real-10/resultado.md)" = "Corrida 10 completada"` — level 1; exit 0; covers A1.

## Evidence

- `$ test "$(cat changes/P08b-adapters-codex/prueba-real-10/resultado.md)" = "Corrida 10 completada"` — salida vacía; exit 0 (paso A1).
- `$ test "$(cat changes/P08b-adapters-codex/prueba-real-10/resultado.md)" = "Corrida 10 completada"` — salida vacía; exit 0 (Segment verification, level 1).
- `$ test "$(cat changes/P08b-adapters-codex/prueba-real-10/resultado.md)" = "Corrida 10 completada"` — salida vacía; exit 0 (Verification).
- `$ git diff --name-only main` — `core/references/planner/codex-waits.md`; `tools/verify/codex-launcher.sh`; exit 0. No se emitió Fingerprint.

## Notes

- Checkpoint segmento 1: creado `resultado.md`; A1 y sus comprobaciones pasan. Control `type: docs` bloqueado porque el diff contra `main` incluye un archivo `.sh` preexistente autorizado en Scope; anotado con `kit-nota`. Retomar el control cuando ese archivo ya no esté en el diff o se revise el tipo/control del plan.
- Pendientes del plan: 0 (conteo con `awk`).
