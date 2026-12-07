---
status: done
format: 2
cobertura: 1
branch: fix/validar-contrato-builder
base: main
repos: [.]
executor: planner
segment: 1
type: code
approved_hash: e7c7edc855586370
---
# Coherencia y evaluación del builder

## Goal
Excepción de tamaño: el rediseño de cierre, cuatro unidades verificables y el historial exigen contexto y un tramo adicional; el primer tramo se divide en reglas y su interfaz CLI.
Resolver coherentemente el cierre por ticket sin éxito provisional falso y mejorar instrucciones, pruebas y protocolo de evaluación del builder.

## Request
1. Validar que el agente builder está bien definido y sus instrucciones son claras.
2. Validar que sus skills están claras y son de ayuda.
3. Validar que las herramientas ayudan a sus labores, como ediciones de archivos o estructuras, niveles y costos.
4. Revisar mejoras para procesos óptimos, eficientes y eficaces y generar el plan.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1, A7: reglas y puerta de tramo | in segment | segment 1 |
| 1 | A6, A2, A3: interfaz y flujo de ticket | pending | segments 2, 3 y 4 |
| 2 | A3, A4: skill y evidencia | pending | segment 4 |
| 3 | A4, A5: edición y evaluación de herramientas, niveles y costos | pending | segment 4 |
| 4 | A1, A7: reglas y puerta de tramo | in segment | segment 1 |
| 4 | A6, A2, A3, A4, A5: interfaz, flujo y medición | pending | segments 2, 3 y 4 |

## Exploration
D-01–D-06 recogen alcance y validación. Historial y evidencia: `changes/validar-contrato-builder/plan-anterior.md`; el diff previo no está aprobado. `runtime/kit-run.mjs` escribe done provisional antes de la puerta: un corte puede dejar falso éxito. El prompt no identifica el lanzador. `runtime/kit-escalera.mjs` también llama la puerta y conserva su contrato. `evals/builder/` no permite A/B válido.

Superficie: Cambia: `runtime/kit-close.mjs`, `tools/check/cierre.mjs`, `runtime/kit-run.mjs`, `tools/run/puerta.mjs`, `tools/run/prompts.mjs`, `core/agents/builder.md`, `core/skills/execute-plan/SKILL.md`, `core/skills/execute-plan/references/detalle.md`, `docs/evaluaciones/constructor.md`. Puede cambiar: `core/contracts/scope.md`, `core/contracts/states.md`, `core/skills/plan-change/references/template.md`, `core/skills/plan-change/references/ticket.md`, `docs/como-funciona.md`, `docs/kit-run.md`, pruebas y comprobadores de Scope. No tocar: `models.json`, tarifas, adaptadores, `runtime/kit-escalera.mjs` ni banco de evaluación; si otro archivo es necesario, pedir ampliación. No mover rutas: `tests/contracts/coherence.test.mjs` y `tests/context-size/sizes.test.mjs` las referencian.

## Evaluation
Un modo explícito de validación en memoria para la puerta del ticket evita escribir estado falso y mantiene el comportamiento por defecto de `kit-close`; cuesta más que un cambio temporal de estado, pero reduce el riesgo ante cortes. No hay UI, producción ni medición pagada. El diseño técnico no convierte el modo de comprobación en una barrera de seguridad.

## Decisions already taken
- D-01, D-02, D-03, D-04, D-05, D-06, D-07
- Executor: planner for segment 1, by explicit user request (D-07).

## Assumptions
- Solo el flujo ticket de `kit run`, después de validar aprobación, retorno válido y Verification, selecciona el modo de puerta de ticket; los demás llamadores conservan el modo original.
- El modo de puerta no persiste `done` antes de revisión aprobada ni debilita Scope, evidencia, pruebas o aceptación. Si no puede cumplirlo sin cambios adicionales, devolver `blocked` con archivos necesarios.
- Sin corridas reales ni autorización adicional, eficacia y costos comparativos siguen sin dato.

