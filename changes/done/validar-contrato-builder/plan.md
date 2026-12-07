---
status: done
format: 2
cobertura: 1
branch: fix/validar-contrato-builder
base: main
repos: [.]
executor: builder
segment: 6
type: code
approved_hash: 035361ee8a5301da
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
| 1 | A1, A7: reglas y puerta de tramo | done | segment 1, commit 38bc17d |
| 1 | A6: interfaz de ticket | done | segment 2, cubierto por 38bc17d |
| 1 | A8: puerta en el primer intento | done | segment 3, commit c78e394 |
| 1 | A9: evidencia sin números del plan | done | segment 4, commit 3972f81 |
| 1 | A2: flujo de ticket | done | segment 5, commit 54355d4 |
| 1 | A3: contrato y skill | done | segment 6, commit de cierre |
| 2 | A3, A4: skill y evidencia | done | segment 6, commit de cierre |
| 3 | A4, A5: edición y evaluación de herramientas, niveles y costos | done | segment 6, commit de cierre |
| 4 | A1, A7: reglas y puerta de tramo | done | segment 1, commit 38bc17d |
| 4 | A6: interfaz de ticket | done | segment 2, cubierto por 38bc17d |
| 4 | A8: puerta en el primer intento | done | segment 3, commit c78e394 |
| 4 | A9: evidencia sin números del plan | done | segment 4, commit 3972f81 |
| 4 | A2: flujo de ticket | done | segment 5, commit 54355d4 |
| 4 | A3, A4, A5: instrucciones y medición | done | segment 6, commit de cierre |

## Exploration
D-01–D-06 recogen alcance y validación. Historial y evidencia: `changes/validar-contrato-builder/plan-anterior.md`; el diff previo no está aprobado. `runtime/kit-run.mjs` escribe done provisional antes de la puerta: un corte puede dejar falso éxito. El prompt no identifica el lanzador. `runtime/kit-escalera.mjs` también llama la puerta y conserva su contrato. `evals/builder/` no permite A/B válido.

Superficie: Cambia: `runtime/kit-close.mjs`, `tools/check/cierre.mjs`, `runtime/kit-run.mjs`, `tools/run/puerta.mjs`, `tools/run/prompts.mjs`, `core/agents/builder.md`, `core/skills/execute-plan/SKILL.md`, `core/skills/execute-plan/references/detalle.md`, `docs/evaluaciones/constructor.md`. Puede cambiar: `core/contracts/scope.md`, `core/contracts/states.md`, `core/skills/plan-change/references/template.md`, `core/skills/plan-change/references/ticket.md`, `docs/como-funciona.md`, `docs/kit-run.md`, pruebas y comprobadores de Scope. No tocar: `models.json`, tarifas, adaptadores, `runtime/kit-escalera.mjs` ni banco de evaluación; si otro archivo es necesario, pedir ampliación. No mover rutas: `tests/contracts/coherence.test.mjs` y `tests/context-size/sizes.test.mjs` las referencian.

## Evaluation
Un modo explícito de validación en memoria para la puerta del ticket evita escribir estado falso y mantiene el comportamiento por defecto de `kit-close`; cuesta más que un cambio temporal de estado, pero reduce el riesgo ante cortes. No hay UI, producción ni medición pagada. El diseño técnico no convierte el modo de comprobación en una barrera de seguridad.

## Decisions already taken
- D-01, D-02, D-03, D-04, D-05, D-06, D-07, D-08, D-09, D-10, D-11, D-12, D-13, D-14, D-15, D-16, D-17
- Executor: planner solo en el tramo 1 (D-07); builder desde el tramo 3: cambio de alto riesgo con checks explícitos. El planner cierra el tramo 4 por pedido de la persona (D-13).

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
La puerta por tramo valida trabajo, evidencia, estado, Scope y aceptación del tramo sin rechazar Coverage futuro; nunca cierra el plan. Cierre completo sigue rechazando pending. Un pending identificado solo por `segment 1` o `tramo 1` en where bloquea el tramo 1; probar también pending futuro y sin ubicación inequívoca (este último bloquea). La CLI rechaza un `--segment` distinto al del plan o ausente; probar ambos casos y el flujo real con `kit-close` y `ejecutarPuerta`, no solo funciones aisladas. La puerta expone modo explícito y conserva el predeterminado; su selección por el llamador ticket y la eliminación de `done` provisional quedan para el segmento 5. Revertir únicamente el cambio no aprobado de selección en `runtime/kit-run.mjs`.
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

