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
approved_hash: c7fc8b8928c921ca
---
# Mejoras del planner
Excepción de tamaño: cobertura de 23 requisitos y recuperación del verify fallido sin perder evidencia del tramo activo.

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
| 2 | A6 Workspace declarado y Git en la raíz | done | tramo-4.md |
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
| 10 | A7 Fin de comando largo | done | tramo-4.md |
| 10 | — Resto de recuperación | pending | segment 6 |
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

Superficie: skills, detector y sus pruebas nuevas en Files. Dos archivos acumulados en Scope no se editan. No tocar runtime, Git, repos reales, seguridad, instalación ni tests existentes.

## Decisions already taken
- D-01 a D-10; D-10 autoriza investigar D4 primero (`fallo-d4.md`).
- Executor: builder, because the work changes coordinated skills and needs tests; it requires no credentials or production.

## Scope
`core/skills/define-project/SKILL.md`, `core/skills/prepare-project/SKILL.md`, `tests/planner-validation/workspace-definition.test.mjs`, `tools/run/pegado.mjs`, `tests/kit-run/long-command-regression.test.mjs`, `core/references/planner/planning.md`, `tests/planner-validation/classification.test.mjs`, `core/agents/planner.md`, `tests/planner-validation/empty-project.test.mjs`, `tests/planner-validation/exploration.test.mjs`. Los cinco últimos son acumulados, no editarlos. No editar tests existentes ni comandos Git.

## Verification
`TMPDIR=/tmp ./verify` — aceptación completa (última corrida 447 s, con caché). Además `node --test tests/planner-validation/*.test.mjs tests/doctor/skill-inicializar.test.mjs tests/context-size/*.test.mjs` — exit 0. Pruebas estáticas no demuestran comportamiento real del modelo; evaluación pendiente en ítem 22.

## Steps
### Segment 4 — Story: preparar un workspace sin confundirlo con Git en la raíz
Context: `core/skills/define-project/SKILL.md:16` pregunta tipo; `core/skills/prepare-project/SKILL.md:86` trata workspace existente. D-09; `workspace.md`.
Edge cases: workspace sin hijos o con hijos, raíz Git o worktree `.git` archivo, respuesta sí/no, confirmación pendiente, `.gitignore` existente; fin de verify, sondeos y timeout.
Contracts to keep: preguntar siempre repo/workspace; la persona ejecuta `git init`, nunca el agente. No crear hijos, ni borrar, mover o reescribir archivos de hijos; preservar contenido de `.gitignore`. Definición aprobada antes de continuar; inicialización `doctor --init --apply` solo con aprobación explícita. Mantener planes sin rama si la raíz no es repo y no reinstalar un kit existente.
Concrete example of the expected result: workspace sin hijos: tras aprobar definición, preguntar por raíz; no conserva ausencia de rama, sí pide `git init` a la persona y espera confirmación. Si ya tiene Git no reinicializar.
Do not touch: runtime, tests existentes, datos reales, Git, seguridad ni contrato de doctor. El único cambio del detector permitido es el de A7.
Files: `core/skills/define-project/SKILL.md`, `core/skills/prepare-project/SKILL.md`, `tests/planner-validation/workspace-definition.test.mjs`, `tools/run/pegado.mjs`, `tests/kit-run/long-command-regression.test.mjs`.
WHEN la persona declara o confirma un workspace THEN el flujo distingue la elección de tipo de la existencia de Git y conserva la decisión explícita sobre la raíz.
Acceptance:
- A6: Las dos skills aclaran que un workspace declarado puede tener raíz con o sin Git e hijos aún inexistentes, y que la detección no sustituye la elección; la pregunta de raíz propia se aplica también sin hijos cuando no existe Git, se espera aprobación y confirmación, y con Git existente no se reinicializa. Se preservan rechazos, hijos, `.gitignore` e inicialización del kit con autorización; check with `node --test tests/planner-validation/workspace-definition.test.mjs`; expect exit 0.
- A7: Un comando largo declarado terminado reinicia el plazo sin avance; no exime indefinidamente ni convierte sondeos en avance; check with `node --test tests/kit-run/long-command-regression.test.mjs`; expect exit 0.
TODO:
- [x] 4.0 Crear `tests/kit-run/long-command-regression.test.mjs`: caso determinista de comando largo abierto, finalizado, plazo agotado y sondeos; registrar fallo anterior. Corregir `tools/run/pegado.mjs` conservando la prueba D4 existente. Check: `node --test tests/kit-run/long-command-regression.test.mjs tests/kit-run/pegado.test.mjs`; expect exit 0.
- [x] 4.1 Crear `tests/planner-validation/workspace-definition.test.mjs` con casos de A6; fallo anterior registrado en Evidence. Check: `node --test tests/planner-validation/workspace-definition.test.mjs`; expect exit distinto de 0.
- [x] 4.2 Corregir detección de raíz Git como directorio o archivo `.git` en `core/skills/define-project/SKILL.md` y `core/skills/prepare-project/SKILL.md`; cubrir worktree en test nuevo, sin alterar contrato de doctor ni Git. Check: `node --test tests/planner-validation/workspace-definition.test.mjs`; expect exit 0.
- [x] 4.3 Registrar evidencia en `changes/auditoria-planner/plan.md` y ejecutar regresiones. Check: `node --test tests/planner-validation/*.test.mjs tests/doctor/skill-inicializar.test.mjs tests/context-size/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/kit-run/long-command-regression.test.mjs tests/kit-run/pegado.test.mjs tests/planner-validation/*.test.mjs tests/doctor/skill-inicializar.test.mjs tests/context-size/*.test.mjs` — level 1; expect exit 0; covers A6, A7.

