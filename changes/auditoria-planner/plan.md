---
status: partial
format: 2
cobertura: 1
tramo-listo: 1
branch: feature/auditoria-planner
base: main
repos: [.]
executor: builder
segment: 4
type: code
memoria: 1
approved_hash: 31d97906069c0776
---
# Mejoras del planner

## Goal
Mejorar el ciclo completo del planner sin perder solicitudes; este tramo aclara la preparación de un workspace declarado, con independencia de Git en la raíz y de la existencia de repos hijos.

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
| 2 | A6 Workspace declarado y Git en la raíz | in segment | segment 4 |
| 2 | — Verificación y trabajo multirrepo | pending | segment 7 |
| 3 | — Propósito del proyecto | pending | segment 5 |
| 4 | — Backlog y priorización | pending | segment 5 |
| 5 | A1 Línea base inicial | done | tramo-1.md |
| 6 | A2 Antecedentes durante exploración | done | tramo-1.md |
| 6 | — Resto de exploración y alcance | pending | segment 5 |
| 7 | A2 Lectura y contraste de antecedentes | done | tramo-1.md |
| 7 | — Ciclo de vida del backlog | pending | segment 5 |
| 8 | A5 Ejemplos y pruebas de clasificación | done | tramo-3.md |
| 9 | — Lanzamiento | pending | segment 6 |
| 10 | — Recuperación | pending | segment 6 |
| 11 | — Verificación | pending | segment 7 |
| 12 | — Lint y pruebas | pending | segment 7 |
| 13 | — Cierre | pending | segment 5 |
| 14 | — Backlog | pending | segment 5 |
| 15 | — Skills | pending | segment 8 |
| 16 | — Tools | pending | segment 8 |
| 17 | — Progreso | pending | segment 9 |
| 18 | — Documentos | pending | segment 6 |
| 19 | — Contratos | pending | segment 6 |
| 20 | — Consumo | pending | segment 9 |
| 21 | — Comparación | pending | segment 8 |
| 22 | — Evaluación real | pending | segment 8 |
| 23 | — Cambios de alcance | pending | segment 6 |

## Exploration
D-01 a D-09; detalles y alternativas en `workspace.md`. `define-project` limita la pregunta de raíz al caso con hijos; `prepare-project` define workspace sin Git aunque permite inicializarlo. Tests `git-pr` y `empty-project` protegen preguntas. Línea base: `node --test tests/planner-validation/empty-project.test.mjs tests/planner-validation/git-pr.test.mjs tests/doctor/skill-inicializar.test.mjs`: 16/16. Tramo 3: `TMPDIR=/tmp ./verify` pasó con huella `f1eae3c1cf38` (447 s; 20 pasos reutilizados). No se ha demostrado una sesión real.

Superficie: ambas skills y el test nuevo en Files. Los otros dos archivos en Scope son acumulados del tramo 3, no editarlos. No tocar runtime, Git, repos reales, seguridad, instalación ni tests existentes.

## Decisions already taken
- D-01 a D-09; D-09 confirmado por la persona tras la evaluación en `workspace.md`.
- Executor: builder, because the work changes coordinated skills and needs tests; it requires no credentials or production.

## Scope
`core/skills/define-project/SKILL.md`, `core/skills/prepare-project/SKILL.md`, `tests/planner-validation/workspace-definition.test.mjs`, `core/references/planner/planning.md`, `tests/planner-validation/classification.test.mjs`. Los dos últimos son acumulados del tramo 3, no editarlos. Evidencia en el plan. No editar tests existentes ni comandos de Git.

## Verification
`TMPDIR=/tmp ./verify` — aceptación completa (última corrida 447 s, con caché). Además `node --test tests/planner-validation/*.test.mjs tests/doctor/skill-inicializar.test.mjs tests/context-size/*.test.mjs` — exit 0. Pruebas estáticas no demuestran comportamiento real del modelo; evaluación pendiente en ítem 22.

## Steps
### Segment 4 — Story: preparar un workspace sin confundirlo con Git en la raíz
Context: `core/skills/define-project/SKILL.md:16` pregunta tipo; `core/skills/prepare-project/SKILL.md:86` trata workspace existente. D-09; `workspace.md`.
Edge cases: workspace declarado sin hijos, con hijos, raíz Git ya existente, raíz sin Git, persona dice sí o no, Git aún no confirmado, reglas `.gitignore` existentes, proyecto de un repo.
Contracts to keep: preguntar siempre repo/workspace; la persona ejecuta `git init`, nunca el agente. No crear hijos, ni borrar, mover o reescribir archivos de hijos; preservar contenido de `.gitignore`. Definición aprobada antes de continuar; inicialización `doctor --init --apply` solo con aprobación explícita. Mantener planes sin rama si la raíz no es repo y no reinstalar un kit existente.
Concrete example of the expected result: workspace declarado sin hijos: definir, esperar aprobación y preguntar si la raíz será repo; si responde no, no ejecutar Git ni fingir que hay rama. Si responde sí, pedir a la persona ejecutar `git init` y esperar confirmación. Si la raíz ya tiene Git no solicitar que lo reinicialice.
Do not touch: runtime, tests existentes, datos o repos reales, Git, seguridad ni contrato de doctor.
Files: `core/skills/define-project/SKILL.md`, `core/skills/prepare-project/SKILL.md`, `tests/planner-validation/workspace-definition.test.mjs`.
WHEN la persona declara o confirma un workspace THEN el flujo distingue la elección de tipo de la existencia de Git y conserva la decisión explícita sobre la raíz.
Acceptance:
- A6: Las dos skills aclaran que un workspace declarado puede tener raíz con o sin Git e hijos aún inexistentes, y que la detección no sustituye la elección; la pregunta de raíz propia se aplica también sin hijos cuando no existe Git, se espera aprobación y confirmación, y con Git existente no se reinicializa. Se preservan rechazos, hijos, `.gitignore` e inicialización del kit con autorización; check with `node --test tests/planner-validation/workspace-definition.test.mjs`; expect exit 0.
TODO:
- [ ] 4.1 Crear `tests/planner-validation/workspace-definition.test.mjs` con casos de A6; ejecutarlo antes de los cambios y guardar fallo por el contrato ausente. Check: `node --test tests/planner-validation/workspace-definition.test.mjs`; expect exit distinto de 0.
- [ ] 4.2 Aclarar estados y decisiones en `core/skills/define-project/SKILL.md` y `core/skills/prepare-project/SKILL.md`, sin alterar el contrato de doctor ni Git. Check: `node --test tests/planner-validation/workspace-definition.test.mjs`; expect exit 0.
- [ ] 4.3 Registrar evidencia en `changes/auditoria-planner/plan.md` y ejecutar regresiones. Check: `node --test tests/planner-validation/*.test.mjs tests/doctor/skill-inicializar.test.mjs tests/context-size/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/*.test.mjs tests/doctor/skill-inicializar.test.mjs tests/context-size/*.test.mjs` — level 1; expect exit 0; covers A6.

## Evidence
Tramos previos y sus huellas: `tramo-1.md`, `tramo-2.md`, `tramo-3.md`.

## Notes
Tramo 4 aprobado y sellado; builder bloqueó antes de editar por cambios acumulados sin commit del tramo 3. Tramos 1–3 revisados; pruebas estáticas no demuestran sesión real.
