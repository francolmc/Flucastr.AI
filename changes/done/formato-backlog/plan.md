---
status: done
format: 2
cobertura: 1
tramo-listo: 1
branch: feature/formato-backlog
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: 722ca69f68ca029a
memoria: 1
---
# Formato común del backlog

## Goal
Dar al planner un formato común y un ciclo de vida trazable para el backlog, sin migrar ni borrar información sin autorización.

## Request
1. Que el planner tenga claro un formato de TODO.md siempre igual en todos los proyectos; evaluar una skill.
2. Codificar tareas principales y subelementos y asociar esos códigos y nombres a los planes.
3. Al completar una tarea principal y todos sus subelementos, retirarlos de TODO.md para mantenerlo limpio.
4. Conservar trazabilidad y evidencia; mantener un contador persistente para no reutilizar códigos; adaptar backlogs existentes solo con permiso.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: formato y referencia compartida | done | segment 1 |
| 2 | A1, A2: códigos y enlace a planes | done | segment 1 |
| 3 | A2: limpieza autorizada tras verificación | done | segment 1 |
| 4 | A1, A2: contador, evidencia y adaptación autorizada | done | segment 1 |

## Exploration
La persona confirmó un solo repositorio y D-01 a D-04. `core/references/planner/planning.md` exige hoy no asumir formato universal; `tests/planner-validation/backlog.test.mjs` lo fija explícitamente. La nueva decisión sustituye solo esa restricción, no las demás salvaguardas. Línea base: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs`, 13/13; `./verify` no ejecutado. `TODO.md` ya tiene cambios autorizados anteriores a este plan, sin commit; preservarlos y excluirlos del alcance. Base de comparación: `main`, distinguiendo ese diff previo del resultado del builder.
Superficie: Cambia `core/references/planner/planning.md` (reglas operativas) y `tests/planner-validation/backlog.test.mjs` (regresión). Puede cambiar el comportamiento de planificación y cierre en proyectos instalados; pruebas vecinas `tests/planner-validation/exploration.test.mjs` y `tests/planner-validation/project-purpose.test.mjs` lo comprueban. No tocar `TODO.md`, planes existentes, instaladores, skills, plantillas ni `verify`; no instalar ni ejecutar una sesión real en esta historia.

## Evaluation
Referencia existente frente a skill: menor costo y menos duplicación; se preserva la decisión previa de no crear skill. Se omitieron diseño de pantallas e instalación porque no hay interfaz ni se pidió instalar. Riesgo alto: cambia el comportamiento operativo del planner y una regresión existente.

## Decisions already taken
- D-01, D-02, D-03, D-04
- Executor: builder, porque no es un cambio pequeño; requisitos, archivos y comprobaciones están disponibles sin credenciales ni despliegue.

## Scope
`core/references/planner/planning.md`, `tests/planner-validation/backlog.test.mjs` y registros de este cambio en `changes/formato-backlog/`. No modificar ni migrar ningún backlog real; conservar el diff previo de `TODO.md`. No debilitar pruebas ni garantías salvo sustituir la afirmación incompatible de ausencia de formato universal por las garantías nuevas aprobadas.

## Verification
`node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs && ./verify` — pruebas focalizadas y aceptación completa; exit 0 (≈10 min, estimación no medida).

## Steps
### Segment 1 — Story: usar un backlog común trazable
Context: `core/references/planner/planning.md:9` contiene las reglas actuales; `tests/planner-validation/backlog.test.mjs:7` verifica contrato y salvaguardas.
Edge cases: backlog existente no conforme o con conflictos se conserva sin migración automática; contador y códigos no se reutilizan tras limpiar; trabajo pendiente o evidencia incierta impide retirar el tema.
Contracts to keep: backlog como datos; priorización, partes diferidas, estado incierto, autorización para crear, adaptar o editar; no marcar completado sin evidencia; no retirar ni debilitar las demás garantías.
Concrete example of the expected result: `Próximo código: B02`, `- [ ] B01 — Tema`, `  - [ ] B01.1 — Parte`; plan cita B01 y B01.1 y nombres; tras completar y verificar todo, se propone retirar B01 con evidencia conservada y autorización.
Do not touch: `TODO.md`, instaladores, otras pruebas y skills.
Files: `core/references/planner/planning.md`, `tests/planner-validation/backlog.test.mjs`.
WHEN el planner propone o usa un backlog THEN aplica el formato común y propone adaptación autorizada sin migrar automáticamente (A1).
WHEN planifica o cierra trabajo THEN enlaza códigos y nombres, conserva evidencia y propone limpieza solo al completar y verificar todo con autorización (A2).
Acceptance:
- A1: formato Markdown con prioridades y estados visibles, códigos B con número creciente y subelementos anidados, contador persistente del próximo tema y no reutilización; adaptación sin pérdida y solo autorizada; check with `node --test tests/planner-validation/backlog.test.mjs`; expect exit 0.
- A2: planes citan códigos y nombres; cierre conserva códigos, resultados y evidencia en planes cerrados; propone retirar tema y subelementos juntos solo cuando todos estén completos y verificados y la persona autorice; check with `node --test tests/planner-validation/backlog.test.mjs`; expect exit 0.
TODO:
- [ ] 1.1 Actualizar `tests/planner-validation/backlog.test.mjs` para A1 y A2, sustituyendo solo la incompatibilidad explícita y manteniendo las demás garantías. Check: `node --test tests/planner-validation/backlog.test.mjs`; expect exit distinto de 0 antes de modificar la referencia; registrar salida.
- [ ] 1.2 Actualizar `core/references/planner/planning.md` para A1 y A2 y conservar las salvaguardas. Check: `node --test tests/planner-validation/backlog.test.mjs`; expect exit 0.
- [ ] 1.3 Comprobar regresiones vecinas. Check: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs` — level 1; exit 0; covers A1, A2.

## Evidence
- 1.1 — `node --test tests/planner-validation/backlog.test.mjs` initially passed 8/8. After adding A1/A2 expectations, the same command exited 1 as required before changing the reference (new-format/link assertions failed against the old guidance).
- 1.2 — `node --test tests/planner-validation/backlog.test.mjs`: exit 0, 10/10 passed after updating the shared planner reference.
- 1.3 / segment — `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs`: exit 0, 15/15 passed.
- `./verify --cambios`: exit 0 (`VERIFY OK`), Fingerprint: 588dac3cf4e3.
- Verification — `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs && ./verify`: exit 0, 15/15 focused tests and `VERIFY OK`; Fingerprint: 588dac3cf4e3.

## Notes
Revisión final: APPROVED. A1 y A2 revisados contra D-01 a D-04 y diff en alcance; evidencia de aceptación vigente: Fingerprint 588dac3cf4e3. Sin prueba de sesión real ni instalación, excluidas del alcance.
Checkpoint segment 1 complete: changed `core/references/planner/planning.md` and `tests/planner-validation/backlog.test.mjs`; reference now defines the common coded format, persistent counter, authorized adaptation/cleanup and plan evidence retention. Focused verification and full `./verify` passed; no TODO.md or existing backlog was changed. No residual behavior was tested in a live planning session.