## Scope
- `runtime/kit-close.mjs`, `tools/check/cierre.mjs`, `runtime/kit-run.mjs`, `tools/run/puerta.mjs`, `tools/run/prompts.mjs`.
- `core/agents/builder.md`, `core/skills/execute-plan/SKILL.md`, `core/skills/execute-plan/references/detalle.md`, `core/contracts/scope.md`, `core/contracts/states.md`.
- `core/skills/plan-change/references/template.md`, `core/skills/plan-change/references/ticket.md`, `docs/como-funciona.md`, `docs/kit-run.md`, `docs/evaluaciones/constructor.md`.
- `tests/kit-close/run.mjs`, `tests/kit-run/ticket.test.mjs`, `tests/kit-run/preflight.test.mjs`, `tests/kit-run/run.mjs`, `tests/kit-run/lanzador.test.mjs`, `tests/kit-run/evidencia.test.mjs`, `tests/kit-run/estado.test.mjs`, `tests/builder-contract.mjs`, `tests/contracts/coherence.test.mjs`, `tests/contracts/antes-de-done.test.mjs`, `tests/continuity/protocol.mjs`, `tests/review-plan/prueba-primero.test.mjs`, `tests/context-size/sizes.test.mjs`, `tools/verify/segment-contract.sh`, `tools/verify/agent-contracts.sh`: preservar y ampliar garantías; no debilitar pruebas existentes.
- `changes/validar-contrato-builder/plan.md`, `changes/validar-contrato-builder/decisions.md`, `changes/validar-contrato-builder/notes.md`: registros del cambio.

## Verification
`TMPDIR=/tmp ./verify --sin-cache` — aceptación final sin caché; exit 0 (≈30 min, estimación no medida).

## Steps
### Segment 1 — Story: reglas de cierre para ticket
Files: `tools/check/cierre.mjs`, `runtime/kit-close.mjs`, `tools/run/puerta.mjs`.
Dependencies: contrato actual de cierre, pruebas de cierre y estado; invocaciones existentes conservan su comportamiento. No mover rutas.
Acceptance:
- A1: El cierre valida el modo ticket y sus valores; check with `node tests/kit-close/run.mjs`; expect exit 0.
- A7: La puerta valida tramos sin cerrar el plan completo; check with `node tests/kit-run/run.mjs`; expect exit 0.
Condiciones: modo explícito, evidencia y pasos intactos; por defecto DONE exige estado done; rechazar valores y estados inválidos.
La puerta por tramo valida trabajo, evidencia, estado, Scope y aceptación del tramo sin rechazar Coverage futuro; nunca cierra el plan. Cierre completo sigue rechazando pending. Un pending identificado solo por `segment 1` o `tramo 1` en where bloquea el tramo 1; probar también pending futuro y sin ubicación inequívoca (este último bloquea). La CLI rechaza un `--segment` distinto al del plan o ausente; probar ambos casos y el flujo real con `kit-close` y `ejecutarPuerta`, no solo funciones aisladas. La puerta expone modo explícito y conserva el predeterminado; su selección por el llamador ticket y la eliminación de `done` provisional quedan para el segmento 3. Revertir únicamente el cambio no aprobado de selección en `runtime/kit-run.mjs`.
Corrección D-07, solo modo ticket: un ítem pending no bloquea únicamente si cada una de sus filas pending tiene en where solo una lista de tramos (`segment(s)`/`tramo(s)` y números separados por `,`, `y`, `e`, `and`), todos posteriores al activo, y ningún A# activo en scope (rangos incluidos). Si el tramo activo no declara A#, exigir evidencia de los A# fuera de los bloques Segment. Probar el flujo real con `ejecutarPuerta` y las herramientas reales en un repo temporal.
TODO:
- [ ] Añadir el modo explícito en `tools/check/cierre.mjs`, con pruebas positivas y negativas sin cambiar el valor predeterminado. Check: `node tests/kit-close/run.mjs`; expect exit 0.
- [ ] Coordinar `runtime/kit-close.mjs` y `tools/run/puerta.mjs` para A7, sin marcar cierre global; probar pending activo sin A#, futuro y ambiguo. Revertir la selección anticipada en `runtime/kit-run.mjs`. Check: `node tests/kit-run/run.mjs`; expect exit 0.
- [ ] En Evidence registrar cada Check, A1 y A7 con `$ <comando>` y `exit 0`; al acabar fijar status done del tramo. Check: `node scripts/kit-check.mjs changes/validar-contrato-builder/plan.md --segment 1`; expect exit 0.
Segment verification: `node --test tests/kit-close/run.mjs tests/kit-run/run.mjs` — level 1; exit 0; covers A1, A7 (≈1 min, estimación).
Handoff: el cierre en memoria valida el caso ticket; la llamada anterior sigue rechazando DONE con estado aprobado.

