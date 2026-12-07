---
status: partial
format: 2
cobertura: 1
branch: fix/validar-contrato-builder
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: dce5fb3bd56a126c
---
# Coherencia y evaluación del builder

## Goal
Excepción de tamaño: la trazabilidad de cuatro solicitudes, contratos y tres historias verificables requiere contexto adicional.
Hacer coherente y portable el contrato de ejecución del builder y dejar un camino medible para evaluar su eficacia sin afirmar mejoras no observadas.

## Request
1. Validar que el agente builder está bien definido y sus instrucciones son claras.
2. Validar que sus skills están claras y son de ayuda.
3. Validar que las herramientas ayudan a sus labores, como ediciones de archivos o estructuras, niveles y costos.
4. Revisar mejoras para procesos óptimos, eficientes y eficaces y generar el plan.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: contrato de ticket | in segment | segment 1 |
| 1 | A2: cierre de tramo | pending | segment 2 |
| 2 | A1: procedimiento de ticket | in segment | segment 1 |
| 2 | A2, A3, A4: cierre, evidencia y edición portable | pending | segment 2 |
| 3 | A4: edición portable | pending | segment 2 |
| 3 | A5: evaluación de herramientas, niveles y costos | pending | segment 3 |
| 4 | A1: mejora del ticket | in segment | segment 1 |
| 4 | A2, A3, A4, A5: mejoras y medición | pending | segments 2 y 3 |

## Exploration
La persona confirmó un solo repositorio y el enfoque D-01, D-02. Revisión independiente estática: el contrato general y el ticket difieren en acceso a estado/repos y Verification; el cierre puede depender de casillas actualizadas después; la evidencia de fallo esperado y el nombre `edit` son ambiguos. Son riesgos estáticos, no fallos demostrados. `runtime/kit-run.mjs` comprueba `approved` antes de lanzar y ejecuta Verification; `tools/run/prompts.mjs` envía contrato, skill y ticket sin ruta del plan. `tools/run/estado.mjs` deriva estado por tramo. La línea base `changes/done/evals-builder/linea-base.md` no permite A/B y `docs/evaluaciones/constructor.md` define casos aún no ejecutados. No se revisan proyectos instalados ni se mide un modelo. Tras dos intentos se detectó que el prompt de ticket no identifica el lanzador ni transmite las garantías requeridas; el builder simulado de `tests/kit-run/ticket.test.mjs` lee el plan. D-04 autoriza ampliar el alcance y reescribir los tramos. El fixture ticket-only reveló que `kit-close` exige estado done antes de que `kit run` lo fije; D-05 autoriza coordinar el runtime sin acceso del builder al plan.

Superficie: Cambia: `core/agents/builder.md`, `core/skills/execute-plan/SKILL.md`, `core/skills/execute-plan/references/detalle.md` (contrato y procedimiento); `docs/evaluaciones/constructor.md` (medición). Puede cambiar: `core/contracts/scope.md`, `core/contracts/states.md` (correspondencias); `core/skills/plan-change/references/template.md` y `ticket.md` (plantillas); `docs/como-funciona.md`, `docs/kit-run.md` (consumidores documentales); pruebas y comprobaciones bajo Scope. Cambia además: `tools/run/prompts.mjs` (garantías), `runtime/kit-run.mjs` (coordinación de estado y puerta); pueden cambiar `tests/kit-run/preflight.test.mjs`, `tests/kit-run/run.mjs`, `tests/kit-run/lanzador.test.mjs` y `tests/kit-run/evidencia.test.mjs` por ser consumidores directos. No tocar: `models.json`, tarifas, adaptadores, otros archivos de runtime ni banco de evaluación; si corregir exige cambiar alguno, detenerse y pedir ampliación conjunta. `runtime/kit-close.mjs`, `tools/run/estado.mjs` y `tools/run/preflight.mjs` son consumidores a inspeccionar, no editar. No mover rutas: `tests/contracts/coherence.test.mjs` y `tests/context-size/sizes.test.mjs` las referencian.

## Evaluation
Ajustar reglas y probar coherencia cuesta menos y tiene menos riesgo que cambiar modelos sin línea base; un A/B real exige primero corregir o sustituir el banco y autorizar presupuesto. Se omiten diseño de experiencia y despliegue: no hay UI ni producción.