### Segment 3 — Story: la puerta ticket sirve en el primer intento
Files: `tools/check/cierre.mjs`, `runtime/kit-close.mjs`.
Dependencies: A1, A6 y A7; el modo predeterminado no cambia. No mover rutas.
Acceptance:
- A8: La puerta ticket valida un primer intento con la evidencia del ticket; check with `node --test tests/kit-close/run.mjs tests/kit-run/run.mjs`; expect exit 0.
Condiciones: sin `state.json` ni registros, el modo ticket no cuenta casillas y sigue exigiendo hechos los tramos anteriores; lee como evidencia, además del plan, `tickets/evidencia-<n>.md` (n = `segment`, o 1). Probar con `ejecutarPuerta` real y un plan sin casillas marcadas ni evidencia propia; sin evidencia del A# debe fallar.
TODO:
- [ ] Aplicar A8 con casos positivos y negativos, incluido el flujo real. Check: `node --test tests/kit-close/run.mjs tests/kit-run/run.mjs`; expect exit 0.
Segment verification: `node --test tests/kit-close/run.mjs tests/kit-run/run.mjs` — level 1; exit 0; covers A8 (≈1 min, medido en el tramo 1).
Handoff: la puerta ticket aprueba un primer intento correcto sin que nadie escriba en el plan.

### Segment 4 — Story: la evidencia del ticket se reconoce sin números del plan
Files: `tools/check/cierre.mjs`, `core/skills/execute-plan/references/detalle.md`.
Dependencies: A8; el modo predeterminado no cambia. No mover rutas.
Acceptance:
- A9: La puerta ticket reconoce la evidencia por el comando del criterio; check with `node --test tests/kit-close/run.mjs tests/kit-run/run.mjs tests/acceptance/builder-contract.test.mjs tests/contracts/coherence.test.mjs`; expect exit 0.
Condiciones: en modo ticket, un A# que declara `check with` solo queda cubierto por un bloque con ese comando exacto y `exit 0`, sin etiqueta o con la de su propio A# (una etiqueta ajena no cubre); sin comando declarado, sigue la etiqueta. `core/skills/execute-plan/references/detalle.md` (modo ticket) define el formato: bloques sin etiqueta, `$ <comando>` tal como lo escribe el ticket, `exit N` y línea en blanco entre bloques. Probar con `ejecutarPuerta` real un tramo cuyo criterio no sea A1 y evidencia sin etiquetas; fallar con otro comando, `exit 1`, sin `exit` o con la etiqueta correcta y comando distinto.
TODO:
- [ ] Aplicar A9 con casos positivos y negativos y documentar el formato. Check: `node --test tests/kit-close/run.mjs tests/kit-run/run.mjs tests/acceptance/builder-contract.test.mjs tests/contracts/coherence.test.mjs`; expect exit 0.
Segment verification: `node --test tests/kit-close/run.mjs tests/kit-run/run.mjs tests/acceptance/builder-contract.test.mjs tests/contracts/coherence.test.mjs` — level 1; exit 0; covers A9 (≈1 min, estimación).
Handoff: un builder que solo ve el ticket puede dejar evidencia que la puerta acepta.

### Segment 5 — Story: kit run entrega garantías y cierra sin falso éxito
Files: `runtime/kit-run.mjs`, `tools/run/puerta.mjs`, `tools/run/prompts.mjs`, `runtime/kit-close.mjs`.
Dependencies: A1, A6, A8 y A9; el llamador de escalera y planes sin ticket conservan el modo predeterminado. No mover rutas.
Acceptance:
- A2: El flujo ticket transmite garantías y no deja falso éxito; check with `node --test tests/kit-run/ticket.test.mjs tests/kit-run/preflight.test.mjs tests/kit-run/lanzador.test.mjs tests/kit-run/evidencia.test.mjs`; expect exit 0.
Condiciones: `kit run` no escribe `done` antes de APPROVED (quitar la escritura provisional y su restauración) y usa el modo ticket solo con ticket. Prompt identifica `kit run`, garantías reales y sin ruta del plan. El revisor recibe la ruta de `tickets/evidencia-<n>.md`. Un plan con tickets y sin `segment:` sigue funcionando como tramo 1. Builder simulado no lee ni escribe el plan y deja evidencia sin etiquetas solo en `tickets/`. Preservar planes sin ticket: su builder simulado pone `done`, como el real.
En `tests/kit-run/ticket.test.mjs` se autoriza corregir el escenario: plan sin casilla marcada ni evidencia propia, evidencia escrita por el builder en `tickets/`, `done` puesto por el builder solo sin ticket y línea de prompt actualizada; conservar cada aserción sobre el comportamiento.
TODO:
- [ ] Usar el modo ticket en `runtime/kit-run.mjs` sin escritura provisional y probar éxito, fallo de puerta, relanzamiento y corte antes de aprobación. Check: `node --test tests/kit-run/ticket.test.mjs tests/kit-run/lanzador.test.mjs`; expect exit 0.
- [ ] Admitir en `tools/run/puerta.mjs` y `runtime/kit-close.mjs` un plan con tickets sin `segment:`, con casos positivos y negativos. Check: `node --test tests/kit-close/run.mjs tests/kit-run/run.mjs`; expect exit 0.
- [ ] Comunicar garantías y evidencia en `tools/run/prompts.mjs`, comprobando prompts de builder y revisor con y sin ticket. Check: `node --test tests/kit-run/ticket.test.mjs tests/kit-run/preflight.test.mjs`; expect exit 0.
Segment verification: `node --test tests/kit-close/run.mjs tests/kit-run/run.mjs tests/kit-run/ticket.test.mjs tests/kit-run/preflight.test.mjs tests/kit-run/lanzador.test.mjs tests/kit-run/evidencia.test.mjs tests/kit-run/estado.test.mjs` — level 1; exit 0; covers A2 (≈2 min, estimación).
Handoff: el ticket termina sin leer el plan; un corte antes de aprobación nunca deja estado final done.