### Segment 2 — Story: interfaz de cierre para ticket
Files: `runtime/kit-close.mjs`.
Dependencies: A1; interfaz CLI anterior sin cambios por defecto. No mover rutas.
Acceptance:
- A6: La CLI expone el modo ticket sin persistir éxito; check with `node tests/kit-close/run.mjs`; expect exit 0.
Condiciones: rechazar combinaciones inválidas; no persistir done ni marcar pasos antes de comprobarlos.
TODO:
- [ ] Exponer el modo de A1 en `runtime/kit-close.mjs`, con pruebas de CLI para casos válidos e inválidos. Check: `node tests/kit-close/run.mjs`; expect exit 0.
Segment verification: `node tests/kit-close/run.mjs` — level 1; exit 0; covers A6 (≈1 min, estimación).
Handoff: la puerta puede invocar el modo ticket sin modificar el estado final del plan.

### Segment 3 — Story: kit run entrega garantías y cierra sin falso éxito
Files: `runtime/kit-run.mjs`, `tools/run/puerta.mjs`, `tools/run/prompts.mjs`.
Dependencies: A1 y A6; el llamador de escalera y planes sin ticket conservan el modo predeterminado. No mover rutas.
Acceptance:
- A2: El flujo ticket transmite garantías y no deja falso éxito; check with `node --test tests/kit-run/ticket.test.mjs tests/kit-run/preflight.test.mjs tests/kit-run/lanzador.test.mjs tests/kit-run/evidencia.test.mjs`; expect exit 0.
Condiciones: prompt identifica `kit run`, garantías reales y sin ruta del plan. Builder simulado no lee ni escribe plan. Eliminar done provisional; fallos y cortes no dejan falso éxito; preservar planes sin ticket.
TODO:
- [ ] Propagar el modo de ticket por `tools/run/puerta.mjs`, sin cambiar su valor predeterminado ni el contrato de escalera. Check: `node tests/kit-run/run.mjs`; expect exit 0.
- [ ] Eliminar escritura provisional en `runtime/kit-run.mjs` y probar éxito, fallos, relanzamiento y corte antes de aprobación. Check: `node --test tests/kit-run/ticket.test.mjs tests/kit-run/lanzador.test.mjs`; expect exit 0.
- [ ] Comunicar garantías verificadas en `tools/run/prompts.mjs` y comprobar prompt completo con y sin ticket. Check: `node --test tests/kit-run/ticket.test.mjs tests/kit-run/preflight.test.mjs`; expect exit 0.
Segment verification: `node --test tests/kit-run/ticket.test.mjs tests/kit-run/preflight.test.mjs tests/kit-run/lanzador.test.mjs tests/kit-run/evidencia.test.mjs` — level 1; exit 0; covers A2 (≈1 min, estimación).
Handoff: el ticket termina sin leer el plan; un corte antes de aprobación nunca deja estado final done.

### Segment 4 — Story: instrucciones portables y medición responsable
Files: `core/agents/builder.md`, `core/skills/execute-plan/SKILL.md`, `core/skills/execute-plan/references/detalle.md`.
Dependencies: A1, A6 y A2; conservar contratos Git, Scope, tamaño y aceptación. Documentos en Scope no cuentan como archivos de producto. No mover rutas.
Acceptance:
- A3: Contrato y skill aclaran responsabilidades; check with `node --test tests/acceptance/builder-contract.test.mjs tests/kit-run/estado.test.mjs tests/contracts/coherence.test.mjs`; expect exit 0.
- A4: Evidencia y edición son portables; check with `node --test tests/review-plan/prueba-primero.test.mjs tests/context-size/sizes.test.mjs`; expect exit 0.
- A5: El protocolo cubre herramientas, niveles y costos; check with `git diff --check`; expect exit 0.
Condiciones: distinguir garantías, estado, repos y verificación; sin garantía bloquear. DONE depende de trabajo y evidencia, no de casillas; conservar continuidad. Evidenciar fallo previo sin confundirlo con éxito final; edición portable en Scope. Evaluación: aislamiento, oráculos, denominadores, límites y presupuesto; diferenciar resultados reales, estáticos y ausentes. A5 requiere también revisión manual.
TODO:
- [ ] Alinear contrato, skill y correspondencias con A3; probar estados y lanzadores sin garantías. Check: `node --test tests/acceptance/builder-contract.test.mjs tests/kit-run/estado.test.mjs tests/contracts/coherence.test.mjs`; expect exit 0.
- [ ] Aclarar A4 y agregar pruebas de fallo esperado e inesperado y portabilidad. Check: `node --test tests/review-plan/prueba-primero.test.mjs tests/context-size/sizes.test.mjs`; expect exit 0.
- [ ] Ampliar `docs/evaluaciones/constructor.md` con A5 sin ejecutar inferencia ni cambiar modelos. Check: `git diff --check`; expect exit 0 y revisión manual de A5.
Segment verification: `node --test tests/acceptance/builder-contract.test.mjs tests/kit-run/estado.test.mjs tests/contracts/coherence.test.mjs tests/review-plan/prueba-primero.test.mjs tests/context-size/sizes.test.mjs` — level 1; exit 0; covers A3, A4, A5 (≈1 min, estimación; A5 revisión manual adicional).
Handoff: un fallo previo esperado queda registrado y una evaluación futura declara modelo, herramientas y presupuesto.

