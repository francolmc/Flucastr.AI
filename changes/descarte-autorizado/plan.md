---
status: approved
format: 2
branch: fix/descarte-autorizado
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: 240c21351a5cebc4
memoria: 1
---
# Registrar un descarte autorizado

## Goal
Permitir que el planner registre en Coverage un descarte pedido explícitamente por la persona, sin atribuirle trabajo completado ni descartar solicitudes por su cuenta.

## Exploration
`core/references/planner/cobertura.md` permite registrar `dropped` cuando la persona lo pide; `core/skills/plan-change/references/cobertura.md` dice que solo la persona puede marcarlo. `tests/planner-validation/scope-change.test.mjs` fija literalmente esta segunda formulación. `tests/review-plan/cobertura.test.mjs` exige motivo para `dropped`.
Línea base: `node --test tests/planner-validation/exploration.test.mjs`: 2 pruebas pasan; no verifica la contradicción. No se ejecutó `./verify`.
Superficie: cambia la referencia de la skill y su prueba de regresión; consultar la referencia del planner y el verificador. No tocar los planes históricos ni mover carpetas en esta historia.

## Decisions already taken
- D-01
- Executor: builder, porque el cambio modifica una regla operativa y su prueba.

## Scope
`core/skills/plan-change/references/cobertura.md`, `tests/planner-validation/scope-change.test.mjs`. No modificar `core/references/planner/cobertura.md`, `scripts/review-plan.mjs`, pruebas de aceptación ajenas al alcance, planes históricos ni `TODO.md`.

## Verification
`node --test tests/planner-validation/scope-change.test.mjs tests/review-plan/cobertura.test.mjs && ./verify`

## Steps
### Segment 1 — Story: registrar la decisión de la persona
Files: `core/skills/plan-change/references/cobertura.md`, `tests/planner-validation/scope-change.test.mjs`.
WHEN la persona pide explícitamente descartar un pendiente THEN el planner puede marcar la fila `dropped` con el motivo, preservando solicitud, cobertura y evidencia; sin ese pedido no puede descartarla (A1).
Acceptance:
- A1: la referencia y la regresión mantienen la decisión en manos de la persona y permiten al planner registrar su pedido; `dropped` exige motivo; check with `node --test tests/planner-validation/scope-change.test.mjs tests/review-plan/cobertura.test.mjs`; expect exit 0.
TODO:
- [ ] 1.1 Actualizar la regresión del literal contradictorio para comprobar explícitamente autorización previa, prohibición de descarte autónomo y motivo, sin eliminar las demás garantías (A1). Check: ejecutar `node --test tests/planner-validation/scope-change.test.mjs`; debe fallar antes de cambiar la referencia.
- [ ] 1.2 Alinear la referencia de la skill con la referencia del planner; mantener que no se archiva con filas `pending` o `in segment` (A1). Check: `node --test tests/planner-validation/scope-change.test.mjs tests/review-plan/cobertura.test.mjs`; exit 0.
Segment verification: `node --test tests/planner-validation/scope-change.test.mjs tests/review-plan/cobertura.test.mjs` — level 1; exit 0; covers A1.

## Evidence

## Notes
