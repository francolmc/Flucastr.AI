---
status: partial
format: 2
cobertura: 1
tramo-listo: 1
branch: feature/auditoria-planner
base: main
repos: [.]
executor: builder
segment: 7
type: code
memoria: 1
approved_hash: f2db42bfc4d328b8
---
# Mejoras del planner
Excepción de tamaño: se conserva la cobertura de 23 requisitos en el mismo plan y las restricciones del tramo activo.

## Goal
Mejorar el ciclo completo del planner sin perder solicitudes; este tramo aclara cambios de alcance y preserva aceptación y evidencia.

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
| 2 | — Trabajo multirrepo | pending | segment 8 |
| 3 | A8 Propósito y fuente existente | done | tramo-5.md |
| 4 | A9 Backlog opcional y priorización existente | done | tramo-6.md |
| 5 | A1 Línea base inicial | done | tramo-1.md |
| 6 | A2 Antecedentes | done | tramo-1.md |
| 6 | A10 Cambio de alcance durante ejecución | done | tramo-7.md |
| 6 | — Resto de exploración y alcance | pending | segment 8 |
| 7 | A2 Lectura y contraste de antecedentes | done | tramo-1.md |
| 7 | A9 Consulta del backlog existente | done | tramo-6.md |
| 8 | A5 Clasificación | done | tramo-3.md |
| 9 | — Lanzamiento | pending | segment 8 |
| 10 | A7 Fin de comando largo | done | tramo-4.md |
| 10 | — Resto de recuperación | pending | segment 8 |
| 11 | — Verificación | pending | segment 8 |
| 12 | — Lint y pruebas | pending | segment 8 |
| 13 | A8 Documentación de propósito | done | tramo-5.md |
| 13 | — Resto de cierre y memoria | pending | segment 8 |
| 14 | A9 Reconciliación propuesta al cierre | done | tramo-6.md |
| 15 | — Skills | pending | segment 9 |
| 16 | — Tools | pending | segment 9 |
| 17 | — Progreso | pending | segment 10 |
| 18 | — Documentos builder | pending | segment 8 |
| 19 | — Contratos | pending | segment 8 |
| 20 | — Consumo | pending | segment 10 |
| 21 | — Comparación | pending | segment 9 |
| 22 | — Evaluación real | pending | segment 9 |
| 23 | A10 Gestión del cambio de alcance | done | tramo-7.md |

## Exploration
D-01 a D-14; `cambio-alcance.md` contrasta reglas. `core/references/planner/atascos.md:4` pide archivos faltantes, pero regla 4 resuelve algunos autónomamente tras Gate 1. `core/skills/plan-change/references/cobertura.md` conserva Request y prohíbe descartar sin persona. `tests/kit-scope/alcance.test.mjs` y `tests/escalera/autonomia.test.mjs` protegen límites. Línea base: `node --test tests/planner-validation/protocol.test.mjs tests/planner-validation/exploration.test.mjs tests/kit-scope/alcance.test.mjs`: 54/54. Sin sesión real.

Superficie: Cambia `core/references/planner/atascos.md`, `core/references/planner/planning.md`, `tests/planner-validation/scope-change.test.mjs` nuevo. Otros en Scope son acumulados. No tocar runtime, tests existentes, contratos de seguridad, datos ni Git.

## Decisions already taken
- D-01 a D-14; D-14 preserva límites de la solicitud original descritos en `cambio-alcance.md`.
- Executor: builder, because the plan adjusts lifecycle instructions and tests, with no production or credentials.

## Scope
`core/references/planner/atascos.md`, `core/references/planner/planning.md`, `tests/planner-validation/scope-change.test.mjs`, `tests/planner-validation/backlog.test.mjs`, `core/agents/planner.md`, `tests/planner-validation/project-purpose.test.mjs`, `core/skills/define-project/SKILL.md`, `core/skills/prepare-project/SKILL.md`, `tools/run/pegado.mjs`, `tests/kit-run/long-command-regression.test.mjs`, `tests/planner-validation/workspace-definition.test.mjs`, `tests/planner-validation/classification.test.mjs`, `tests/planner-validation/empty-project.test.mjs`, `tests/planner-validation/exploration.test.mjs`. Todos salvo los tres primeros son acumulados y no se editan en este tramo. Evidence en el plan; sin datos reales ni tests existentes.

## Verification
`./verify` — aceptación completa; última huella `c87a8392ed91` (13 pasos ejecutados, 27 reutilizados). Además `node --test tests/planner-validation/*.test.mjs tests/escalera/autonomia.test.mjs tests/context-size/*.test.mjs` — exit 0. Las pruebas estáticas no prueban comportamiento real; ítem 22 sigue pendiente.

