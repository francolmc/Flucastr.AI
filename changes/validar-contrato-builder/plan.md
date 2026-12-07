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
approved_hash: 2818db76a2f6afd3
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
| 1 | A1: reglas de cierre | in segment | segment 1 |
| 1 | A6, A2, A3: interfaz y flujo de ticket | pending | segments 2, 3 y 4 |
| 2 | A3, A4: skill y evidencia | pending | segment 4 |
| 3 | A4, A5: edición y evaluación de herramientas, niveles y costos | pending | segment 4 |
| 4 | A1: reglas de cierre | in segment | segment 1 |
| 4 | A6, A2, A3, A4, A5: interfaz, flujo y medición | pending | segments 2, 3 y 4 |

## Exploration
D-01–D-06 recogen alcance y validación. Inspección independiente: contradicciones entre contrato, modo ticket, cierre, evidencia de fallo previo y nombre de editor. El historial y evidencia previos están en `changes/validar-contrato-builder/plan-anterior.md`: hubo dos intentos y revisiones sucesivas; el árbol conserva un diff no aprobado y debe revisarse, no presumirse correcto.

Hallazgo: `runtime/kit-run.mjs` llama a la puerta antes de dejar estado final; `tools/run/puerta.mjs` llama a `runtime/kit-close.mjs`, que usa `tools/check/cierre.mjs` y exige `done` con retorno DONE. El intento previo escribe `done` provisional: un corte puede dejar éxito falso y afecta también planes sin ticket. Además `tools/run/prompts.mjs` no identifica el lanzador en el prompt. La prueba anterior usaba builder simulado que abría el plan. `runtime/kit-escalera.mjs` también llama la puerta y debe conservar su contrato predeterminado. El banco de `evals/builder/` no da evidencia A/B válida; no se miden modelos en este cambio.

Superficie: Cambia: `runtime/kit-close.mjs`, `tools/check/cierre.mjs`, `runtime/kit-run.mjs`, `tools/run/puerta.mjs`, `tools/run/prompts.mjs`, `core/agents/builder.md`, `core/skills/execute-plan/SKILL.md`, `core/skills/execute-plan/references/detalle.md`, `docs/evaluaciones/constructor.md`. Puede cambiar: `core/contracts/scope.md`, `core/contracts/states.md`, `core/skills/plan-change/references/template.md`, `core/skills/plan-change/references/ticket.md`, `docs/como-funciona.md`, `docs/kit-run.md`, pruebas y comprobadores de Scope. No tocar: `models.json`, tarifas, adaptadores, `runtime/kit-escalera.mjs` ni banco de evaluación; si otro archivo es necesario, pedir ampliación. No mover rutas: `tests/contracts/coherence.test.mjs` y `tests/context-size/sizes.test.mjs` las referencian.

## Evaluation
Un modo explícito de validación en memoria para la puerta del ticket evita escribir estado falso y mantiene el comportamiento por defecto de `kit-close`; cuesta más que un cambio temporal de estado, pero reduce el riesgo ante cortes. No hay UI, producción ni medición pagada. El diseño técnico no convierte el modo de comprobación en una barrera de seguridad.

## Decisions already taken
- D-01, D-02, D-03, D-04, D-05, D-06
- Executor: builder, because this high-risk change crosses execution and tests, has explicit checks and avoids credentials and deployment.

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
Files: `tools/check/cierre.mjs`.
Dependencies: contrato actual de cierre, pruebas de cierre y estado; invocaciones existentes conservan su comportamiento. No mover rutas.
A1: La función pura de cierre acepta un modo explícito de puerta para ticket y valida DONE con estado previo válido sin simular ni persistir `done`; mantiene evidencia y pasos aplicables. Sin modo, DONE sigue exigiendo estado done; valores inválidos, PAUSED y estados no válidos no pasan. Check: `node tests/kit-close/run.mjs`; expect exit 0.
TODO:
- [ ] Añadir el modo explícito en `tools/check/cierre.mjs`, con pruebas positivas y negativas sin cambiar el valor predeterminado. Check: `node tests/kit-close/run.mjs`; expect exit 0.
Segment verification: `node tests/kit-close/run.mjs` — level 1; exit 0; covers A1 (≈1 min, estimación).
Handoff: el cierre en memoria valida el caso ticket; la llamada anterior sigue rechazando DONE con estado aprobado.

### Segment 2 — Story: interfaz de cierre para ticket
Files: `runtime/kit-close.mjs`.
Dependencies: A1; interfaz CLI anterior sin cambios por defecto. No mover rutas.
A6: La CLI expone el modo explícito de A1 y rechaza combinaciones inválidas; no persiste done ni marca pasos antes de la comprobación correspondiente. Check: `node tests/kit-close/run.mjs`; expect exit 0.
TODO:
- [ ] Exponer el modo de A1 en `runtime/kit-close.mjs`, con pruebas de CLI para casos válidos e inválidos. Check: `node tests/kit-close/run.mjs`; expect exit 0.
Segment verification: `node tests/kit-close/run.mjs` — level 1; exit 0; covers A6 (≈1 min, estimación).
Handoff: la puerta puede invocar el modo ticket sin modificar el estado final del plan.

