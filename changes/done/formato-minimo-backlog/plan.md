---
status: done
format: 2
cobertura: 1
tramo-listo: 1
prueba-primero: 1
branch: feature/formato-minimo-backlog
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: 8ae78f47c034cfdd
memoria: 1
---
# Formato mínimo del backlog

## Goal
B01.5 — Precisar el formato común mínimo de los backlogs sin imponer secciones innecesarias ni alterar las tareas y prioridades propias de cada proyecto.

## Request
1. Precisar el formato común de todos los `TODO.md`: secciones, estados, códigos estables y presentación de prioridades, conservando las tareas y prioridades propias de cada proyecto.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: formato mínimo y conservación del contenido | done | segment 1 |

## Exploration
La persona confirmó un solo repositorio y D-01, D-02. `TODO.md` es el backlog principal; B01.5 está pendiente, B01.2 consta completado en `changes/done/formato-backlog/plan.md` y B01.6 queda separado. `core/references/planner/planning.md:9` ya exige Markdown, códigos estables, contador, estados y prioridades visibles, adaptación autorizada y preservación; no distingue secciones obligatorias de opcionales. `tests/planner-validation/backlog.test.mjs` y pruebas vecinas comprueban las garantías. Línea base: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs tests/planner-validation/cierre-backlog.test.mjs` pasó 18/18. Pruebas estáticas, no sesión real; `./verify` no ejecutado en exploración.
Superficie: Cambia `core/references/planner/planning.md` y una regresión nueva. Puede cambiar cómo el planner propone el formato en proyectos instalados; las pruebas citadas y `tests/planner-validation/exploration.test.mjs` son dependientes. No tocar backlogs reales, pruebas existentes, instaladores ni `verify`.

## Evaluation
Formato mínimo frente a secciones obligatorias: coherencia con menor costo y adaptación por proyecto. Se usa la referencia existente en vez de una skill duplicada. Riesgo alto por cambiar instrucciones operativas; pruebas estáticas no prueban sesión real. Sin diseño de pantallas: no hay interfaz.

## Decisions already taken
- D-01, D-02, D-03
- Executor: builder, porque no es cambio pequeño; requisitos, rutas y verificaciones son accesibles, sin credenciales ni despliegue.

## Scope
`core/references/planner/planning.md` (formato mínimo), `tests/planner-validation/formato-minimo-backlog.test.mjs` (regresión nueva), `AGENTS.md` (solo corrección de tamaño autorizada en D-03) y registros `changes/formato-minimo-backlog/`. No modificar `TODO.md`, otros backlogs, pruebas existentes, instaladores ni `verify`; no definir categorías MoSCoW ni cambiar prioridades de proyectos o reglas de limpieza.

## Verification
`node --test tests/planner-validation/formato-minimo-backlog.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs tests/planner-validation/cierre-backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs && ./verify` — regresiones y aceptación completa; exit 0.

## Steps
### Segment 1 — Story: formato común mínimo y adaptable
Context: `core/references/planner/planning.md:9` define el formato y salvaguardas; `tests/planner-validation/backlog.test.mjs:15` protege códigos, estados, prioridades y contador.
Edge cases: backlog existente con secciones adicionales, tareas o prioridades propias; formato distinto sin autorización; tema sin subelementos. No descartar información ni migrar automáticamente.
Contracts to keep: Markdown, contador persistente y códigos nunca reutilizados, estados y prioridades visibles, subelementos anidados cuando existan, prioridad heredada salvo excepción, edición y adaptación solo autorizadas, cierre y evidencia existentes.
Concrete example of the expected result: un backlog con `Próximo código: B02` y `- [ ] B01 — Must — Tema` cumple el mínimo sin título ni secciones extra; una sección adicional y prioridades existentes se conservan al proponer adaptación.
Do not touch: ver exclusiones en Scope.
Files: `core/references/planner/planning.md`, `tests/planner-validation/formato-minimo-backlog.test.mjs`, `AGENTS.md` (D-03).
WHEN el planner propone un formato común THEN distingue los elementos mínimos de las secciones opcionales y conserva contenido y prioridades del proyecto (A1).
Acceptance:
- A1: la guía exige contador, temas con códigos estables, estados y prioridades visibles y códigos estables de subelementos cuando existan; indica que título, contexto y secciones adicionales son opcionales; al proponer adaptación conserva tareas, prioridades y secciones existentes y espera autorización antes de editar. No impone categorías MoSCoW ni una sección obligatoria adicional; check with `node --test tests/planner-validation/formato-minimo-backlog.test.mjs`; expect exit 0. Falla antes: `node --test tests/planner-validation/formato-minimo-backlog.test.mjs`; esperado exit distinto de 0 tras crear la prueba y antes de cambiar la guía.
TODO:
- [ ] 1.1 Crear regresión de A1; Check: `node --test tests/planner-validation/formato-minimo-backlog.test.mjs`; expect exit distinto de 0 antes de editar la guía.
- [ ] 1.2 Precisar el mínimo y las secciones opcionales sin debilitar garantías; Check: `node --test tests/planner-validation/formato-minimo-backlog.test.mjs`; expect exit 0.
- [ ] 1.3 Comprobar regresiones existentes; Check: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs tests/planner-validation/cierre-backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/formato-minimo-backlog.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs tests/planner-validation/cierre-backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs` — level 1; exit 0; covers A1.

