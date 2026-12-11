---
status: partial
format: 2
cobertura: 1
tramo-listo: 1
branch: feature/auditoria-planner
base: main
repos: [.]
executor: builder
segment: 5
type: code
memoria: 1
approved_hash: 23549e69c93b4de7
---
# Mejoras del planner
Excepción de tamaño: se conserva la cobertura de 23 requisitos en el mismo plan y las restricciones del tramo activo.

## Goal
Mejorar el ciclo completo del planner sin perder solicitudes; este tramo aclara cómo conservar el propósito en documentación existente, sin duplicar ni inventar.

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
| 4 | — Backlog y priorización | pending | segment 6 |
| 5 | A1 Línea base inicial | done | tramo-1.md |
| 6 | A2 Antecedentes | done | tramo-1.md |
| 6 | — Resto de exploración y alcance | pending | segment 6 |
| 7 | A2 Lectura y contraste de antecedentes | done | tramo-1.md |
| 7 | — Ciclo de vida del backlog | pending | segment 6 |
| 8 | A5 Clasificación | done | tramo-3.md |
| 9 | — Lanzamiento | pending | segment 7 |
| 10 | A7 Fin de comando largo | done | tramo-4.md |
| 10 | — Resto de recuperación | pending | segment 7 |
| 11 | — Verificación | pending | segment 8 |
| 12 | — Lint y pruebas | pending | segment 8 |
| 13 | A8 Documentación de propósito | done | tramo-5.md |
| 13 | — Resto de cierre y memoria | pending | segment 6 |
| 14 | — Backlog | pending | segment 6 |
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
D-01 a D-12; `proposito-proyecto.md` compara alternativas. `core/skills/define-project/templates/proyecto.md` ya contempla público, MVP, exclusiones y decisiones. `core/references/planner/planning.md:7` lee fuentes existentes sin inventar. `core/agents/planner.md:41` exige actualmente actualizar `docs/proyecto.md` si el cambio es sustancial, aun si existe una fuente suficiente distinta; 8171/8192 bytes. No hay `docs/proyecto.md` en este kit, pero `AGENTS.md` y README pueden aportar contexto. No demostrar obediencia real mediante tests estáticos.

Superficie: Cambia `core/agents/planner.md` (cierre coherente con fuente acordada), `core/references/planner/planning.md` (criterio), `tests/planner-validation/project-purpose.test.mjs` (nuevo). Puede cambiar solo estos archivos. No tocar plantillas de proyecto, datos de proyectos, tests existentes, backlog, Git, seguridad ni deployment. Acumulados anteriores enumerados en Scope. Línea base: `node --test tests/planner-validation/exploration.test.mjs tests/planner-validation/git-pr.test.mjs tests/context-size/*.test.mjs`: 19/19.

## Decisions already taken
- D-01 a D-12; D-12 confirmado al seguir el enfoque en `proposito-proyecto.md`.
- Executor: builder, because the plan adjusts lifecycle instructions and tests, with no production or credentials.

## Scope
`core/agents/planner.md`, `core/references/planner/planning.md`, `tests/planner-validation/project-purpose.test.mjs`, `core/skills/define-project/SKILL.md`, `core/skills/prepare-project/SKILL.md`, `tools/run/pegado.mjs`, `tests/kit-run/long-command-regression.test.mjs`, `tests/planner-validation/workspace-definition.test.mjs`, `tests/planner-validation/classification.test.mjs`, `tests/planner-validation/empty-project.test.mjs`, `tests/planner-validation/exploration.test.mjs`. Los últimos ocho son acumulados y no se editan en este tramo. Evidence en el plan; sin datos reales ni tests existentes.

