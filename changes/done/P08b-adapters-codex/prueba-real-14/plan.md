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
# Prueba real 14

## Goal
Comprobar un builder subagente con un cambio mínimo aislado.

## Scope
Solo `changes/P08b-adapters-codex/prueba-real-14/resultado.md` y este plan; se reconocen como cambios preexistentes autorizados del trabajo principal `tools/verify/codex-launcher.sh`, `core/references/planner/codex-waits.md`, `scripts/kit-termino-codex.mjs`, `tests/kit-await/codex.test.mjs` y `changes/P08b-adapters-codex/`. No alterarlos.

## Verification
`test "$(cat changes/P08b-adapters-codex/prueba-real-14/resultado.md)" = "Corrida 14 completada"` — salida 0.

## Steps
### Segment 1 — Story: Registrar una corrida
Files: `changes/P08b-adapters-codex/prueba-real-14/resultado.md`
WHEN el builder termina THEN queda el texto de la corrida (A1).
Acceptance:
- A1: existe el texto exacto; check `test "$(cat changes/P08b-adapters-codex/prueba-real-14/resultado.md)" = "Corrida 14 completada"`; exit 0.
TODO:
- [x] Escribir `Corrida 14 completada` en `changes/P08b-adapters-codex/prueba-real-14/resultado.md` (A1). Check: `test "$(cat changes/P08b-adapters-codex/prueba-real-14/resultado.md)" = "Corrida 14 completada"`; exit 0.
Segment verification: `test "$(cat changes/P08b-adapters-codex/prueba-real-14/resultado.md)" = "Corrida 14 completada"` — level 1; exit 0; covers A1.

## Evidence
- `$ test "$(cat changes/P08b-adapters-codex/prueba-real-14/resultado.md)" = "Corrida 14 completada"` — sin salida; exit 0.

## Notes
- Checkpoint segmento 1: `resultado.md` creado con el texto exacto; plan actualizado. Verificación del segmento pasó (exit 0); pendientes: 0. Tipo seleccionado: `code`.
