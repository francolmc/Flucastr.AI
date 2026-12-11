---
status: partial
format: 2
cobertura: 1
tramo-listo: 1
branch: feature/auditoria-planner
base: main
repos: [.]
executor: builder
segment: 11
type: code
memoria: 1
approved_hash: 81317aa271d75cf6
---
# Mejoras del planner
Excepción de tamaño: se conserva la cobertura de 23 requisitos en el mismo plan y las restricciones del tramo activo.

## Goal
Mejorar el ciclo completo del planner sin perder solicitudes; este tramo distingue retorno declarado y evidencia verificada del builder.

## Request
1. Detectar proyecto vacío e inicializar kit.
2. Definir proyecto de uno o varios repos.
3. Mantener AGENTS y proyecto con el espíritu del producto.
4. Backlog y priorización de requisitos.
5. Comprobar estado de proyecto existente antes de trabajar.
6. Explorar, entender solicitud y alcance.
7. Usar memoria, proyecto, AGENTS y backlog para descubrir antecedentes.
8. Ejecutar directamente cambios pequeños.
9. Preparar documentos y lanzar builder para cambios complejos.
10. Resolver entre planner y builder hasta terminar.
11. Verificar módulo o aplicación según complejidad.
12. Validar lint, unit tests y otras comprobaciones.
13. Actualizar proyecto, AGENTS, memoria y changes.
14. Mantener backlog ligero con lo implementado en proyecto.
15. Revisar, mejorar y optimizar skills actuales.
16. Evaluar y optimizar tools y permisos efectivos.
17. Visualizar todo y avance.
18. Mejorar legibilidad de documentos del builder.
19. Revisar contratos de traspaso.
20. Mostrar estadísticas y consumo de sesión.
21. Investigar y comparar con otros.
22. Evaluar evidencias y mejoras.
23. Gestionar cambios de alcance durante el desarrollo sin perder solicitud ni evidencia.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A3, A4 definición e inicialización | done | tramo-2.md |
| 2 | A3, A4 selección y reentrada | done | tramo-2.md |
| 2 | A6 Workspace declarado y raíz Git | done | tramo-4.md |
| 2 | A11 Coordinación de trabajo multirrepo | done | tramo-8.md |
| 3 | A8 Propósito y fuente existente | done | tramo-5.md |
| 4 | A9 Backlog opcional y priorización existente | done | tramo-6.md |
| 5 | A1 Línea base inicial | done | tramo-1.md |
| 6 | A2 Antecedentes | done | tramo-1.md |
| 6 | A10 Cambio de alcance durante ejecución | done | tramo-7.md |
| 6 | A11 Exploración de dependencias entre repos | done | tramo-8.md |
| 6 | — Resto de exploración y alcance | pending | segment 12 |
| 7 | A2 Lectura y contraste de antecedentes | done | tramo-1.md |
| 7 | A9 Consulta del backlog existente | done | tramo-6.md |
| 8 | A5 Clasificación | done | tramo-3.md |
| 9 | — Lanzamiento | pending | segment 12 |
| 10 | A7 Fin de comando largo | done | tramo-4.md |
| 10 | A14 Recuperación ante evidencia fallida | done | tramo-11.md |
| 10 | — Resto de recuperación | pending | segment 12 |
| 11 | A11 Evidencia de verificaciones multirrepo | done | tramo-8.md |
| 11 | A12 Selección de comprobaciones | done | tramo-9.md |
| 11 | A13 Niveles y reutilización declarada | done | tramo-10.md |
| 11 | — Selector automático y cobertura de globs | pending | segment 12 |
| 12 | A12 Lint, tipos y pruebas pertinentes | done | tramo-9.md |
| 13 | A8 Documentación de propósito | done | tramo-5.md |
| 13 | — Resto de cierre y memoria | pending | segment 12 |
| 14 | A9 Reconciliación propuesta al cierre | done | tramo-6.md |
| 15 | — Skills | pending | segment 12 |
| 16 | — Tools | pending | segment 12 |
| 17 | — Progreso | pending | segment 12 |
| 18 | — Documentos builder | pending | segment 12 |
| 19 | A14 Retorno declarado y verificación independiente | done | tramo-11.md |
| 19 | — Resto de contratos | pending | segment 12 |
| 20 | — Consumo | pending | segment 12 |
| 21 | — Comparación | pending | segment 12 |
| 22 | — Evaluación real | pending | segment 12 |
| 23 | A10 Gestión del cambio de alcance | done | tramo-7.md |

## Exploration
D-01 a D-17; propuesta en `retorno-evidencia.md` contrasta `tools/run/termination.mjs:35` y los tramos 8–10. `core/references/planner/workflow-detail.md:9` contradice el manejo de exit 3 en `core/contracts/verification.md`. Línea base `node --test tests/kit-await/await.test.mjs tests/kit-await/contract.test.mjs tests/pi-termination/termination.test.mjs tests/contracts/antes-de-done.test.mjs`: 19/19; Pi usa proveedor falso, no prueba sesiones reales.

Superficie: cambia `core/references/planner/workflow-detail.md` y test nuevo `tests/planner-validation/builder-evidence.test.mjs`. Otros en Scope son acumulados. No tocar runtime, pruebas existentes, contratos de retorno, Git ni datos.

## Decisions already taken
- D-01 a D-18; D-18 confirma la propuesta de `retorno-evidencia.md`.
- Executor: builder, because the plan adjusts lifecycle instructions and tests, with no production or credentials.