### Segment 6 — Story: instrucciones portables y medición responsable
Files: `core/agents/builder.md`, `core/skills/execute-plan/SKILL.md`, `core/skills/execute-plan/references/detalle.md`.
Documentos y pruebas: `core/skills/plan-change/references/ticket.md`, `docs/evaluaciones/constructor.md`, `tests/builder-contract.mjs`.
Dependencies: A1, A6, A8, A9 y A2; conservar contratos Git, Scope, tamaño y aceptación. No mover rutas.
Acceptance:
- A3: Contrato y skill aclaran responsabilidades; check with `node --test tests/acceptance/builder-contract.test.mjs tests/kit-run/estado.test.mjs tests/contracts/coherence.test.mjs`; expect exit 0.
- A4: Evidencia y edición son portables; check with `node --test tests/acceptance/builder-contract.test.mjs tests/review-plan/prueba-primero.test.mjs tests/context-size/sizes.test.mjs`; expect exit 0.
- A5: El protocolo cubre herramientas, niveles y costos; check with `node --test tests/acceptance/builder-contract.test.mjs`; expect exit 0; revisión manual.
Condiciones A3: en modo ticket `core/skills/execute-plan/references/detalle.md` declara que prevalece sobre las reglas que exigen leer o escribir el plan (estado, `status: in progress`, `kit-nota`, registro de decisiones, Evidence y Notes del plan): en modo ticket nunca se leen ni escriben, y evidencia y notas van en `tickets/`. Bloquear solo si el lanzador no garantiza aprobación y verificación; `kit-nota`, decisiones, Evidence y Notes del plan no requieren garantía (D-17). Sin continuidad, el builder deja `status: done` al completar el tramo activo aunque queden tramos; con continuidad no cambia. `core/skills/plan-change/references/ticket.md` exige copiar literalmente el comando de cada criterio.
Condiciones A4: si la línea declara `Falla antes`, el builder corre ese comando antes de cambiar y lo registra en Notes, nunca en Evidence; si pasa y Notes no registra un fallo previo de ese comando, devuelve `blocked`, `AMBIGUOUS`; con ese registro (relanzamiento o reanudación) continúa. En modo ticket las notas son `tickets/notes.md` (D-17). La edición de archivos no nombra una herramienta concreta.
Condiciones A5: vocabulario `done`/`blocked` vigente, tablas bien formadas, herramientas (Claude Code, Codex, Pi), niveles, costos, denominadores, límites y presupuesto; distinguir resultados reales, estáticos y ausentes. Sin ejecutar inferencia ni cambiar modelos. El registro por intento y su tabla incluyen la herramienta; no queda `no_intentado` (D-17).
Tamaño: `builder.md` más `SKILL.md` miden 5116 de 5120 bytes; el detalle va a `detalle.md` y las frases que exigen las pruebas se conservan.
Pruebas: las comprobaciones actuales ya pasan sin cambios; cada condición nueva lleva en `tests/builder-contract.mjs` una aserción que falla antes del cambio. Son comprobaciones de texto: no miden la conducta de un modelo.
TODO:
- [ ] Aplicar las condiciones A3, con sus aserciones fallando antes. Check: `node --test tests/acceptance/builder-contract.test.mjs tests/kit-run/estado.test.mjs tests/contracts/coherence.test.mjs`; expect exit 0.
- [ ] Aplicar las condiciones A4, con sus aserciones fallando antes. Check: `node --test tests/acceptance/builder-contract.test.mjs tests/review-plan/prueba-primero.test.mjs tests/context-size/sizes.test.mjs`; expect exit 0.
- [ ] Aplicar las condiciones A5, con sus aserciones fallando antes. Check: `node --test tests/acceptance/builder-contract.test.mjs`; expect exit 0.
Segment verification: `node --test tests/acceptance/builder-contract.test.mjs tests/kit-run/estado.test.mjs tests/contracts/coherence.test.mjs tests/review-plan/prueba-primero.test.mjs tests/context-size/sizes.test.mjs` — level 1; exit 0; covers A3, A4, A5 (≈1 min, estimación; A5 revisión manual adicional).
Handoff: es el último tramo; después, `verify` completo y cierre del cambio.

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

