---
status: done
format: 2
cobertura: 1
tramo-listo: 1
prueba-primero: 1
branch: feature/cierre-backlog
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: 61d2e01591833424
memoria: 1
---
# Cierre y limpieza del backlog

## Goal
B01.8 — Precisar para el planner el cierre y la limpieza de temas y subelementos, sin duplicar ni alterar las garantías de B01.4.

## Request
1. Precisar condiciones para completar o retirar temas y subelementos, tratamiento de pendientes y conservación de evidencia y trazabilidad; coordinar con B01.4.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: cierre, pendientes y limpieza trazable | done | segment 1 |

## Exploration
La persona confirmó un solo repositorio y D-01. `TODO.md` es el backlog principal; B01.8 está pendiente y B01.4 consta completado en `changes/done/formato-backlog/plan.md`. `core/references/planner/planning.md` ya exige evidencia, autorización, conservación de códigos y retiro conjunto solo después de completar y verificar todo; las pruebas de `tests/planner-validation/backlog.test.mjs` lo protegen. Precisar la distinción entre partes completas, pendientes e inciertas al conciliar, sin convertir casillas en evidencia. Línea base: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs` pasó 15/15; son pruebas estáticas, no una sesión real. `./verify` no ejecutado en exploración. `TODO.md` tiene cambios previos sin commit; `changes/kit-run/handoff.md` y `state.json` están sin seguimiento: conservarlos.
Superficie: Cambia `core/references/planner/planning.md` y una nueva regresión. Puede cambiar cómo el planner propone la conciliación del backlog; dependen `tests/planner-validation/backlog.test.mjs`, `tests/planner-validation/reglas-subelementos.test.mjs` y las pruebas vecinas. No tocar backlog real, pruebas existentes, instaladores ni `verify`.

## Evaluation
Precisar el flujo existente evita una skill duplicada; riesgo alto por cambiar instrucciones operativas, con pruebas estáticas que no demuestran comportamiento en sesión real. Sin diseño de pantallas: no hay interfaz.

## Decisions already taken
- D-01
- Executor: builder, porque no es cambio pequeño; requisitos, contexto, comandos y expectativas están disponibles, sin credenciales ni despliegue.

## Scope
`core/references/planner/planning.md` (conciliación y limpieza del backlog), `tests/planner-validation/cierre-backlog.test.mjs` (regresión nueva) y registros `changes/cierre-backlog/`. No modificar `TODO.md`, otros backlogs, pruebas existentes, instaladores ni `verify`; no cambiar MoSCoW, autorización o reglas de retirada conjunta.

## Verification
`node --test tests/planner-validation/cierre-backlog.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs && ./verify` — regresiones y aceptación completa; exit 0.

## Steps
### Segment 1 — Story: cierre y limpieza trazables
Context: `core/references/planner/planning.md:9`, párrafo sobre backlog; `tests/planner-validation/backlog.test.mjs:61`, pruebas de evidencia y limpieza. B01.4 estableció retiro conjunto autorizado y conservación en planes cerrados.
Edge cases: evidencia ausente o contradictoria; parte pendiente o diferida; autorización ausente; tema sin subelementos. No inventar evidencia ni borrar pendientes.
Contracts to keep: autorización para editar, evidencia contrastada, códigos no reutilizados, retiro conjunto solo con todo completo y verificado, planes cerrados con códigos, nombres, resultados y evidencia.
Concrete example of the expected result: si B01.1 está verificado y B01.2 sigue pendiente, proponer reflejar B01.1 con evidencia, conservar B01.2 y no retirar B01; sin autorización no editar.
Do not touch: ver exclusiones en Scope.
Files: `core/references/planner/planning.md`, `tests/planner-validation/cierre-backlog.test.mjs`.
WHEN se revisa el cierre de un tema THEN el planner distingue las partes verificadas de las pendientes o inciertas y propone limpieza trazable solo cuando procede (A1).
Acceptance:
- A1: la guía indica proponer completar cada parte solo con evidencia contrastada; mantener visibles partes pendientes, diferidas o inciertas y no retirar el tema mientras existan; proponer retirar tema y subelementos juntos únicamente cuando todo esté completo y verificado y la persona autorice; conservar códigos, nombres, resultados y evidencia en planes cerrados y nunca reutilizar códigos. Sin autorización no editar; check with `node --test tests/planner-validation/cierre-backlog.test.mjs`; expect exit 0. Falla antes: `node --test tests/planner-validation/cierre-backlog.test.mjs`; esperado exit distinto de 0 tras crear la prueba y antes de cambiar la guía.
TODO:
- [ ] 1.1 Crear regresión de A1; Check: `node --test tests/planner-validation/cierre-backlog.test.mjs`; expect exit distinto de 0 antes de editar la guía.
- [ ] 1.2 Precisar cierre y limpieza en la guía sin debilitar garantías; Check: `node --test tests/planner-validation/cierre-backlog.test.mjs`; expect exit 0.
- [ ] 1.3 Comprobar regresiones existentes; Check: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/cierre-backlog.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs` — level 1; exit 0; covers A1.

## Evidence
- Regresión nueva: antes de modificar la guía, `node --test tests/planner-validation/cierre-backlog.test.mjs` falló como se esperaba (dos requisitos nuevos ausentes); después pasó 3/3.
- Regresiones existentes: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs` pasó 21/21.
- Verificación durante construcción: `./verify --cambios` — VERIFY OK.
- Verificación final del segmento: `node --test tests/planner-validation/cierre-backlog.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs && ./verify` — 24/24 pruebas, VERIFY OK (40 pasos). `kit-verificado.mjs estado --nivel aceptacion`: Fingerprint: 6468f854625e.

## Notes
- Revisión APPROVED: A1 cumple D-01; cambios dentro del alcance, sin pruebas existentes modificadas. Las pruebas son estáticas, no una sesión real. Redundancia menor en la frase de retirada y autorización: preserva comprobaciones literales existentes; no bloquea.