## Decisions already taken
- D-01, D-02, D-03, D-04, D-05
- Executor: builder, because the work is not small, spans segments and has accessible sources, explicit checks and no credentials or deployment.

## Assumptions
- `kit run` comprueba aprobación y ejecuta Verification; no presumir que otros lanzadores ofrecen las mismas garantías. Si no se puede demostrar una garantía para un lanzador, el builder no debe asumirla y se informa el límite.
- El trabajo se conserva dentro de los límites de tamaño y sin debilitar pruebas de aceptación existentes; si es imposible, se detiene para pedir decisión.

## Scope
- `core/agents/builder.md`, `core/skills/execute-plan/SKILL.md`, `core/skills/execute-plan/references/detalle.md`.
- `core/contracts/scope.md`, `core/contracts/states.md`, `tools/run/prompts.mjs`, `runtime/kit-run.mjs`.
- `core/skills/plan-change/references/template.md`, `core/skills/plan-change/references/ticket.md`.
- `docs/como-funciona.md`, `docs/kit-run.md`, `docs/evaluaciones/constructor.md`.
- `tests/builder-contract.mjs`, `tests/contracts/coherence.test.mjs`, `tests/contracts/antes-de-done.test.mjs`, `tests/continuity/protocol.mjs`, `tests/kit-run/ticket.test.mjs`, `tests/kit-run/preflight.test.mjs`, `tests/kit-run/run.mjs`, `tests/kit-run/lanzador.test.mjs`, `tests/kit-run/evidencia.test.mjs`, `tests/kit-run/estado.test.mjs`, `tests/review-plan/prueba-primero.test.mjs`, `tests/context-size/sizes.test.mjs`, `tools/verify/segment-contract.sh` y `tools/verify/agent-contracts.sh`: actualizar correspondencias sin quitar ni debilitar garantías; agregar pruebas pertinentes.
- `changes/validar-contrato-builder/plan.md`, `changes/validar-contrato-builder/decisions.md`, `changes/validar-contrato-builder/notes.md`: registros permitidos.

## Verification
`TMPDIR=/tmp ./verify --sin-cache` — aceptación final sin caché; exit 0 (≈30 min, estimación no medida).

## Steps
### Segment 1 — Story: ejecución y cierre coherentes
Files: `tools/run/prompts.mjs`, `runtime/kit-run.mjs`, `core/skills/execute-plan/references/detalle.md`.
Dependencies: `runtime/kit-run.mjs` y sus puertas existentes; no asumir garantías de otros lanzadores. No mover rutas.
A1: `kit run` comunica explícitamente al builder de ticket las garantías que realmente aplica: aprobación previa y verificación posterior del plan; responsable y fuente de repos y estado quedan claros sin revelar la ruta del plan. Otro lanzamiento sin garantías requeridas bloquea. Un plan no aprobado no se lanza. Una prueba offline usa un ticket conforme y un builder simulado que no abre ni escribe el plan; comprueba el prompt, el resultado y las puertas. El runtime coordina el estado compatible con la puerta sin declarar éxito final si falla Verification, la puerta o la revisión; comprueba también interrupción y relanzamiento, y documenta cualquier límite no evitable. Los planes sin ticket mantienen su comportamiento. No afirma obediencia real del modelo. Check: `node --test tests/kit-run/ticket.test.mjs tests/kit-run/preflight.test.mjs tests/contracts/coherence.test.mjs`; expect exit 0.
TODO:
- [ ] Ajustar `tools/run/prompts.mjs` y la referencia para A1; afirmar solo garantías existentes. Check: `node --test tests/kit-run/preflight.test.mjs tests/contracts/coherence.test.mjs`; expect exit 0.
- [ ] Coordinar `runtime/kit-run.mjs` y probar éxito y fallos de verificación, puerta, revisor, interrupción y reintento sin éxito final falso. Check: `node --test tests/kit-run/ticket.test.mjs tests/kit-run/lanzador.test.mjs`; expect exit 0.
- [ ] En `tests/kit-run/ticket.test.mjs` comprobar el ticket conforme, garantías y flujo sin lectura del plan; conservar garantías previas y comprobar negativa sin aprobación. Check: `node --test tests/kit-run/ticket.test.mjs`; expect exit 0.
Segment verification: `node --test tests/kit-run/ticket.test.mjs tests/kit-run/preflight.test.mjs tests/kit-run/lanzador.test.mjs tests/kit-run/evidencia.test.mjs tests/contracts/coherence.test.mjs` — level 1; exit 0; covers A1 (≈1 min, estimación).
Handoff: ticket aprobado termina su tramo sin leer plan ni esperar casillas actualizadas; la puerta conserva la verificación.