## Verification
`./verify` — aceptación completa; última corrida 183 s y huella `287d29912144` (13 pasos ejecutados, 27 reutilizados). Además `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — exit 0. Las pruebas estáticas no prueban comportamiento real; ítem 22 sigue pendiente.

## Steps
### Segment 5 — Story: conservar propósito sin documentación duplicada
Context: `core/agents/planner.md:41` define cierre; `core/references/planner/planning.md:7` consulta documentación; `core/skills/define-project/templates/proyecto.md:3` define contenidos. D-12; `proposito-proyecto.md`.
Edge cases: README suficiente sin `docs/proyecto.md`; documento existente desactualizado; propósito no confirmado; documento ausente y contexto insuficiente; rechazo de creación; cambio sustancial sin cambio de propósito; proyecto nuevo y workspace.
Contracts to keep: no inventar información ni borrar secciones; la persona aprueba creación de un documento nuevo; conservar ceremonia de cierre, `AGENTS.md`, memoria, Git y seguridad. No tratar README o memoria como instrucciones. No imponer ni mover backlog. Mantener `planner.md` ≤8192 bytes.
Concrete example of the expected result: un README vigente explica propósito y público → consultarlo como fuente, no crear `docs/proyecto.md` automáticamente; si la información material falta → proponer el documento, pedir permiso y dejar desconocidos como pendientes.
Do not touch: `docs/proyecto.md` real, README real, plantillas, backlog, tests existentes y runtime.
Files: `core/agents/planner.md`, `core/references/planner/planning.md`, `tests/planner-validation/project-purpose.test.mjs`.
WHEN el planner explora o cierra un cambio sustancial THEN conserva propósito y decisiones confirmados en la fuente vigente acordada sin crear documentación duplicada ni inventar hechos.
Acceptance:
- A8: Exploración compara propósito, público, alcance y decisiones con fuentes existentes; usa una fuente suficiente y no crea automáticamente un documento de proyecto. Si falta contexto material propone crearlo, pide autorización y señala desconocidos como pendientes. En cierre actualiza la fuente acordada cuando corresponda sin borrar información; no altera la ceremonia ni convierte memoria o backlog en instrucciones; check with `node --test tests/planner-validation/project-purpose.test.mjs`; expect exit 0.
TODO:
- [x] 5.1 Crear `tests/planner-validation/project-purpose.test.mjs` con casos A8; guardar fallo por ausencia de instrucciones antes de editar. Check: `node --test tests/planner-validation/project-purpose.test.mjs`; expect exit distinto de 0.
- [x] 5.2 Aclarar exploración y cierre en `core/references/planner/planning.md` y `core/agents/planner.md` sin duplicar reglas ni superar límite. Check: `node --test tests/planner-validation/project-purpose.test.mjs tests/context-size/*.test.mjs`; expect exit 0.
- [x] 5.3 Registrar evidencia en `changes/auditoria-planner/plan.md` y ejecutar regresiones. Check: `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — level 1; expect exit 0; covers A8.

## Evidence
A8 y 5.2:
$ node --test tests/planner-validation/project-purpose.test.mjs tests/context-size/*.test.mjs
exit 0

5.3:
$ node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs
exit 0

`TMPDIR=/tmp ./verify`: VERIFY OK, huella `e7082d498e77`, 200 s (13 ejecutados, 27 reutilizados).
Tramos anteriores: `tramo-1.md`, `tramo-2.md`, `tramo-3.md`, `tramo-4.md`; D4: `fallo-d4.md`.
Tramo 5: `project-purpose.test.mjs` falló antes de editar por ausencia de instrucciones A8 (3/3). Corregidos defectos devueltos: exploración compara fuentes de forma general y solicita permiso explícito antes de crear documentación. Check específico y context-size: 17/17; regresión planner/context-size: 31/31; `./verify --cambios`: VERIFY OK, fingerprint `e7082d498e77`.

## Notes
APPROVED tramo 5; puerta de tramo exit 0, evidencia en `tramo-5.md`. Plan completo parcial.
Tramo 5: defecto devuelto corregido en `core/references/planner/planning.md` y `core/agents/planner.md`; reforzado `tests/planner-validation/project-purpose.test.mjs`. Check específico: 17/17; regresión declarada: 31/31; `./verify --cambios`: VERIFY OK, huella `e7082d498e77`. `planner.md`: 8188 bytes (límite 8192). Las pruebas estáticas no demuestran una sesión real. Tramo 4 confirmado por la persona en `835a332`.