A6 (tramo 2, sin cambios de código propios):
$ node tests/kit-close/run.mjs
exit 0

Ejecución del segmento 3 (A8):

A8 — Check:
$ node --test tests/kit-close/run.mjs tests/kit-run/run.mjs
exit 0

Segment verification (A8):
$ node --test tests/kit-close/run.mjs tests/kit-run/run.mjs
exit 0

`TMPDIR=/tmp ./verify --cambios` (incremental, no es la verificación final) — Fingerprint: 79d9cc3d9507.

Ejecución del segmento 3 — corrida 2 (A8, tras la devolución de evidencia):

A8 — Check:
$ node --test tests/kit-close/run.mjs tests/kit-run/run.mjs
exit 0

A1 — Check:
$ node tests/kit-close/run.mjs
exit 0

A7 — Check:
$ node tests/kit-run/run.mjs
exit 0

Segment verification (A8):
$ node --test tests/kit-close/run.mjs tests/kit-run/run.mjs
exit 0

Revisión del tramo 3 (planner):
$ TMPDIR=/tmp ./verify --sin-cache
exit 0
Fingerprint: 79d9cc3d9507

Ejecución segmento 4 — evidencia actual (A9):
A9 — Check:
$ node --test tests/kit-close/run.mjs tests/kit-run/run.mjs tests/acceptance/builder-contract.test.mjs tests/contracts/coherence.test.mjs
exit 0

Segment verification (A9):
$ node --test tests/kit-close/run.mjs tests/kit-run/run.mjs tests/acceptance/builder-contract.test.mjs tests/contracts/coherence.test.mjs
exit 0

Puerta intermedia del plan:
$ node scripts/kit-check.mjs changes/validar-contrato-builder/plan.md --segment 4
exit 0

`TMPDIR=/tmp ./verify --cambios` — Fingerprint: 8ee009dca289.

Revisión del tramo 4 tras D-13 (planner):
$ node --test tests/kit-close/run.mjs tests/kit-run/run.mjs tests/acceptance/builder-contract.test.mjs tests/contracts/coherence.test.mjs
exit 0

$ TMPDIR=/tmp ./verify --sin-cache
exit 0
Fingerprint: e38b5057aecc

Ejecución segmento 5 — evidencia actual (A2 y checks de los TODO):
$ node --test tests/kit-run/ticket.test.mjs tests/kit-run/lanzador.test.mjs
exit 0

$ node --test tests/kit-close/run.mjs tests/kit-run/run.mjs
exit 0

$ node --test tests/kit-run/ticket.test.mjs tests/kit-run/preflight.test.mjs
exit 0

A2 — Check:
$ node --test tests/kit-run/ticket.test.mjs tests/kit-run/preflight.test.mjs tests/kit-run/lanzador.test.mjs tests/kit-run/evidencia.test.mjs
exit 0

Segment verification (segmento 5):
$ node --test tests/kit-close/run.mjs tests/kit-run/run.mjs tests/kit-run/ticket.test.mjs tests/kit-run/preflight.test.mjs tests/kit-run/lanzador.test.mjs tests/kit-run/evidencia.test.mjs tests/kit-run/estado.test.mjs
exit 0

`TMPDIR=/tmp ./verify --cambios` — VERIFY OK, sin fallos.

`TMPDIR=/tmp ./verify --sin-cache` — VERIFY OK, 40 pasos corridos, Fingerprint: 2cd2d2f4b184.

Segmento 5 (builder, relanzamiento), A2 — Check:
$ node --test tests/kit-run/ticket.test.mjs tests/kit-run/preflight.test.mjs tests/kit-run/lanzador.test.mjs tests/kit-run/evidencia.test.mjs
exit 0 (45 pruebas)

