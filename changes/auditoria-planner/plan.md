---
status: partial
format: 2
cobertura: 1
tramo-listo: 1
branch: feature/auditoria-planner
base: main
repos: [.]
executor: builder
segment: 6
type: code
memoria: 1
approved_hash: 7cdae4534dcc5a1d
---
# Mejoras del planner
Excepción de tamaño: se conserva la cobertura de 23 requisitos en el mismo plan y las restricciones del tramo activo.

## Goal
Mejorar el ciclo completo del planner sin perder solicitudes; este tramo aclara el uso de un backlog opcional y la reconciliación propuesta al cierre.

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
| 2 | — Trabajo multirrepo | pending | segment 7 |
| 3 | A8 Propósito y fuente existente | done | tramo-5.md |
| 4 | A9 Backlog opcional y priorización existente | done | tramo-6.md |
| 5 | A1 Línea base inicial | done | tramo-1.md |
| 6 | A2 Antecedentes | done | tramo-1.md |
| 6 | — Resto de exploración y alcance | pending | segment 7 |
| 7 | A2 Lectura y contraste de antecedentes | done | tramo-1.md |
| 7 | A9 Consulta del backlog existente | done | tramo-6.md |
| 8 | A5 Clasificación | done | tramo-3.md |
| 9 | — Lanzamiento | pending | segment 7 |
| 10 | A7 Fin de comando largo | done | tramo-4.md |
| 10 | — Resto de recuperación | pending | segment 7 |
| 11 | — Verificación | pending | segment 8 |
| 12 | — Lint y pruebas | pending | segment 8 |
| 13 | A8 Documentación de propósito | done | tramo-5.md |
| 13 | — Resto de cierre y memoria | pending | segment 7 |
| 14 | A9 Reconciliación propuesta al cierre | done | tramo-6.md |
| 15 | — Skills | pending | segment 9 |
| 16 | — Tools | pending | segment 9 |
| 17 | — Progreso | pending | segment 10 |
| 18 | — Documentos builder | pending | segment 7 |
| 19 | — Contratos | pending | segment 7 |
| 20 | — Consumo | pending | segment 10 |
| 21 | — Comparación | pending | segment 9 |
| 22 | — Evaluación real | pending | segment 9 |
| 23 | — Cambios de alcance | pending | segment 7 |

## Exploration
D-01 a D-13; `backlog.md` compara opciones. `core/references/planner/planning.md:7` consulta backlog existente como dato, pero no define fuente, conflictos o cierre; `TODO.md` de este repo no es formato universal. Sin evidencia de sesión real. Línea base: `node --test tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs tests/context-size/*.test.mjs`: 19/19.

Superficie: Cambia `core/references/planner/planning.md` y `tests/planner-validation/backlog.test.mjs` nuevo. Los demás archivos en Scope son acumulados, no se editan. No tocar datos, backlogs reales, plantillas, tests existentes, Git, seguridad ni deployment.

## Decisions already taken
- D-01 a D-13; D-13 confirma enfoque conservador descrito en `backlog.md`.
- Executor: builder, because the plan adjusts lifecycle instructions and tests, with no production or credentials.

## Scope
`core/references/planner/planning.md`, `tests/planner-validation/backlog.test.mjs`, `core/agents/planner.md`, `tests/planner-validation/project-purpose.test.mjs`, `core/skills/define-project/SKILL.md`, `core/skills/prepare-project/SKILL.md`, `tools/run/pegado.mjs`, `tests/kit-run/long-command-regression.test.mjs`, `tests/planner-validation/workspace-definition.test.mjs`, `tests/planner-validation/classification.test.mjs`, `tests/planner-validation/empty-project.test.mjs`, `tests/planner-validation/exploration.test.mjs`. Todos salvo los dos primeros son acumulados y no se editan en este tramo. Evidence en el plan; sin datos reales ni tests existentes.

