---
status: done
format: 2
cobertura: 1
tramo-listo: 1
prueba-primero: 1
branch: feature/documentacion-cierre-backlog
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: be57d636bf049805
memoria: 1
---
# Documentación antes de limpiar el backlog

## Goal
B01.11 — Precisar la revisión y actualización de la documentación pertinente antes de proponer retirar una funcionalidad principal y sus subelementos del backlog.

## Request
1. Al completar y verificar un tema principal y todos sus subelementos, revisar `AGENTS.md`, `README.md` y documentación pertinente; actualizar lo necesario antes de proponer limpiar el backlog, conservando evidencia y pidiendo autorización para retirarlo.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: revisión documental y limpieza con salvaguardas | done | segment 1 |

## Exploration
La persona confirmó este repositorio, D-01 y D-02. B01.11 está pendiente en `TODO.md`. `core/agents/planner.md` exige actualizar `AGENTS.md` al cierre y pedir permiso para documentación nueva; `core/references/planner/planning.md:9` exige conciliación con documentación, evidencia y retiro conjunto autorizado solo con todo completo y verificado, pero no especifica revisión de `README.md` y documentación pertinente antes de limpiar un tema. `tests/planner-validation/backlog.test.mjs`, `cierre-backlog.test.mjs` y `project-purpose.test.mjs` protegen garantías vecinas. Línea base de esas tres pruebas: 16/16; estáticas, no sesión real; `./verify` no ejecutado en exploración.
Superficie: Cambia `core/references/planner/planning.md` y una prueba nueva. Puede afectar la conciliación de backlogs y documentación en proyectos instalados; las pruebas citadas son dependientes directos. No tocar `core/agents/planner.md`, instrucciones del builder, backlogs reales, documentación de proyectos, pruebas existentes, instaladores ni `verify`.

## Evaluation
Precisar el flujo existente frente a crear una skill: evita duplicación y permite revisar documentos sin modificarlos por rutina. Riesgo alto por cambiar instrucciones operativas; pruebas estáticas no demuestran una sesión real. Sin diseño de pantallas: no hay interfaz.

## Decisions already taken
- D-01, D-02
- Executor: builder, porque no es cambio pequeño; contexto, archivos y comprobaciones están disponibles sin credenciales ni despliegue.

## Scope
`core/references/planner/planning.md` (revisión documental antes de limpieza), `tests/planner-validation/documentacion-cierre-backlog.test.mjs` (regresión nueva) y registros `changes/documentacion-cierre-backlog/`. No modificar `TODO.md`, documentación real, `core/agents/planner.md`, instrucciones del builder, pruebas existentes, instaladores ni `verify`; no cambiar los permisos ni la verificación existentes.

## Verification
`node --test tests/planner-validation/documentacion-cierre-backlog.test.mjs tests/planner-validation/cierre-backlog.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/project-purpose.test.mjs && ./verify` — regresiones y aceptación completa; exit 0.

## Steps
### Segment 1 — Story: documentación consistente antes de retirar un tema
Context: `core/references/planner/planning.md:9` contiene conciliación y retiro; `core/agents/planner.md:41` establece permisos de documentación al cierre; `tests/planner-validation/cierre-backlog.test.mjs:12` protege retiro conjunto.
Edge cases: documentación ya actualizada, documento ausente, funcionalidad no aplicable a un documento, actualización necesaria no realizada, parte pendiente o evidencia incierta; no inventar evidencia, crear archivos sin permiso ni editar documentos sin seguir alcance y permisos.
Contracts to keep: todos los elementos completos y verificados, evidencia conservada en planes cerrados, retiro conjunto solo con autorización, backlog sin edición no autorizada, documentación nueva solo con permiso, límites de edición y verificación vigentes.
Concrete example of the expected result: tema y subelementos verificados; README refleja la funcionalidad, AGENTS requiere actualización y otra guía no aplica. Registrar revisión y actualizar AGENTS conforme a permisos antes de proponer retirar; si la actualización sigue pendiente, conservar el tema.
Do not touch: ver exclusiones en Scope.
Files: `core/references/planner/planning.md`, `tests/planner-validation/documentacion-cierre-backlog.test.mjs`.
WHEN un tema principal y todos sus subelementos están completos y verificados THEN el planner revisa y resuelve documentación pertinente antes de proponer su retiro autorizado (A1).
Acceptance:
- A1: la guía indica revisar los dos archivos nombrados en Request y la documentación existente pertinente contra la funcionalidad final antes de proponer limpieza; actualizar solo lo necesario conforme a alcance y permisos, registrar evidencia de revisión también si no hay cambios o no aplica, mantener tema y subelementos mientras falte actualización necesaria, pedir permiso antes de crear documentación nueva y conservar garantías de evidencia y autorización para retirar; check with `node --test tests/planner-validation/documentacion-cierre-backlog.test.mjs`; expect exit 0. Falla antes: `node --test tests/planner-validation/documentacion-cierre-backlog.test.mjs`; esperado exit distinto de 0 tras crear la prueba y antes de editar la guía.
TODO:
- [ ] 1.1 Crear regresión de A1; Check: `node --test tests/planner-validation/documentacion-cierre-backlog.test.mjs`; expect exit distinto de 0 antes de editar la guía.
- [ ] 1.2 Precisar revisión documental y salvaguardas en la guía; Check: `node --test tests/planner-validation/documentacion-cierre-backlog.test.mjs`; expect exit 0.
- [ ] 1.3 Comprobar regresiones existentes; Check: `node --test tests/planner-validation/cierre-backlog.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/project-purpose.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/documentacion-cierre-backlog.test.mjs tests/planner-validation/cierre-backlog.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/project-purpose.test.mjs` — level 1; exit 0; covers A1.

## Evidence
- 1.1: `node --test tests/planner-validation/documentacion-cierre-backlog.test.mjs` falló como se esperaba (exit 1) tras crear la prueba y antes de editar la guía; las aserciones identifican las reglas documentales ausentes.
- 1.2: `node --test tests/planner-validation/documentacion-cierre-backlog.test.mjs` — 5/5 pruebas pasan (exit 0); la guía ahora define revisión, actualización, evidencia, pendiente y permiso.
- 1.3: `node --test tests/planner-validation/cierre-backlog.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/project-purpose.test.mjs` — 16/16 pruebas pasan (exit 0).
- Verificación del segmento: `node --test tests/planner-validation/documentacion-cierre-backlog.test.mjs tests/planner-validation/cierre-backlog.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/project-purpose.test.mjs` — 21/21 pasan (exit 0).
- Verificación: `node --test tests/planner-validation/documentacion-cierre-backlog.test.mjs tests/planner-validation/cierre-backlog.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/project-purpose.test.mjs && ./verify` — exit 0, 21/21 pruebas y VERIFY OK; Fingerprint: d0c48c37291d.
- `./verify --cambios` — VERIFY OK; Fingerprint: d0c48c37291d.

## Notes
- Revisión APPROVED: A1 cumple D-01 y D-02; se preservan alcance, evidencia y autorización de limpieza. Las pruebas son estáticas y no demuestran una sesión real.
- Punto de control del segmento 1: modificados `core/references/planner/planning.md`, prueba nueva `tests/planner-validation/documentacion-cierre-backlog.test.mjs` y registros del plan. La guía añadió revisión documental previa a la limpieza y sus salvaguardas; pruebas del segmento 21/21 y verificación completa pasaron.