Segment verification (segmento 5):
$ node --test tests/kit-close/run.mjs tests/kit-run/run.mjs tests/kit-run/ticket.test.mjs tests/kit-run/preflight.test.mjs tests/kit-run/lanzador.test.mjs tests/kit-run/evidencia.test.mjs tests/kit-run/estado.test.mjs
exit 0 (148 pruebas)

`TMPDIR=/tmp ./verify --sin-cache` (verificación final, relanzamiento) — VERIFY OK, 40 pasos corridos, Fingerprint: 568069c0534b.

Revisión del tramo 5 (planner):
$ node --test tests/kit-close/run.mjs tests/kit-run/run.mjs tests/kit-run/ticket.test.mjs tests/kit-run/preflight.test.mjs tests/kit-run/lanzador.test.mjs tests/kit-run/evidencia.test.mjs tests/kit-run/estado.test.mjs
exit 0
Fingerprint con `verify` completo: 568069c0534b

Ejecución segmento 6 (builder) — evidencia actual (A3, A4, A5):

A3 — Check:
$ node --test tests/acceptance/builder-contract.test.mjs tests/kit-run/estado.test.mjs tests/contracts/coherence.test.mjs
exit 0

A4 — Check:
$ node --test tests/acceptance/builder-contract.test.mjs tests/review-plan/prueba-primero.test.mjs tests/context-size/sizes.test.mjs
exit 0

A5 — Check:
$ node --test tests/acceptance/builder-contract.test.mjs
exit 0

Segment verification (segmento 6):
$ node --test tests/acceptance/builder-contract.test.mjs tests/kit-run/estado.test.mjs tests/contracts/coherence.test.mjs tests/review-plan/prueba-primero.test.mjs tests/context-size/sizes.test.mjs
exit 0 (22 pruebas, 22 pasan)

`TMPDIR=/tmp ./verify --sin-cache` (verificación final) — VERIFY OK, 40 pasos corridos, Fingerprint: b28262d2ad2b.

Relanzamiento segmento 6 (builder), tras la devolución del revisor (A3, A4, A5):
$ node tests/builder-contract.mjs
exit 0 (17 condiciones del tramo 6; antes del cambio, exit 1 con las 6 aserciones nuevas fallando)

A3 — Check:
$ node --test tests/acceptance/builder-contract.test.mjs tests/kit-run/estado.test.mjs tests/contracts/coherence.test.mjs
exit 0

A4 — Check:
$ node --test tests/acceptance/builder-contract.test.mjs tests/review-plan/prueba-primero.test.mjs tests/context-size/sizes.test.mjs
exit 0

A5 — Check:
$ node --test tests/acceptance/builder-contract.test.mjs
exit 0

Segment verification (segmento 6):
$ node --test tests/acceptance/builder-contract.test.mjs tests/kit-run/estado.test.mjs tests/contracts/coherence.test.mjs tests/review-plan/prueba-primero.test.mjs tests/context-size/sizes.test.mjs
exit 0 (22 pruebas, 22 pasan)

`TMPDIR=/tmp ./verify --sin-cache` (verificación final, relanzamiento) — VERIFY OK, 40 pasos corridos, Fingerprint: b121b338928a.

Revisión del tramo 6 (planner):
$ node --test tests/acceptance/builder-contract.test.mjs tests/kit-run/estado.test.mjs tests/contracts/coherence.test.mjs tests/review-plan/prueba-primero.test.mjs tests/context-size/sizes.test.mjs
exit 0
Fingerprint con `verify` completo: b121b338928a

