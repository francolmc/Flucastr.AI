---
status: done
format: 2
cobertura: 1
tramo-listo: 1
prueba-primero: 1
branch: feature/exploracion-suficiente
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: cb9c87675a8dccb6
memoria: 1
---
# Criterio de exploración suficiente

## Goal
B03.2 — Decidir cuándo la exploración es suficiente y cuándo conviene investigar más: ayudar al planner a pasar a planificación sin explorar de más ni ocultar incertidumbres relevantes.

## Request
1. Pasar a planificación cuando se conozcan resultado, alcance, riesgos y comprobación y no queden decisiones que puedan cambiar el resultado; volver a explorar si aparece una duda relevante.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: criterio de suficiencia y vuelta a exploración | done | segment 1 |

## Exploration
La persona confirmó un solo repositorio y B03.2 del backlog `TODO.md`. Línea base: `node --test tests/planner-validation/exploration.test.mjs tests/planner-validation/classification.test.mjs`, 3/3; no se ejecutó `./verify`. `core/references/planner/planning.md` exige investigar y verificar contexto y volver a explorar ante dudas que cambien el resultado, pero no formula un criterio explícito de suficiencia. `core/agents/planner.md` remite a esa referencia y exige evaluar comprensión y riesgo en Gate 0. `tests/planner-validation/exploration.test.mjs` comprueba contexto y línea base; la prueba es estática y no demuestra una sesión real. `docs/como-funciona.md` describe el flujo y no requiere duplicar el criterio. La adaptación previa de `TODO.md` se confirmó en `main` como `4721a4e`; no forma parte de este cambio.
Superficie: Cambia `core/references/planner/planning.md` y `tests/planner-validation/exploration.test.mjs`. Puede cambiar el comportamiento del planner en proyectos que usan la referencia; regresión vecina en `tests/planner-validation/classification.test.mjs`. No tocar agentes, instaladores, backlog, otras pruebas, documentación ni `verify`.

## Evaluation
Se prefiere un criterio basado en información y riesgo frente a un límite fijo de tiempo o archivos: evita trabajo innecesario sin suprimir comprobaciones. Se omitió diseño de pantallas porque no hay interfaz. Riesgo alto: cambia instrucciones operativas; las pruebas estáticas no sustituyen una sesión real, que queda fuera de alcance.

## Decisions already taken
- D-01, D-02
- Executor: builder, porque cambia comportamiento operativo y una regresión; requisitos, contexto y comprobaciones están disponibles sin credenciales ni despliegue.

## Scope
`core/references/planner/planning.md`, `tests/planner-validation/exploration.test.mjs` y registros de `changes/exploracion-suficiente/`. Mantener las salvaguardas existentes; no alterar pruebas de aceptación ajenas al alcance ni modificar `TODO.md`.

## Verification
`node --test tests/planner-validation/exploration.test.mjs tests/planner-validation/classification.test.mjs && ./verify` — pruebas focalizadas y aceptación completa; exit 0 (duración de `./verify` no medida).

## Steps
### Segment 1 — Story: detener la exploración cuando basta
Context: `core/references/planner/planning.md:3`, secciones Explore y Evaluate; `tests/planner-validation/exploration.test.mjs` comprueba contratos de exploración.
Edge cases: resultado o alcance inciertos, riesgo o comprobación desconocidos, decisión pendiente que cambia el resultado, duda relevante posterior.
Contracts to keep: línea base proporcionada, contexto contrastado, decisiones con la persona, Gate 0, salvaguardas y vuelta a exploración ante incertidumbre relevante; nunca saltar controles por ahorrar tiempo.
Concrete example of the expected result: resultado, alcance, riesgos y comprobación claros sin decisiones pendientes que cambien el resultado → planificar; si aparece una duda que lo cambia → volver a explorar.
Do not touch: `TODO.md`, `core/agents/planner.md`, instaladores, otras pruebas y `verify`.
Dependencies: External — ninguna.
Paths likely to change: la referencia y su prueba permanecen en sus rutas; no mover ni archivar.
Files: `core/references/planner/planning.md`, `tests/planner-validation/exploration.test.mjs`.
WHEN el planner explora THEN usa el criterio de suficiencia acordado y vuelve a explorar ante una duda que cambia el resultado (A1).
Acceptance:
- A1: criterio explícito para los cuatro elementos, ausencia de decisiones pendientes que cambien el resultado y regreso ante duda relevante, sin debilitar garantías; check with `node --test tests/planner-validation/exploration.test.mjs`; expect exit 0. Falla antes: `node --test tests/planner-validation/exploration.test.mjs`; esperado exit distinto de 0 tras añadir las aserciones y antes de editar la referencia.
TODO:
- [x] 1.1 Añadir aserciones de A1 sin retirar garantías; check: `node --test tests/planner-validation/exploration.test.mjs`; expect exit distinto de 0 antes de modificar la referencia.
- [x] 1.2 Añadir el criterio de A1 a la referencia conservando controles; check: `node --test tests/planner-validation/exploration.test.mjs`; expect exit 0.
- [x] 1.3 Comprobar la regresión vecina; check: `node --test tests/planner-validation/exploration.test.mjs tests/planner-validation/classification.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/exploration.test.mjs tests/planner-validation/classification.test.mjs` — level 1; exit 0; covers A1.

## Evidence
A1:
```text
$ node --test tests/planner-validation/exploration.test.mjs
exit 0
```
- 1.2 `node --test tests/planner-validation/exploration.test.mjs` — exit 0; 3/3 tests pass, including A1 sufficiency and return-to-exploration assertions.
- 1.3 and Segment verification: `node --test tests/planner-validation/exploration.test.mjs tests/planner-validation/classification.test.mjs` — exit 0; 4/4 tests pass, including neighboring A5 regression.
- Verification: `node --test tests/planner-validation/exploration.test.mjs tests/planner-validation/classification.test.mjs && ./verify` — exit 0; `./verify` reported `Fingerprint: 8c61346b7f25`.

## Notes
- Revisión final: APPROVED; A1 satisface D-01 y D-02; diff en alcance y aceptación validada, Fingerprint `8c61346b7f25`. Las pruebas son estáticas, no una sesión real.
- `kit scope` avisó de `TODO.md`, excluido expresamente; `kit close` devolvió 3 por pasos no verificables automáticamente, revisados mediante Evidence y Notes; A1 pasó `kit check`.
- 1.1 baseline before assertions: `node --test tests/planner-validation/exploration.test.mjs` exit 0 (2/2). After adding A1 assertions, `node --test tests/planner-validation/exploration.test.mjs` exit 1 as expected: the sufficiency test failed because the reference lacks the criterion.
- Segment 1 checkpoint: updated `core/references/planner/planning.md` and `tests/planner-validation/exploration.test.mjs`; regression and full verification passed (fingerprint `8c61346b7f25`). No real-session evaluation was run; that gap remains outside scope.