### Segment 3 — Story: kit run entrega garantías y cierra sin falso éxito
Files: `runtime/kit-run.mjs`, `tools/run/puerta.mjs`, `tools/run/prompts.mjs`.
Dependencies: A1 y A6; el llamador de escalera y planes sin ticket conservan el modo predeterminado. No mover rutas.
A2: El prompt de ticket identifica explícitamente `kit run` y comunica solo las garantías reales sin revelar ruta del plan. Tras autorización, retorno y Verification válidos, la puerta usa el modo de A1; un builder simulado con ticket conforme no lee ni escribe el plan. Se elimina `done` provisional; Verification, puerta o revisor fallidos y cortes no dejan éxito final falso. Los planes sin ticket conservan comportamiento. Check: `node --test tests/kit-run/ticket.test.mjs tests/kit-run/preflight.test.mjs tests/kit-run/lanzador.test.mjs tests/kit-run/evidencia.test.mjs`; expect exit 0.
TODO:
- [ ] Propagar el modo de ticket por `tools/run/puerta.mjs`, sin cambiar su valor predeterminado ni el contrato de escalera. Check: `node tests/kit-run/run.mjs`; expect exit 0.
- [ ] Eliminar escritura provisional en `runtime/kit-run.mjs` y probar éxito, fallos, relanzamiento y corte antes de aprobación. Check: `node --test tests/kit-run/ticket.test.mjs tests/kit-run/lanzador.test.mjs`; expect exit 0.
- [ ] Comunicar garantías verificadas en `tools/run/prompts.mjs` y comprobar prompt completo con y sin ticket. Check: `node --test tests/kit-run/ticket.test.mjs tests/kit-run/preflight.test.mjs`; expect exit 0.
Segment verification: `node --test tests/kit-run/ticket.test.mjs tests/kit-run/preflight.test.mjs tests/kit-run/lanzador.test.mjs tests/kit-run/evidencia.test.mjs` — level 1; exit 0; covers A2 (≈1 min, estimación).
Handoff: el ticket termina sin leer el plan; un corte antes de aprobación nunca deja estado final done.

### Segment 4 — Story: instrucciones portables y medición responsable
Files: `core/agents/builder.md`, `core/skills/execute-plan/SKILL.md`, `core/skills/execute-plan/references/detalle.md`.
Dependencies: A1, A6 y A2; conservar contratos Git, Scope, tamaño y aceptación. Documentos en Scope no cuentan como archivos de producto. No mover rutas.
A3: Contrato y skill distinguen garantías del lanzador, responsables de estado, repos y verificación; sin garantía requerida bloquean. `done` depende del trabajo y evidencia del tramo activo, no de casillas aún no actualizadas; continuidad y estado ausente siguen coherentes. Check: `node --test tests/acceptance/builder-contract.test.mjs tests/kit-run/estado.test.mjs tests/contracts/coherence.test.mjs`; expect exit 0.
A4: El fallo previo esperado se registra como tal, no como prueba final verde; un fallo final inesperado bloquea. La edición usa el mecanismo disponible sin salir de Scope. Check: `node --test tests/review-plan/prueba-primero.test.mjs tests/context-size/sizes.test.mjs`; expect exit 0.
A5: `docs/evaluaciones/constructor.md` define comparación futura de herramientas, edición, recuperación, niveles y costos con aislamiento, oráculos, denominadores, límites, presupuesto y autorización; distingue resultados reales, estáticos y ausentes. Check: `git diff --check`; expect exit 0 y revisión manual de A5.
TODO:
- [ ] Alinear contrato, skill y correspondencias con A3; probar estados y lanzadores sin garantías. Check: `node --test tests/acceptance/builder-contract.test.mjs tests/kit-run/estado.test.mjs tests/contracts/coherence.test.mjs`; expect exit 0.
- [ ] Aclarar A4 y agregar pruebas de fallo esperado e inesperado y portabilidad. Check: `node --test tests/review-plan/prueba-primero.test.mjs tests/context-size/sizes.test.mjs`; expect exit 0.
- [ ] Ampliar `docs/evaluaciones/constructor.md` con A5 sin ejecutar inferencia ni cambiar modelos. Check: `git diff --check`; expect exit 0 y revisión manual de A5.
Segment verification: `node --test tests/acceptance/builder-contract.test.mjs tests/kit-run/estado.test.mjs tests/contracts/coherence.test.mjs tests/review-plan/prueba-primero.test.mjs tests/context-size/sizes.test.mjs` — level 1; exit 0; covers A3, A4, A5 (≈1 min, estimación; A5 revisión manual adicional).
Handoff: un fallo previo esperado queda registrado y una evaluación futura declara modelo, herramientas y presupuesto.

## Evidence
La evidencia histórica y fingerprints de intentos anteriores constan en `changes/validar-contrato-builder/plan-anterior.md`; no acreditan el diseño nuevo.

## Notes
La revisión previa devolvió A1 por `done` provisional y garantías no identificadas. Escalera agotada; división aprobada. Ver `identidad-ticket.md`. Intento explícito pausado por árbol con diffs previos fuera del plan; no modificó producto. Preservar esos diffs antes de reanudar.