## Notes
Cierre: evidencia aprobada por la persona. El fallo de `kit-close` con filas `pending` en planes sin ticket (ya en `main`) no se anotó en `TODO.md`: faltó pedido explícito.
APPROVED — tramo 6 — A3, A4 y A5 con D-17: 22/22, 17 condiciones de texto, `kit-check` sin fallos, `kit-scope` sin errores, ninguna línea de prueba previa eliminada; A5 revisado a mano. Límite: comprobaciones de texto; ningún modelo real ejecutó las instrucciones nuevas.
Relanzamiento segmento 6 (builder, D-17): en `tests/builder-contract.mjs` se reescribieron solo las aserciones del tramo 6 (A3: prevalencia del modo ticket y garantía del prompt de kit run; A4: Falla antes con registro previo; A5: herramienta, `no_intentado` y `note`); antes del cambio salieron 6 fallos. `core/skills/execute-plan/references/detalle.md`: viñeta de modo ticket (prevalece sobre leer o escribir plan, kit-nota, decisiones, Evidence y Notes; bloquea ENV solo sin garantía de aprobación y verificación), línea de garantía de la sección y `Falla antes` (AMBIGUOUS solo sin registro previo de fallo; `tickets/notes.md` en modo ticket). `docs/evaluaciones/constructor.md`: herramienta en el protocolo y en la tabla (11 columnas), `no_intentado` sustituido por «lo no intentado en `note`». `core/skills/execute-plan/SKILL.md` sin cambios: sus líneas de estado y kit-nota están fijadas literalmente por `coherence` y `core/contracts/`; la prevalencia la fija `detalle.md` y la línea 8 remite allí. Tamaño: builder.md más SKILL.md 5112 de 5120 bytes. Sin decisiones nuevas (D-17 cubre el tramo). Modo ticket no aplica a esta corrida (plan).
PAUSED — tramo 6 — falta decisión. Checks 22/22, `verify` b28262d2ad2b, sin líneas de prueba eliminadas. (1) A3, `core/skills/execute-plan/references/detalle.md`, modo ticket: «Without an explicit launcher guarantee for those steps» incluye `kit-nota`, decisiones, Evidence y Notes, que ni `kit run` garantiza; un builder literal devolvería `blocked`. (2) Condición A4 (D-16): en un relanzamiento, `Falla antes` pasa con el trabajo previo y bloquearía. (3) A5, `docs/evaluaciones/constructor.md`: el registro no tiene columna de herramienta y queda `no_intentado`.
Checkpoint segmento 6 (builder, A3–A5): antes del cambio, `node tests/builder-contract.mjs` salió con exit 1: las 12 condiciones nuevas (aserciones añadidas en `tests/builder-contract.mjs`, bloque «Tramo 6») estaban sin cumplir y el deepEqual listó las etiquetas. Tras el cambio: exit 0, «ok A3-A5: 12 condiciones del tramo 6 verificadas»; ninguna aserción existente se borró ni se debilitó. Archivos cambiados: `core/skills/execute-plan/SKILL.md` (línea de lectura de detalle: «Input: plan.» y «Read detail.» quitados, añadido «a `Falla antes` line»; 5116 → 5112 bytes con builder.md, que no cambió), `core/skills/execute-plan/references/detalle.md` (precedencia del modo ticket sobre leer/escribir el plan; status done al completar el tramo activo sin continuidad; `Falla antes` en Notes, `blocked` `AMBIGUOUS` si pasa; edición sin nombrar herramienta), `core/skills/plan-change/references/ticket.md` (copiar literalmente el comando de cada criterio), `docs/evaluaciones/constructor.md` (sección «Herramientas, niveles y costos»; vocabulario `done`/`blocked`; separadores de tablas corregidos a 5 y 10 columnas). Sin decisiones nuevas: aplica D-16. `kit-check --segment 6`: exit 3 solo por A5 (criterio «revisión manual», no automatizable); A3 y A4 pasan; la revisión manual de A5 queda para el planner. Huella de `verify`: b28262d2ad2b.
Revisión previa del tramo 6: base 22/22 sin cambios. Fuera de alcance y ya en `main`: sin ticket, `kit-close` rechaza DONE mientras Coverage tenga filas `pending`, aunque sean de tramos futuros; anotar en `TODO.md` al cerrar.
APPROVED — tramo 5 — A2: 148/148, `kit-check --segment 5` pasa, `kit-scope` sin errores, ninguna aserción eliminada; sin la ruta de evidencia falla la prueba nueva. Probado solo con builder y revisor simulados. Menores aceptados: el prompt del revisor afirma que la puerta ya ejecutó los comandos aunque resulte no verificable; sin ticket, un corte puede dejar el `done` del builder, como en `main`.
Devuelto: defecto — tramo 5 — `tests/kit-run/ticket.test.mjs`, A2: se borraron cuatro aserciones del prompt de ticket (`kit run` gates approval, uses repo root, owns status, others guarantee none) que siguen siendo ciertas; D-14 no lo autoriza. Menor: ninguna prueba comprueba que kit run entregue al revisor la ruta de la evidencia. Resto: A2 pasa, `kit-scope` sin errores, flujo simulado con y sin `segment:` termina en done.
Ensayo del tramo 5 en una copia: `run.mjs` (70 casos), preflight, lanzador, evidencia y estado pasan; fallan dos casos de `ticket.test.mjs` por su escenario (casilla ya marcada con `approved`; builder falso sin `done` en el plan sin ticket). Plan con tickets sin `segment:` falla la puerta. Fuera de alcance: sin ticket, el `done` que pone el propio builder puede quedar tras un corte, igual que en `main`. Para el tramo 6: documentar en `core/skills/plan-change/references/ticket.md` que el ticket copia literalmente cada comando de criterio.