## Evidence
Aceptación: `TMPDIR=/tmp ./verify` — VERIFY OK, 183 s, 13 ejecutados y 27 reutilizados, huella `287d29912144`.
Tramos 1–3: `tramo-1.md`, `tramo-2.md`, `tramo-3.md`. Tramo 4 parcial y fallo D4: `tramo-4-evidencia.md`, `fallo-d4.md`.
A7 / 4.0:
$ node --test tests/kit-run/long-command-regression.test.mjs tests/kit-run/pegado.test.mjs
exit 0 (12/12; D4 mantenido, fin de comando largo válido reinicia el plazo y el tope limita ese reinicio).
A6 / 4.1:
$ node --test tests/planner-validation/workspace-definition.test.mjs
exit 0 (2/2; incluye detección Git raíz con .git archivo o directorio según `[ -e .git ]`).
A6 / 4.2:
$ node --test tests/planner-validation/workspace-definition.test.mjs
exit 0 (2/2; la comprobación estática exige `[ -e .git ]` para detectar directorio y archivo de worktree).
A6 / 4.3:
$ node --test tests/planner-validation/*.test.mjs tests/doctor/skill-inicializar.test.mjs tests/context-size/*.test.mjs
exit 0 (39/39; pasan validaciones, skills y límites de contexto).
Segment verification:
$ node --test tests/kit-run/long-command-regression.test.mjs tests/kit-run/pegado.test.mjs tests/planner-validation/*.test.mjs tests/doctor/skill-inicializar.test.mjs tests/context-size/*.test.mjs
exit 0 (51/51; A6 y A7 cubiertos).
Comprobación en desarrollo:
$ ./verify --cambios
VERIFY OK; Fingerprint: 287d29912144 (40 pasos, 11 ejecutados, 6 reutilizados, 23 no afectados).

## Notes
- APPROVED tramo 4; puerta de tramo exit 0. Registro retrospectivo de cierre del tramo 3 y cierre del 4: `tramo-4.md`. Plan completo parcial.
- D-11: archivos acumulados y sintaxis normalizados para verificadores, sin cambiar aceptación.
- Incidencia inicial: `node --test tests/kit-run/long-command-regression.test.mjs tests/kit-run/pegado.test.mjs` falló 2/12 antes del cambio (la nueva regresión mostró ausencia de reinicio al terminar y falta de límite); corregida la causa plausible y prueba pasa 12/12. `fallo-d4.md` advierte que la causa de la huella 16d61d5499b6 no quedó demostrada; no se repitió `./verify` con esa huella.
- Checkpoint tramo 4: cambios en `tools/run/pegado.mjs`, test nuevo A7, ambas skills y test A6. Se reinicia el reloj al completar un largo declarado solo si su duración no supera el tope; los sondeos no son avance y vuelven a activar detección. Git raíz usa `[ -e .git ]` para cubrir archivo de worktree y directorio. Segment verification 51/51 y `./verify --cambios` pasó (huella 287d29912144). Sin sesión real del modelo comprobada.