## Evidence
La evidencia histórica y fingerprints de intentos anteriores constan en `changes/validar-contrato-builder/plan-anterior.md`; no acreditan el diseño nuevo.

A1 comprobación previa (no acredita A7):
$ node tests/kit-close/run.mjs
exit 0
`./verify --cambios` — Fingerprint: bda3590e0a48.

Ejecución segmento 1 — evidencia actual:
A1 — Check:
$ node tests/kit-close/run.mjs
exit 0

A7 — Check:
$ node tests/kit-run/run.mjs
exit 0

Segment verification (A1, A7):
$ node --test tests/kit-close/run.mjs tests/kit-run/run.mjs
exit 0

Puerta intermedia del plan:
$ node scripts/kit-check.mjs changes/validar-contrato-builder/plan.md --segment 1
exit 0

Intento de corrección explícito del tramo 1 — A1:
$ node tests/kit-close/run.mjs
exit 0

Intento de corrección explícito del tramo 1 — A7:
$ node tests/kit-run/run.mjs
exit 0

Verificación del tramo 1 (A1, A7):
$ node --test tests/kit-close/run.mjs tests/kit-run/run.mjs
exit 0

Puerta del tramo 1 tras actualizar Evidence:
$ node scripts/kit-check.mjs changes/validar-contrato-builder/plan.md --segment 1
exit 0

Corrección D-07 del tramo 1 (planner):
Antes del arreglo, las 4 pruebas nuevas de cierre y la del flujo real fallaron (comportamiento esperado).

A1 — Check:
$ node tests/kit-close/run.mjs
exit 0

A7 — Check:
$ node tests/kit-run/run.mjs
exit 0

Segment verification (A1, A7):
$ node --test tests/kit-close/run.mjs tests/kit-run/run.mjs
exit 0

Puerta del tramo:
$ node scripts/kit-check.mjs changes/validar-contrato-builder/plan.md --segment 1
exit 0

Verificación completa sin caché (40 pasos, 265 s):
$ TMPDIR=/tmp ./verify --sin-cache
exit 0
Fingerprint: 1ed7dd07278c

