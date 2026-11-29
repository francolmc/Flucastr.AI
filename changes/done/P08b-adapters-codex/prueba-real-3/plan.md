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
# Prueba real 3

## Goal
Comprobar un builder subagente con un cambio mínimo aislado.

## Scope
Solo `changes/P08b-adapters-codex/prueba-real-3/resultado.md` y este plan; se reconocen como cambios preexistentes autorizados del trabajo principal `tools/verify/codex-launcher.sh`, `core/references/planner/codex-waits.md`, `scripts/kit-termino-codex.mjs`, `tests/kit-await/codex.test.mjs` y `changes/P08b-adapters-codex/`. No alterarlos.

## Verification
`test "$(cat changes/P08b-adapters-codex/prueba-real-3/resultado.md)" = "Corrida 3 completada"` — salida 0.

## Steps
### Segment 1 — Story: Registrar una corrida
Files: `changes/P08b-adapters-codex/prueba-real-3/resultado.md`
WHEN el builder termina THEN queda el texto de la corrida (A1).
Acceptance:
- A1: existe el texto exacto; check `test "$(cat changes/P08b-adapters-codex/prueba-real-3/resultado.md)" = "Corrida 3 completada"`; exit 0.
TODO:
- [ ] Escribir `Corrida 3 completada` en `changes/P08b-adapters-codex/prueba-real-3/resultado.md` (A1). Check: `test "$(cat changes/P08b-adapters-codex/prueba-real-3/resultado.md)" = "Corrida 3 completada"`; exit 0.
Segment verification: `test "$(cat changes/P08b-adapters-codex/prueba-real-3/resultado.md)" = "Corrida 3 completada"` — level 1; exit 0; covers A1.

## Evidence

## Notes

- PAUSED antes de editar: `git status` muestra cambios de producto fuera de `changes/P08b-adapters-codex/`, requeridos por el flujo padre. `execute-plan` exige que `git status` y `git diff` estén limpios fuera de `changes/<nombre>/`; no es posible ejecutar esta corrida segura en el checkout compartido.
- Próximo paso: ejecutar este plan aprobado en un clon limpio de la rama que ya contenga el cambio integrado, conservando el alcance del resultado.