## Steps
### Segment 7 — Story: gestionar cambios de alcance sin perder el pedido
Context: `core/references/planner/atascos.md:4` y `core/references/planner/planning.md:3` regulan decisiones; `core/skills/plan-change/references/cobertura.md:31` conserva solicitudes. D-14; `cambio-alcance.md`.
Edge cases: nuevo archivo para mismo A#; petición nueva; cambio de aceptación o flujo; seguridad o datos; decisión incierta; solicitud retirada sin autorización; evidencia previa; `escalada: pedir`.
Contracts to keep: regla 4 y lista de daño, Gate 1, cobertura y no descartar sin persona; no cambiar runtime ni debilitar pruebas. Añadir archivos autónomamente solo después de Gate 1 bajo las condiciones de regla 4; antes de Gate 1 agrupar los faltantes y confirmar. El usuario es quien decide cambios de resultado.
Concrete example of the expected result: un archivo adicional necesario para el mismo A# y sin daño se registra, incorpora y resella según regla 4; un nuevo comportamiento vuelve a exploración y aprobación, preservando Request y evidencia anterior.
Do not touch: runtime, tests existentes, contratos de seguridad, datos reales, Git y deployment.
Files: `core/references/planner/atascos.md`, `core/references/planner/planning.md`, `tests/planner-validation/scope-change.test.mjs`.
WHEN cambia el alcance durante ejecución THEN el planner distingue archivos necesarios de resultados nuevos, registra impacto y conserva trazabilidad y aprobaciones.
Acceptance:
- A10: Las instrucciones aclaran la prioridad de regla 4 tras Gate 1, distinguen ampliación segura del mismo A# de nueva aceptación o comportamiento, vuelven a exploración y aprobación cuando corresponde, conservan solicitud, cobertura y evidencia sin descartar unilateralmente y registran decisiones; mantienen lista de daño y controles; check with `node --test tests/planner-validation/scope-change.test.mjs`; expect exit 0.
TODO:
- [x] 7.1 Crear `tests/planner-validation/scope-change.test.mjs` con casos positivos y negativos A10; registrar fallo por aserción antes del cambio. Check: `node --test tests/planner-validation/scope-change.test.mjs`; expect exit distinto de 0.
- [x] 7.2 Aclarar reglas en `core/references/planner/atascos.md` y `core/references/planner/planning.md`, sin duplicar ni relajar controles. Check: `node --test tests/planner-validation/scope-change.test.mjs tests/escalera/autonomia.test.mjs`; expect exit 0.
- [x] 7.3 Registrar evidencia en `changes/auditoria-planner/plan.md` y ejecutar regresiones. Check: `node --test tests/planner-validation/*.test.mjs tests/escalera/autonomia.test.mjs tests/context-size/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/*.test.mjs tests/escalera/autonomia.test.mjs tests/context-size/*.test.mjs` — level 1; expect exit 0; covers A10.

## Evidence
Tramos revisados: `tramo-1.md`, `tramo-2.md`, `tramo-3.md`, `tramo-4.md`, `tramo-5.md`, `tramo-6.md`, `tramo-7.md`.

Segment 7: 7.1 test-first `node --test tests/planner-validation/scope-change.test.mjs` — exit 1 (three assertions fail against missing contract; one safety assertion passes). 7.2 `node --test tests/planner-validation/scope-change.test.mjs tests/escalera/autonomia.test.mjs` — exit 0 (23/23). 7.3 and segment check `node --test tests/planner-validation/*.test.mjs tests/escalera/autonomia.test.mjs tests/context-size/*.test.mjs` — exit 0 (58/58). `./verify --cambios` — VERIFY OK, Fingerprint: d37c06d2ece4. `./verify` — VERIFY OK, Fingerprint: d37c06d2ece4.
A10 devolución corregida: `./verify --cambios` y `./verify` — VERIFY OK, Fingerprint: e84f07d89b99.

7.2:
$ node --test tests/planner-validation/scope-change.test.mjs tests/escalera/autonomia.test.mjs
exit 0

7.3:
$ node --test tests/planner-validation/*.test.mjs tests/escalera/autonomia.test.mjs tests/context-size/*.test.mjs
exit 0

## Notes
APPROVED tramo 7; puerta de tramo exit 0. Pendientes en Coverage; evidencia en `tramo-7.md`.
- Devolución A10 corregida: el texto ya reserva Exploración, Validación y Gate 1 para solicitudes nuevas o cambios de aceptación/comportamiento; las condiciones de daño siguen la acción/consulta/escalada de regla 4 y no fuerzan por sí solas un plan nuevo. Sin relajar seguridad.
Tramo 7 completado y revalidado. Pruebas: 23/23 y 58/58; `./verify --cambios` y `./verify`: VERIFY OK, huella e84f07d89b99. Archivos modificados en esta corrección: planning.md y scope-change.test.mjs; test verifica que regla 4 gobierna daños sin confundirlos con cambios de resultado. Las pruebas estáticas no demuestran sesión real.