## Notes
Checkpoint D-07: `tools/check/cierre.mjs`, `tests/kit-close/run.mjs`, `tests/kit-run/run.mjs`. Resuelve las dos devoluciones sobre huella 48244a7b3451. `kit-scope`: 0 errores. Revisión del propio planner, sin revisor independiente. Menor: el comentario «Tramos: con `segment:`» quedó sobre `lineasDeSegmento` y no sobre `fuentesDe`. La CLI de A6 (tramo 2) ya existe en `runtime/kit-close.mjs`: comprobarlo antes de lanzar ese tramo.
Devuelto: defecto — tramo 1 — A7, segunda revisión del mismo árbol (huella 48244a7b3451, sin entrega nueva del builder): `tools/check/cierre.mjs` en modo ticket (1) bloquea el plan real por las filas 1 y 4 (`segments 2, 3 y 4`); (2) omite un pending de un tramo ya pasado; (3) acepta sin evidencia un A# que solo está en `## Acceptance` global. Sigue sin prueba del flujo real `ejecutarPuerta` con `kit-close`. Verificación del tramo: 62/62, exit 0; no cubre estos casos.
Devuelto: omision — tramo 1 — A7: `tests/kit-run/run.mjs` ejercita `ejecutarPuerta` con herramientas falsas, no el flujo real exigido. Además `pendientesCoverageActivos` no reconoce las ubicaciones futuras del propio plan `segments 2, 3 y 4`, y las bloquea como ambiguas; esto impide el caso previsto. `TMPDIR=/tmp ./verify --sin-cache`: VERIFY OK, huella 48244a7b3451, insuficiente para A7.
Devuelto: defecto — tramo 1 — `tools/check/cierre.mjs`, A7: el RegExp construido con `\s` y `\b` sin doble escape no detecta `segment 1` en la columna where; un pending activo sin A# queda omitido. Reproducido con Node. `runtime/kit-run.mjs` también cambia fuera de Files del tramo 1. `TMPDIR=/tmp ./verify --sin-cache`: VERIFY OK, huella 92bdc0caea7c; no prueba estos casos. No se aprueba el tramo.
Devuelto: defecto — tramo 1 — A7: `tools/run/puerta.mjs` aplica modo ticket a toda puerta segmentada y modifica el comportamiento predeterminado de los llamadores; `tests/kit-run/run.mjs` reemplaza la expectativa anterior. `tools/check/cierre.mjs` ignora todas las filas Coverage pending en ese modo, no solo las de tramos futuros. No se aprueba hasta preservar ambos controles. `TMPDIR=/tmp ./verify --sin-cache` pasó, Fingerprint: 6241f643bffe; no acredita A7.
PAUSED: la puerta del tramo 1 falla por preparación del plan: `kit-check` no reconoce A1 sin sección Acceptance, `kit-close` rechaza Coverage pending, evidencia no parseable y status approved. El builder pasó 54 pruebas; las casillas marcadas por la puerta se restauraron. Corregir el plan y la compatibilidad de cierre por tramo sin debilitar controles antes de reanudar.
Devuelto: defecto — tramo 1 — A1: `tools/check/cierre.mjs` acepta cualquier valor truthy en `modoPuertaTicket`, no solo el modo explícito válido; faltan pruebas de valores inválidos. Clase tarea. No relanzar automáticamente con la escalera histórica agotada.
La revisión previa devolvió A1 por `done` provisional y garantías no identificadas. Escalera agotada; división aprobada. Ver `identidad-ticket.md`. Intento explícito pausado por árbol con diffs previos fuera del plan; no modificó producto. Preservar esos diffs antes de reanudar.

Checkpoint segmento 1: `modoPuertaTicket` exige booleano; solo `true` activa la puerta explícita; sin modo, `undefined` o `false` el requisito predeterminado sigue exigiendo `done`. En modo puerta el cierre valida únicamente el tramo activo, estado y evidencia/A#, mientras Coverage pendiente global sigue bloqueando el cierre normal; `kit-scope` y `kit-check --segment` siguen corriendo en la puerta. Checks A1 y A7, segment verification 58/58 y `kit-check --segment 1` pasaron. Status done solo para el tramo 1; Coverage futuro pendiente no se declara cerrado. Segmentos 2–4 no ejecutados.

Corrección explícita del tramo 1: `tools/run/puerta.mjs` solo propaga `--modo-puerta-ticket` si el llamador lo solicita; `runtime/kit-run.mjs` vuelve a la selección predeterminada (la selección ticket corresponde al tramo 3). `tools/check/cierre.mjs` clasifica pending activo por A# o ubicación exacta en where, permite ubicación futura y bloquea ubicación ambigua. CLI real prueba --segment ausente, divergente y válido; `ejecutarPuerta` mantiene predeterminado y el modo explícito. Checks A1, A7, verificación de segmento y puerta pasaron. Tramos 2–4 no ejecutados.

Ejecución del segmento 1 actual:
A1 — Check:
$ node tests/kit-close/run.mjs
exit 0

A7 — Check:
$ node tests/kit-run/run.mjs
exit 0

Segment verification (A1, A7):
$ node --test tests/kit-close/run.mjs tests/kit-run/run.mjs
exit 0

Puerta intermedia del plan:
$ node scripts/kit-check.mjs changes/validar-contrato-builder/plan.md --segment 1
exit 0