### Segment 2 — Story: evidencia y edición sin ambigüedad
Files: `core/agents/builder.md`, `core/skills/execute-plan/references/detalle.md`, `core/skills/plan-change/references/template.md`.
Dependencies: segmento 1; conservar aprobación, Scope y comprobaciones existentes. No mover rutas.
A2: `done` depende del trabajo y evidencia del tramo activo, no de casillas que el harness marcará después; continuidad y plan sin archivo de estado siguen coherentes. Check: `node --test tests/acceptance/builder-contract.test.mjs tests/kit-run/estado.test.mjs`; expect exit 0.
A3: La salida no cero esperada de una prueba previa se registra como resultado esperado, sin presentarla como prueba final verde; un fallo final inesperado sigue bloqueando. Check: `node --test tests/acceptance/builder-contract.test.mjs tests/review-plan/prueba-primero.test.mjs`; expect exit 0.
A4: La referencia permite el mecanismo de edición disponible en cada entorno, conservando límites de Scope y cambios precisos; no prescribe una herramienta inexistente. Check: `node --test tests/contracts/coherence.test.mjs tests/context-size/sizes.test.mjs`; expect exit 0.
TODO:
- [ ] Confirmar A2 en `core/skills/execute-plan/references/detalle.md` con estado ausente y varios tramos, sin debilitar pruebas. Check: `node --test tests/acceptance/builder-contract.test.mjs tests/kit-run/estado.test.mjs`; expect exit 0.
- [ ] Aclarar A3 y agregar pruebas de resultado esperado e inesperado. Check: `node --test tests/acceptance/builder-contract.test.mjs tests/review-plan/prueba-primero.test.mjs`; expect exit 0.
- [ ] Aclarar A4 y comprobar portabilidad y límites del contrato. Check: `node --test tests/contracts/coherence.test.mjs tests/context-size/sizes.test.mjs`; expect exit 0.
Segment verification: `node --test tests/acceptance/builder-contract.test.mjs tests/review-plan/prueba-primero.test.mjs tests/contracts/coherence.test.mjs tests/context-size/sizes.test.mjs tests/kit-run/estado.test.mjs` — level 1; exit 0; covers A2, A3, A4 (≈1 min, estimación).
Handoff: una prueba previa falla como se esperaba y se registra sin confundirla con éxito final; el editor disponible respeta Scope.

### Segment 3 — Story: medición comparable y responsable
Files: `docs/evaluaciones/constructor.md`.
Dependencies: resultados de segmentos 1 y 2; línea base y límites del banco existentes. No mover rutas.
A5: El protocolo describe comparación futura de contrato y herramientas, edición multiarchivo, recuperación, niveles, esfuerzo y costos, con fixtures aislados, oráculos externos, denominadores, límites del banco, presupuesto y autorización; distingue pruebas estáticas de resultados reales y datos ausentes. Check: `git diff --check`; expect exit 0, y revisión manual de cada elemento en `docs/evaluaciones/constructor.md`.
TODO:
- [ ] Ampliar `docs/evaluaciones/constructor.md` sin cambiar modelos ni ejecutar inferencias. Check: `git diff --check`; expect exit 0; revisar manualmente A5.
Segment verification: `git diff --check` — level 1; exit 0; covers A5 (≈1 s).
Handoff: una futura comparación declara proveedor, modelo, esfuerzo, herramientas, presupuesto y costo no medido cuando falte.

## Evidence