## Evidence

- 1.1: `node --test tests/planner-validation/formato-minimo-backlog.test.mjs` — salida distinta de cero esperada: regresión nueva falla contra la guía actual por no distinguir formato mínimo ni secciones opcionales.
- 1.2: `node --test tests/planner-validation/formato-minimo-backlog.test.mjs` — pasó, 3/3; valida mínimos, secciones opcionales, preservación/autorización y ausencia de requisitos MoSCoW.
- 1.3: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs tests/planner-validation/cierre-backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs` — pasó, 24/24; cubre regresiones relacionadas.
- Verificación del segmento: `node --test tests/planner-validation/formato-minimo-backlog.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs tests/planner-validation/cierre-backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs` — pasó, 27/27.
- Verificación final: `node --test tests/planner-validation/formato-minimo-backlog.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs tests/planner-validation/cierre-backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs && ./verify` — pasó, 27/27; `./verify` OK, 40 pasos (20 ejecutados, 20 reutilizados). Fingerprint: 62653dfcd476.

## Notes
- Revisión APPROVED: A1 cumple D-01 y D-02; D-03 fue autorizada y restaura el tamaño sin retirar la regla de la guía. Alcance y pruebas existentes conservados; regresiones estáticas, sin sesión real.
- Prueba Falla antes ejecutada antes de crearla: `node --test tests/planner-validation/formato-minimo-backlog.test.mjs` salió 1 porque el archivo aún no existía; salida: `Could not find 'tests/planner-validation/formato-minimo-backlog.test.mjs'`.
- Bloqueo de verificación completa: `./verify --cambios` y `node --test tests/planner-validation/formato-minimo-backlog.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs tests/planner-validation/cierre-backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs && ./verify` fallaron en el paso 23: `AGENTS.md mide 6316 bytes; el límite es 6144`. `wc -c AGENTS.md` y `git show main:AGENTS.md | wc -c` confirman 6316 bytes en esta rama y en `main`; archivo fuera del Scope, no modificado. Se dejó sin intentar la corrección fuera de alcance.
- Reanudación D-03: la persona autorizó retirar la línea redundante de `AGENTS.md`; corrección aplicada, prueba `node --test tests/context-size/sizes.test.mjs` pasó 9/9. El verify corregido pasó en este intento; se revisaron `AGENTS.md`, `core/references/planner/planning.md`, la regresión nueva y registros del cambio.
- Punto de control segmento 1: cambios en `AGENTS.md`, `core/references/planner/planning.md`, `tests/planner-validation/formato-minimo-backlog.test.mjs` y `changes/formato-minimo-backlog/`; regresiones 27/27 y verificación final completa exitosa (Fingerprint 62653dfcd476). No se tocó contenido de otros backlogs ni se hizo commit.