Segmento 5 (builder): antes del cambio, las pruebas nuevas fallaron como se esperaba (plan con tickets sin segment, sin evidencia, corte durante la puerta con done provisional, prompts, puerta sin tramo). El fixture detectaba el modo ticket con «Execute ticket», texto que también trae el contrato del builder; ahora usa la línea exacta del ticket. Los casos de corte del builder por tope y revisor PAUSED ya pasaban antes: son guardas de no regresión. Se añadió D-15. Quitar la escritura provisional `done` deja la puerta con el status tal como estaba; el `done` sin ticket lo pone el builder y kit-close lo comprueba.
APPROVED — tramo 4 — A9 con D-13: segmento 89/89, `kit-check --segment 4` pasa, `kit-scope` sin errores, ninguna línea de prueba eliminada. Menores aceptados (D-13): `exit 0` anterior o del plan sigue contando. Para el tramo 5: el ticket debe copiar literalmente cada comando de criterio del plan; el revisor no recibe `tickets/evidencia-<n>.md` en `git diff HEAD`; `tests/kit-run/ticket.test.mjs` trae casilla y evidencia ya escritas en el plan.
PAUSED — tramo 4 — falta decisión. A9 dice «tenga o no etiqueta», pero D-12 rechaza la etiqueta de otro A# (una prueba de A8 lo fija): un builder que numere como el ticket (A1 en un criterio A2) es rechazado. Menores: una corrida posterior con `exit 1` del mismo comando no anula un `exit 0` anterior, y un `exit 0` sin etiqueta del plan cubre aunque el ticket falle o esté vacío. Simulación: la puerta ejecuta los comandos con `kit-check` y rechaza evidencia falsa. Segmento 89/89 según el builder; verificado de nuevo por el planner; `verify` completo sin correr.
Simulación del tramo de `kit run` (copia del kit, builder y revisor falsos): con evidencia etiquetada con el A# del plan, pasa y termina `done`; sin etiqueta, o con la numeración del ticket (A1) en un criterio A2, la puerta rechaza trabajo correcto. Pendiente para ese tramo: `tickets/evidencia-<n>.md` sin seguimiento no entra en `git diff HEAD` del revisor (no probado con un revisor real).
APPROVED — tramo 3 — A8 cumplido: reproducción de la devolución sale con 1; segmento 75/75; `kit-check --segment 3` pasa; `kit-scope` sin errores. D-10 también aplica al modo predeterminado, solo para bloques que cruzaban fuentes (queda más estricto).
Revisar antes del tramo 4: ninguna instrucción define el formato de `tickets/evidencia-<n>.md` (la puerta exige etiqueta `A#`, `$ <comando>` y `exit N`). El resumen de `kit-escalera` listó como pendientes los TODO de tramos ya cerrados.
Checkpoint segmento 3, corrida 2 (builder): defecto de evidencia corregido en `tools/check/cierre.mjs`: cada fuente (plan, `tramo-N.md` y `tickets/evidencia-<n>.md`) se parsea por separado, de modo que un bloque `$` abierto no absorbe líneas de otra fuente. Pruebas nuevas antes del arreglo: 3 casos en `tests/kit-close/run.mjs` (bloque del plan con `exit 0` sin línea en blanco, bloque de tramo y ticket «A1: pendiente») y 1 caso de flujo real en `tests/kit-run/run.mjs` (`ejecutarPuerta` modo ticket); con el código anterior fallaron (código 0 esperado 1), y con el arreglo pasan. Archivos cambiados en esta corrida: `tools/check/cierre.mjs`, `tests/kit-close/run.mjs`, `tests/kit-run/run.mjs`, `changes/validar-contrato-builder/decisions.md` (D-10) y `plan.md` (status, Evidence, Notes). Sin cambios en `runtime/kit-run.mjs`, `tools/run/puerta.mjs`, modelos ni en el modo predeterminado de pruebas existentes (no debilitadas). Nota: el arreglo también cambia el modo predeterminado en un caso de borde (un bloque abierto que cruza fuentes ya no absorbe la evidencia de otra); las pruebas existentes pasan. Check A1 (`node tests/kit-close/run.mjs`), A7 (`node tests/kit-run/run.mjs`) y segment verification: exit 0, 75/75. `git diff --check` sobre los archivos editados: exit 0. Segmentos 4 y 5 sin ejecutar; el plan sigue en progreso.
Devuelto: defecto — tramo 3 — A8: `tools/check/cierre.mjs` une la Evidence del plan y la del ticket sin separador; si la del plan no termina en línea en blanco, un A# solo nombrado en el ticket, o con corrida sin `exit`, queda cubierto por el `exit 0` anterior (puerta aprueba sin evidencia).
Checkpoint segmento 3 (A8, builder): archivos cambiados `tools/check/cierre.mjs` (modo ticket: sin state.json cuenta tramos anteriores como no hechos, no cuenta casillas, lee la evidencia del ticket y da error si no hay evidencia), `runtime/kit-close.mjs` (lee `tickets/evidencia-<n>.md` solo en modo ticket), `tests/kit-close/run.mjs` (bloque A8: positivos, negativos, CLI) y `tests/kit-run/run.mjs` (caso de puerta real en el primer intento, sin state.json, con y sin evidencia de A1). Sin cambios en `runtime/kit-run.mjs`, `tools/run/puerta.mjs` ni modelos. Decisión D-09 en decisions.md. Check y verificación del segmento: exit 0, 72 pruebas. `./verify --cambios` con TMPDIR=/tmp: VERIFY OK (huella e261b554f1f6, no es la verificación final). Segmentos 4 y 5 sin ejecutar.
Tramo 2 cerrado sin corrida del builder: la CLI de A6 ya estaba en 38bc17d. Probado además: estados `in progress`, `partial` y `draft` salen con 1; argumentos inválidos con 2; ningún caso escribe.
Plan incompleto detectado al preparar el tramo 3 (la revisión del tramo 1 no lo vio; su prueba real creaba `state.json` a mano): en el primer intento no existe `state.json` y la puerta ticket exige casillas que nadie marca; `kit-close` no lee `tickets/evidencia-<n>.md`. `tests/kit-run/ticket.test.mjs` lo oculta con casilla y evidencia ya escritas en el plan.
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