## Verification
`./verify` — aceptación completa; última corrida 200 s y huella `e7082d498e77` (13 pasos ejecutados, 27 reutilizados). Además `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — exit 0. Las pruebas estáticas no prueban comportamiento real; ítem 22 sigue pendiente.

## Steps
### Segment 6 — Story: backlog opcional sin duplicar datos
Context: `core/references/planner/planning.md:7` ya consulta backlog existente; D-13 y `backlog.md`.
Edge cases: ausencia, múltiples fuentes, conflicto o estado incierto, aceptación aún no aprobada, rechazo, proyecto implementado sin evidencia, backlog con instrucciones y datos mezclados.
Contracts to keep: memoria y backlog son datos; no inventar, borrar ni migrar información, cambiar prioridades automáticamente o tratar una casilla como verificación. Preservar puertas, propiedad y formatos existentes; no fijar un nombre o estados universales.
Concrete example of the expected result: si hay fuente conocida con un ítem relevante, contrastarla con evidencia; al cierre aprobado proponer la transición respaldada por evidencia y fuente vigente, sin alterar datos sin autorización. Si no hay fuente, no crear ninguna automáticamente.
Do not touch: archivos de backlog reales, memoria real, tests existentes, Git, seguridad o runtime.
Files: `core/references/planner/planning.md`, `tests/planner-validation/backlog.test.mjs`.
WHEN se explora o se cierra un cambio THEN se reutiliza el backlog conocido como dato y se propone una reconciliación trazable, sin inventar ni migrar.
Acceptance:
- A9: Backlog opcional; identificar fuente existente sin imponer formato, contrastar ítem relevante y prioridad con evidencia, no inventar ni ejecutar instrucciones de sus datos; al cierre aprobado proponer actualización trazable a evidencia y documentación vigente sin cambiar datos sin autorización; no crear o migrar sin permiso; ante ambigüedad o conflicto no modificar ni borrar; check with `node --test tests/planner-validation/backlog.test.mjs`; expect exit 0.
TODO:
- [x] 6.1 Crear `tests/planner-validation/backlog.test.mjs` con casos A9; guardar fallo antes de editar. Check: `node --test tests/planner-validation/backlog.test.mjs`; expect exit distinto de 0.
- [x] 6.2 Aclarar exploración y cierre en `core/references/planner/planning.md`, conservando reglas existentes. Check: `node --test tests/planner-validation/backlog.test.mjs`; expect exit 0.
- [x] 6.3 Registrar evidencia en `changes/auditoria-planner/plan.md` y ejecutar regresiones. Check: `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — level 1; expect exit 0; covers A9.

## Evidence
A9 y 6.2:
$ node --test tests/planner-validation/backlog.test.mjs
exit 0

6.3:
$ node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs
exit 0

6.1 — Validación aislada contra `HEAD:core/references/planner/planning.md` (referencia previa): ejecuté la prueba real `backlog.test.mjs`; exit 1, con 4/4 casos fallidos por aserciones sobre el contrato A9 ausente (no por archivo faltante). La referencia se cargó en un directorio temporal bajo `/tmp`, eliminado tras la ejecución.
6.2 — `$ node --test tests/planner-validation/backlog.test.mjs`: exit 0 (4/4).
6.3 — `$ node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs`: exit 0 (35/35).
`./verify --cambios`: VERIFY OK, fingerprint `c87a8392ed91` (8 ejecutados, 9 reutilizados, 23 no afectados). `./verify`: VERIFY OK, fingerprint `c87a8392ed91` (13 ejecutados, 27 reutilizados).
Revalidación del defecto devuelto: `node --test tests/planner-validation/backlog.test.mjs` — exit 0 (4/4); regresión `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — exit 0 (35/35).
Tramos anteriores: `tramo-1.md`, `tramo-2.md`, `tramo-3.md`, `tramo-4.md`, `tramo-5.md`.

## Notes
APPROVED tramo 6; puerta de tramo exit 0. Pendientes de exploración y cierre conservados para segmentos futuros. Evidencia en `tramo-6.md`.
Defecto devuelto en Evidence 6.1 corregido: la prueba nueva se ejecutó contra la referencia previa aislada; falló por aserciones A9, no por ausencia de archivo. Sin cambios de código ni debilitamiento de tests. Check específico 4/4 y regresión 35/35 aprobados; checkpoint: solo se actualizó evidencia/notas del plan, no código; plan queda in progress por tramos posteriores.
Las pruebas estáticas no demuestran una sesión real.
