---
status: approved
format: 2
branch: feature/P08b-adapters-codex
base: main
repos: [.]
executor: builder
segment: 1
type: docs
---
# Prueba real 1

## Goal
Comprobar un builder subagente con un cambio mínimo aislado.

## Scope
Solo `changes/P08b-adapters-codex/prueba-real-1/resultado.md` y este plan; no cambiar otros archivos.

## Verification
`test "$(cat changes/P08b-adapters-codex/prueba-real-1/resultado.md)" = "Corrida 1 completada"` — salida 0.

## Steps
### Segment 1 — Story: Registrar una corrida
Files: `changes/P08b-adapters-codex/prueba-real-1/resultado.md`
WHEN el builder termina THEN queda el texto de la corrida (A1).
Acceptance:
- A1: existe el texto exacto; check `test "$(cat changes/P08b-adapters-codex/prueba-real-1/resultado.md)" = "Corrida 1 completada"`; exit 0.
TODO:
- [ ] Escribir `Corrida 1 completada` en `changes/P08b-adapters-codex/prueba-real-1/resultado.md` (A1). Check: `test "$(cat changes/P08b-adapters-codex/prueba-real-1/resultado.md)" = "Corrida 1 completada"`; exit 0.
Segment verification: `test "$(cat changes/P08b-adapters-codex/prueba-real-1/resultado.md)" = "Corrida 1 completada"` — level 1; exit 0; covers A1.

## Evidence

## Notes