- A1: `node --test tests/kit-run/ticket.test.mjs tests/contracts/coherence.test.mjs` — exit 0; verifies approved-plan refusal with ticket, ticket-only prompt, and canonical correspondence for approval/repos/verification and segment completion.
- A2: `node --test tests/acceptance/builder-contract.test.mjs tests/kit-run/estado.test.mjs` — exit 0; acceptance contract and status reconstruction pass, including state.json absence and multi-segment totals.
- A1/A2 cases: `node --test tests/kit-run/ticket.test.mjs tests/kit-run/estado.test.mjs` — exit 0; valid ticket prompt, unapproved plan rejection, state.json rebuild after deletion, and multiple segment counts pass.
- Segment 1 verification: `node --test tests/acceptance/builder-contract.test.mjs tests/kit-run/ticket.test.mjs tests/kit-run/estado.test.mjs tests/contracts/coherence.test.mjs` — exit 0; 20/20 tests pass.
- `./verify --cambios` — exit 0; VERIFY OK, Fingerprint: 1252028a27ed.
- Correction: restored the literal `done` state correspondence; prompt tests compare the full generated prompt exactly; the ticket fixture follows `ticket.md` format 3; unapproved-plan rejection remains tested.
- `node --test tests/kit-run/ticket.test.mjs tests/contracts/coherence.test.mjs` — exit 0; 9/9 tests pass, including full prompt equality, conforming ticket fixture, approval gate, and all mapped literals.
- `node --test tests/acceptance/builder-contract.test.mjs tests/kit-run/estado.test.mjs` — exit 0; 11/11 tests pass, including state absence and multi-segment status.
- `node --test tests/kit-run/ticket.test.mjs tests/kit-run/estado.test.mjs` — exit 0; 18/18 tests pass, including conforming ticket, unapproved plan, absent state and multiple segments.
- Segment 1 verification: `node --test tests/acceptance/builder-contract.test.mjs tests/kit-run/ticket.test.mjs tests/kit-run/estado.test.mjs tests/contracts/coherence.test.mjs` — exit 0; 20/20 tests pass.
- `./verify --cambios` — exit 0; VERIFY OK, Fingerprint: 27a93e9c3f58.
- Segment 1 verification: `node --test tests/kit-run/ticket.test.mjs tests/kit-run/preflight.test.mjs tests/kit-run/lanzador.test.mjs tests/kit-run/evidencia.test.mjs tests/contracts/coherence.test.mjs` — exit 0; 37/37 pass; ticket-only prompt, approval refusal, retry, interruption, repository/status/verification guarantees, and runtime gate completion are checked.
- `./verify --cambios` — exit 0; VERIFY OK, Fingerprint: d2ba0d1358bf.
- `TMPDIR=/tmp ./verify --sin-cache` — exit 0; VERIFY OK, Fingerprint: d2ba0d1358bf; all 40 steps ran without cache.

## Notes

- Devuelto: defecto — tramo 1 — A1: `tools/run/prompts.mjs` no identifica el lanzamiento como `kit run`; mencionar el nombre del runtime en la skill no informa qué lanzador invocó al builder. `runtime/kit-run.mjs` escribe `done` antes de la puerta y el propio checkpoint reconoce que un corte puede dejar falso éxito; además se aplica también sin ticket. La recuperación propuesta no es ejecutable sin corregir antes el estado. Clase tarea; revisión de la skill pendiente.

- PAUSED: tramo 1 reescrito — diseño. El fixture ticket-only no modifica plan.md; `kit run` ejecuta la puerta antes de fijar estado done y `kit-close` exige estado coherente con DONE. `tests/kit-run/ticket.test.mjs` falla; los resultados verdes anteriores no aplican al árbol actual. `runtime/kit-run.mjs` está fuera de Scope. Falta decisión de ampliar alcance; tramos 2 y 3 no ejecutados.

- Devuelto: defecto — tramo 1 — A1, `tools/run/prompts.mjs`: el lanzamiento de ticket no identifica `kit run` ni transmite garantías explícitas; la instrucción exige esas garantías o bloquear, por lo que el ticket conforme no demuestra ejecución viable. El fixture usa un builder simulado que lee el plan; no acredita el flujo real sin leerlo. Clase tarea, segundo intento; no hay relanzamiento automático adicional.

- Segment 1 checkpoint: ticket-only fixture writes only its authorized file; `kit run` sets status `done` provisionally after Verification so kit-close can validate/mark the segment, restores `approved` in `finally` before review, and leaves `done` only after an APPROVED review. Verification, gate and review failures cannot emit final DONE. Residual: an uncatchable process kill or power loss during the synchronous kit-close window could leave provisional `done`; inspect and rerun kit run to recover. Segments 2 and 3 were not run.