Checkpoint segmento 4 (A9, builder): archivos cambiados `tools/check/cierre.mjs` (modo ticket: un criterio con `check with \`<cmd>\`` solo queda cubierto por un bloque con ese comando exacto y exit 0, sin etiqueta o con la de su propio A#; una etiqueta de otro A# no cubre; `check with` sin comando entre acentos graves falla; sin marca, la etiqueta basta como antes), `tests/kit-close/run.mjs` (bloque A9: positivos, negativos por otro comando, subcadena, exit 1, sin exit, exit de otro bloque, exit de otra fuente, etiqueta ajena, modo predeterminado), `tests/kit-run/run.mjs` (caso real de `ejecutarPuerta` con criterio A2 y evidencia sin etiqueta), `core/skills/execute-plan/references/detalle.md` (formato de evidencia del ticket) y `changes/validar-contrato-builder/decisions.md` (D-12). Antes del arreglo, las pruebas nuevas fallaron: 7 de tests/kit-close y el caso real de tests/kit-run (A2 sin corrida). Tras el arreglo: kit-close 86/86, kit-run 70 casos, segmento 89 pruebas exit 0; `git diff --check` exit 0; `kit-check --segment 4` exit 0. kit-scope: 0 errores, 1 no verificable por falta de versión previa del plan en la base (no es del código). Pendiente conocido, fuera de A9 y sin cambiar: la casilla de paso (`Check:`) se compara por subcadena en `cierre.mjs`; no se tocó. Segmentos 5 y 6 sin ejecutar; el plan sigue en progreso.

Relanzamiento del segmento 5 (builder, D-14): se restauraron en `tests/kit-run/ticket.test.mjs` las cuatro aserciones del prompt de ticket (`` `kit run` gates approval ``, `uses repo root`, `owns status`, `others guarantee none`) con sus mensajes originales, y el mensaje de la aserción de la línea de ejecución. Se conservaron las aserciones nuevas («it gates approval», «owns the plan status»). Revisión de las demás diferencias de pruebas: `tests/kit-close/run.mjs` y `tests/kit-run/run.mjs` solo añaden casos; en `ticket.test.mjs` la única reescritura de aserción es `estadoPlan` movido a `estadoDe`, equivalente. Nuevo: el revisor falso guarda por stdin el prompt que recibe (`TK_LOG_REVISOR`) y dos pruebas por el flujo real de `kit run`: con ticket el revisor recibe `Ticket evidence: changes/prueba/tickets/evidencia-1.md`; sin ticket no recibe evidencia. Comprobación de fallo: sin pasar la ruta (`evidenciaRel = undefined` temporal en `runtime/kit-run.mjs`) la prueba con ticket falla; `runtime/kit-run.mjs` se restauró byte a byte desde copia previa (`cmp`). Sin decisiones nuevas; cita D-14. Pruebas de entorno: la primera versión colisionó con el log del builder (`<nombre>.log`); se renombró a `stdin-revisor-*.jsonl`.
