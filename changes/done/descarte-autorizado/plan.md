---
status: done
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
- [x] 1.1 Actualizar la regresión del literal contradictorio para comprobar explícitamente autorización previa, prohibición de descarte autónomo y motivo, sin eliminar las demás garantías (A1). Check: ejecutar `node --test tests/planner-validation/scope-change.test.mjs`; debe fallar antes de cambiar la referencia.
- [x] 1.2 Alinear la referencia de la skill con la referencia del planner; mantener que no se archiva con filas `pending` o `in segment` (A1). Check: `node --test tests/planner-validation/scope-change.test.mjs tests/review-plan/cobertura.test.mjs`; exit 0.
Segment verification: `node --test tests/planner-validation/scope-change.test.mjs tests/review-plan/cobertura.test.mjs` — level 1; exit 0; covers A1.

## Evidence

A1 — comprobación focalizada (15 pruebas aprobadas):
$ node --test tests/planner-validation/scope-change.test.mjs tests/review-plan/cobertura.test.mjs
exit 0

- Revisión A1 (D-01): APPROVED; autorización explícita, motivo y prohibición de descarte autónomo contrastados en el diff; prueba focalizada 15/15, `kit check` A1 pasa y huella de aceptación `718a70201c3c` vigente.
- Step 1.2: `node --test tests/planner-validation/scope-change.test.mjs tests/review-plan/cobertura.test.mjs` — exit 0.
- Segment 1 Verification: `node --test tests/planner-validation/scope-change.test.mjs tests/review-plan/cobertura.test.mjs` — exit 0.
- `./verify --cambios` — VERIFY OK; Fingerprint: 718a70201c3c.
- Verification `node --test tests/planner-validation/scope-change.test.mjs tests/review-plan/cobertura.test.mjs && ./verify` — 15 tests pass; VERIFY OK; Fingerprint: 718a70201c3c.

## Notes
- Revisión: `kit scope` pasó; el primer `kit close` no reconoció tres referencias de evidencia. Se añadió el bloque de comando y salida al formato que espera el verificador; no implicó una prueba fallida.
- Step 1.1 test-first check: `node --test tests/planner-validation/scope-change.test.mjs` failed as required after strengthening the regression and before updating the reference; 3 passed, 1 failed on missing explicit authorization wording.
- Initial step 1.2 run caught a mismatch in the new assertion wording; adjusted the test to the reference's precise phrasing; the declared check then passed.
- Initial full Verification exceeded the 300 s tool timeout; `kit-verificado estado` reported `sin_resultado`; rerunning with 1800 s completed successfully.
- Segment 1 checkpoint: modified `core/skills/plan-change/references/cobertura.md` and `tests/planner-validation/scope-change.test.mjs`; reference now allows recording only an explicit person-request with reason and prohibits autonomous drops. All declared checks passed.