## Scope
`core/references/planner/workflow-detail.md`, `tests/planner-validation/builder-evidence.test.mjs`, `core/skills/plan-change/references/verification.md`, `core/skills/plan-change/references/rules.md`, `tests/planner-validation/verification-cache.test.mjs`, `core/references/planner/planning.md`, `tests/planner-validation/verification-selection.test.mjs`, `tests/planner-validation/multirepo.test.mjs`, `core/references/planner/atascos.md`, `tests/planner-validation/scope-change.test.mjs`, `tests/planner-validation/backlog.test.mjs`, `core/agents/planner.md`, `tests/planner-validation/project-purpose.test.mjs`, `core/skills/define-project/SKILL.md`, `core/skills/prepare-project/SKILL.md`, `tools/run/pegado.mjs`, `tests/kit-run/long-command-regression.test.mjs`, `tests/planner-validation/workspace-definition.test.mjs`, `tests/planner-validation/classification.test.mjs`, `tests/planner-validation/empty-project.test.mjs`, `tests/planner-validation/exploration.test.mjs`. Todos salvo los dos primeros son acumulados y no se editan en este tramo. Evidence en el plan; sin datos reales ni tests existentes.

## Verification
`./verify` — aceptación completa; última huella `feb72b2cbc9d`. Además `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — exit 0. Las pruebas estáticas no prueban comportamiento real; ítem 22 sigue pendiente.

## Steps
### Segment 11 — Story: contrastar retorno con evidencia
Context: `tools/run/termination.mjs:35` traduce JSON done sin comprobar ejecución; `core/contracts/verification.md` define salida 1 y 3; `core/references/planner/workflow-detail.md:9` actualmente agrupa ambos. Propuesta en `retorno-evidencia.md`.
Edge cases: DONE con solo check rápido cuando se exige completo; huella obsoleta; árbol igual con fallo registrado; verificación no disponible; entorno fallido; retorno bloqueado o interrumpido.
Contracts to keep: no cambiar formatos ni semántica de retorno o runtime, límites de reintento, permisos y gates. El builder declara; planner revisa alcance y A#, y nunca cierra con verify rojo.
Concrete example of the expected result: builder devuelve DONE pero solo consta `--cambios` cuando se exige completo; planner consulta evidencia y nivel, ejecuta Verification una vez si procede y no aprueba sin resultado válido. Si exit 3 confirma fallo del mismo árbol, investiga y corrige antes de cualquier reintento.
Do not touch: runtime, tests existentes, contratos de retorno, Git, datos reales y deployment.
Files: `core/references/planner/workflow-detail.md`, `tests/planner-validation/builder-evidence.test.mjs`.
WHEN el builder devuelve DONE THEN el planner contrasta evidencia con Verification y distingue evidencia insuficiente de fallo ya registrado.
Acceptance:
- A14: La guía aclara que DONE y la línea clásica declaran resultado sin sustituir comprobación independiente; exige contrastar comando, nivel, resultado y huella con Verification, comprobar Scope y A#; con evidencia ausente o insuficiente aplica verificación requerida una vez si procede, y con exit 3 del mismo árbol investiga y corrige sin repetir idéntico ni cerrar en rojo; preserva permisos y límites; check with `node --test tests/planner-validation/builder-evidence.test.mjs`; expect exit 0.
TODO:
- [x] 11.1 Crear `tests/planner-validation/builder-evidence.test.mjs` con casos A14; registrar fallo por aserción previo. Check: `node --test tests/planner-validation/builder-evidence.test.mjs`; expect exit distinto de 0.
- [x] 11.2 Alinear revisión en `core/references/planner/workflow-detail.md` con contratos existentes. Check: `node --test tests/planner-validation/builder-evidence.test.mjs`; expect exit 0.
- [x] 11.3 Registrar evidencia en `changes/auditoria-planner/plan.md` y ejecutar regresiones. Check: `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — level 1; expect exit 0; covers A14.

## Evidence
Tramos revisados: `tramo-1.md`, `tramo-2.md`, `tramo-3.md`, `tramo-4.md`, `tramo-5.md`, `tramo-6.md`, `tramo-7.md`, `tramo-8.md`, `tramo-9.md`, `tramo-10.md`, `tramo-11.md`.
11.1/11.2: `node --test tests/planner-validation/builder-evidence.test.mjs` — exit 0 (4/4).
11.3 y Segment verification: `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — exit 0 (55/55).
Verification completa solicitada: `./verify` — VERIFY OK; Fingerprint: 99f568052739 (40 pasos; 21 ejecutados, 19 reutilizados, 0 no afectados).

11.2:
$ node --test tests/planner-validation/builder-evidence.test.mjs
exit 0

11.3:
$ node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs
exit 0

## Notes
APPROVED tramo 11; puerta exit 0. Nota menor: medir si la consulta de estado para bajo riesgo causa repeticiones innecesarias; no bloquea A14. Evidencia en `tramo-11.md`.
Tramo 11 completado: `core/references/planner/workflow-detail.md` ahora distingue declaración de retorno y evidencia verificada, coteja comando/nivel/resultado/huella y Scope/A#, y diferencia evidencia insuficiente (exit 1) del árbol fallido (exit 3), preservando permisos y límites. Prueba inicialmente falló por las cuatro aserciones ausentes, como se esperaba; después pasó 4/4. Regresión 55/55 y `./verify` completo pasan (huella 99f568052739). Riesgo residual: las pruebas estáticas no prueban sesiones reales del planner. Segmentos posteriores permanecen pendientes.
