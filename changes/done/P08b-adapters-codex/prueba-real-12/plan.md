---
status: done
format: 2
branch: feature/P08b-adapters-codex
base: main
repos: [.]
executor: builder
segment: 1
type: code
---
# Prueba real 12

## Goal
Comprobar un builder subagente con un cambio mínimo aislado.

## Scope
Solo `changes/P08b-adapters-codex/prueba-real-12/resultado.md` y este plan; se reconocen como cambios preexistentes autorizados del trabajo principal `tools/verify/codex-launcher.sh`, `core/references/planner/codex-waits.md`, `scripts/kit-termino-codex.mjs`, `tests/kit-await/codex.test.mjs` y `changes/P08b-adapters-codex/`. No alterarlos.

## Verification
`test "$(cat changes/P08b-adapters-codex/prueba-real-12/resultado.md)" = "Corrida 12 completada"` — salida 0.

## Steps
### Segment 1 — Story: Registrar una corrida
Files: `changes/P08b-adapters-codex/prueba-real-12/resultado.md`
WHEN el builder termina THEN queda el texto de la corrida (A1).
Acceptance:
- A1: existe el texto exacto; check `test "$(cat changes/P08b-adapters-codex/prueba-real-12/resultado.md)" = "Corrida 12 completada"`; exit 0.
TODO:
- [x] Escribir `Corrida 12 completada` en `changes/P08b-adapters-codex/prueba-real-12/resultado.md` (A1). Check: `test "$(cat changes/P08b-adapters-codex/prueba-real-12/resultado.md)" = "Corrida 12 completada"`; exit 0.
Segment verification: `test "$(cat changes/P08b-adapters-codex/prueba-real-12/resultado.md)" = "Corrida 12 completada"` — level 1; exit 0; covers A1.

## Evidence

$ test "$(cat changes/P08b-adapters-codex/prueba-real-12/resultado.md)" = "Corrida 12 completada"
exit 0
Fingerprint: N/A (comprobación directa; no imprime fingerprint)

## Notes

Checkpoint segmento 1: creado `resultado.md` con el texto exacto; diff: un archivo añadido y un paso marcado; comprobación del segmento exit 0. Pendientes: 0.
