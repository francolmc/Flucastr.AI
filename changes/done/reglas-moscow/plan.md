---
status: done
format: 2
cobertura: 1
tramo-listo: 1
prueba-primero: 1
branch: feature/reglas-moscow
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: 31e33e8f7ce1fbcf
memoria: 1
---
# Reglas MoSCoW opcionales

## Goal
B01.6 — Precisar cómo el planner propone y revisa prioridades MoSCoW cuando el proyecto elige esa clasificación, sin imponerla a los demás proyectos.

## Request
1. Precisar las reglas MoSCoW: significado de cada categoría, asignación y revisión de prioridades y resolución de cambios de prioridad.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: categorías, asignación, revisión y cambios acordados | done | segment 1 |

## Exploration
La persona confirmó un solo repositorio y D-01, D-02. `TODO.md` es el backlog principal; B01.6 está pendiente y el propio backlog usa Must y Should respecto de una primera etapa. `core/references/planner/planning.md:9` exige prioridades visibles, herencia por subelemento salvo excepción y autorización antes de adaptar o editar; no impone MoSCoW ni define sus categorías. `tests/planner-validation/formato-minimo-backlog.test.mjs` protege que no se impongan categorías. Línea base: `node --test tests/planner-validation/formato-minimo-backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs tests/planner-validation/backlog.test.mjs` pasó 18/18; son pruebas estáticas, no sesión real. `./verify` no ejecutado en exploración.
Superficie: Cambia `core/references/planner/planning.md` y una regresión nueva. Puede cambiar cómo el planner propone y revisa prioridades en proyectos que eligen MoSCoW; dependen las pruebas citadas y `tests/planner-validation/cierre-backlog.test.mjs`. No tocar backlogs reales, pruebas existentes, instaladores ni `verify`.

## Evaluation
Guía opcional frente a imponer categorías: preserva los sistemas propios de cada proyecto y hace explícita la clasificación cuando se elige. Riesgo alto por cambiar instrucciones operativas; pruebas estáticas no prueban una sesión real. Sin diseño de pantallas: no hay interfaz.

## Decisions already taken
- D-01, D-02
- Executor: builder, porque no es cambio pequeño; requisitos, rutas y verificaciones son accesibles, sin credenciales ni despliegue.

## Scope
`core/references/planner/planning.md` (reglas MoSCoW opcionales), `tests/planner-validation/reglas-moscow.test.mjs` (regresión nueva) y registros `changes/reglas-moscow/`. No modificar `TODO.md`, otros backlogs, pruebas existentes, instaladores ni `verify`; no imponer MoSCoW ni reclasificar prioridades existentes.

## Verification
`node --test tests/planner-validation/reglas-moscow.test.mjs tests/planner-validation/formato-minimo-backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/cierre-backlog.test.mjs && ./verify` — regresiones y aceptación completa; exit 0.

## Steps
### Segment 1 — Story: prioridades comprensibles y acordadas
Context: `core/references/planner/planning.md:9` contiene reglas de prioridad y autorización; `tests/planner-validation/formato-minimo-backlog.test.mjs:22` protege la ausencia de categorías impuestas.
Edge cases: proyecto con otra clasificación; categoría sin etapa acordada; prioridad existente en discusión; subelemento con prioridad explícita. No reclasificar automáticamente ni inventar acuerdo.
Contracts to keep: prioridades visibles, propias del proyecto, herencia por subelemento salvo excepción, adaptación y edición solo con autorización, conservación de información y prioridades existentes.
Concrete example of the expected result: para una etapa de prueba, el planner propone Must para algo imprescindible y Could para algo conveniente; explica el motivo y conserva la prioridad anterior hasta que la persona confirme el cambio.
Do not touch: ver exclusiones en Scope.
Files: `core/references/planner/planning.md`, `tests/planner-validation/reglas-moscow.test.mjs`.
WHEN un proyecto elige MoSCoW THEN el planner propone y revisa prioridades por etapa con razones y acuerdo de la persona (A1).
Acceptance:
- A1: la guía mantiene MoSCoW opcional y define, para una etapa concreta: Must imprescindible para su resultado; Should importante pero no imprescindible; Could conveniente si hay capacidad; Won’t no se hará en esa etapa, revisable después. Indica proponer asignaciones y revisiones con motivos, considerar cambios de objetivo o contexto al revisar, conservar prioridad existente si hay desacuerdo o falta confirmación y pedir confirmación antes de editar; preserva las garantías existentes; check with `node --test tests/planner-validation/reglas-moscow.test.mjs`; expect exit 0. Falla antes: `node --test tests/planner-validation/reglas-moscow.test.mjs`; esperado exit distinto de 0 tras crear la prueba y antes de cambiar la guía.
TODO:
- [ ] 1.1 Crear regresión de A1; Check: `node --test tests/planner-validation/reglas-moscow.test.mjs`; expect exit distinto de 0 antes de editar la guía.
- [ ] 1.2 Precisar MoSCoW opcional y la revisión acordada; Check: `node --test tests/planner-validation/reglas-moscow.test.mjs`; expect exit 0.
- [ ] 1.3 Comprobar regresiones existentes; Check: `node --test tests/planner-validation/formato-minimo-backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/cierre-backlog.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/reglas-moscow.test.mjs tests/planner-validation/formato-minimo-backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/cierre-backlog.test.mjs` — level 1; exit 0; covers A1.

## Evidence

- 1.1: `node --test tests/planner-validation/reglas-moscow.test.mjs` antes de editar la guía salió distinto de cero (4 fallos esperados; confirma que la regresión detectaba la ausencia de las reglas).
- 1.2: `node --test tests/planner-validation/reglas-moscow.test.mjs` — exit 0, 4/4.
- 1.3: `node --test tests/planner-validation/formato-minimo-backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/cierre-backlog.test.mjs` — exit 0, 21/21.
- Segmento 1: `node --test tests/planner-validation/reglas-moscow.test.mjs tests/planner-validation/formato-minimo-backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/cierre-backlog.test.mjs` — exit 0, 25/25.
- Verification: `node --test tests/planner-validation/reglas-moscow.test.mjs tests/planner-validation/formato-minimo-backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/cierre-backlog.test.mjs && ./verify` — exit 0; VERIFY OK; Fingerprint: fe0844d0fa7d.

## Notes

Revisión APPROVED: A1 cumple D-01 y D-02; alcance y garantías vecinas conservados, sin pruebas existentes modificadas. Las pruebas son estáticas y no demuestran una sesión real.

Checkpoint segmento 1: cambiados `core/references/planner/planning.md`, `tests/planner-validation/reglas-moscow.test.mjs` y este registro. Se mantiene MoSCoW opcional; se definieron categorías por etapa y asignación/revisión con motivos, contexto y confirmación; regresiones segmentarias 25/25 y `./verify` pasaron. No se ejecutó ninguna acción fuera del segmento ni se hizo commit.
