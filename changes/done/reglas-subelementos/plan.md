---
status: done
format: 2
cobertura: 1
tramo-listo: 1
prueba-primero: 1
branch: feature/reglas-subelementos
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: 091f6dbcb0ebb528
memoria: 1
---
# Reglas de subelementos del backlog

## Goal
B01.7 — Precisar cómo el planner propone descomponer temas y registrar sus subelementos en el backlog común, sin perder partes ni imponer planes innecesarios.

## Request
1. Precisar cuándo descomponer, cómo numerar, información y estado de cada subelemento, herencia o prioridad propia y registro de dependencias.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: reglas de descomposición y registro de subelementos | done | segment 1 |

## Exploration
La persona confirmó este repositorio, D-01 y D-02. `TODO.md` B01.7 está pendiente; B01.5, B01.6, B01.8 y B01.9 siguen separados. `core/references/planner/planning.md:9` ya exige códigos de temas y subelementos, estados, conservar partes conocidas y diferidas y autorización para editar. No precisa cuándo dividir, información de cada parte ni prioridad heredada. Línea base `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs`: 16/16; `./verify` no ejecutado. Las pruebas son estáticas; una sesión real sigue pendiente en B01.1.
Superficie: Cambia `core/references/planner/planning.md` y una prueba nueva. Puede cambiar cómo el planner propone gestionar backlogs en proyectos instalados; `tests/planner-validation/backlog.test.mjs` y pruebas vecinas fijan salvaguardas. No tocar `TODO.md`, pruebas existentes, instaladores, backlogs externos, definición general de MoSCoW ni `verify`.

## Evaluation
Se recomienda precisar el flujo existente frente a crear una skill: evita duplicación y conserva autorización y trazabilidad. Riesgo alto por cambiar instrucciones operativas; pruebas estáticas no prueban una sesión real. Se omite diseño de pantallas porque no hay interfaz.

## Decisions already taken
- D-01, D-02
- Executor: builder, porque cambia instrucciones operativas y necesita una regresión; contexto y comandos accesibles, sin credenciales ni despliegue.

## Scope
`core/references/planner/planning.md` (reglas de backlog), `tests/planner-validation/reglas-subelementos.test.mjs` (regresión nueva), registros `changes/reglas-subelementos/`. No modificar backlogs reales, `TODO.md`, pruebas existentes, instaladores ni `verify`; no redefinir MoSCoW ni eliminar o debilitar garantías.

## Verification
`node --test tests/planner-validation/reglas-subelementos.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs && ./verify` — pruebas focalizadas y aceptación completa; exit 0.

## Steps
### Segment 1 — Story: subelementos útiles y rastreables
Context: `core/references/planner/planning.md:9`; `tests/planner-validation/backlog.test.mjs:52` protege partes conocidas y autorización.
Edge cases: parte diferida, dependencia ausente, prioridad propia, backlog no conforme o sin autorización; no inventar partes ni editar o migrar sin consentimiento.
Contracts to keep: conservar estados, partes conocidas y diferidas, evidencia, códigos y autorización existentes; no exigir plan por subelemento ni cambiar cierre o definición MoSCoW.
Concrete example of the expected result: B01 Must se divide si ayuda en B01.1 y B01.2, con descripción y estado; B01.2 hereda Must salvo prioridad propia explícita y declara su dependencia de B01.1 si existe. No se edita sin permiso.
Do not touch: ver exclusiones en Scope.
Files: `core/references/planner/planning.md`, `tests/planner-validation/reglas-subelementos.test.mjs`.
WHEN el planner propone dividir un tema THEN registra las partes distinguibles y su información sin perder prioridad ni dependencias (A1).
Acceptance:
- A1: la guía indica dividir solo cuando ayude, códigos de subelementos estables crecientes y no reutilizados, descripción y estado por parte, dependencias si existen, herencia de prioridad salvo excepción explícita y ausencia de plan obligatorio por parte; preserva garantías existentes; check with `node --test tests/planner-validation/reglas-subelementos.test.mjs`; expect exit 0. Falla antes: `node --test tests/planner-validation/reglas-subelementos.test.mjs`; esperado exit distinto de 0 tras crear la prueba y antes de cambiar la guía.
TODO:
- [ ] 1.1 Crear regresión para A1; Check: `node --test tests/planner-validation/reglas-subelementos.test.mjs`; expect exit distinto de 0 antes de editar la guía.
- [ ] 1.2 Precisar reglas en `planning.md` manteniendo salvaguardas; Check: `node --test tests/planner-validation/reglas-subelementos.test.mjs`; expect exit 0.
- [ ] 1.3 Comprobar regresiones existentes; Check: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/reglas-subelementos.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs` — level 1; exit 0; covers A1.

## Evidence
- 1.1: `node --test tests/planner-validation/reglas-subelementos.test.mjs` exit 1 before guide changes; regression fails for missing decomposition rules.
- 1.2: `node --test tests/planner-validation/reglas-subelementos.test.mjs` exit 0; 5 tests passed for useful splitting, known/deferred parts, codes, descriptions, states, dependencies, priority inheritance, no mandatory subplans, and authorization.
- 1.3: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs` exit 0; 16 tests passed.
- Segment verification: `node --test tests/planner-validation/reglas-subelementos.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs && ./verify` exit 0; 21 tests passed, `VERIFY OK`. Fingerprint: d3779bf52c8c.

## Notes
- Revisión final: APPROVED. A1 satisface D-01 y D-02, con alcance y salvaguardas conservados; aceptación vigente Fingerprint `d3779bf52c8c`.
- Hallazgo menor: `If none exists` queda alejado de su antecedente backlog; la misma frase aclara que se trata de crear uno. La regresión es estática, sin sesión real.
- Cierre: `TODO.md` actualizado con autorización; `./verify` pasó con Fingerprint `7c2e875067b4` (4 pasos ejecutados, 36 reutilizados).
- Step 1.1 Falla antes registrada: `node --test tests/planner-validation/reglas-subelementos.test.mjs` — exit 1, as expected before editing the guide.
- Checkpoint segment 1: updated `core/references/planner/planning.md` and added `tests/planner-validation/reglas-subelementos.test.mjs`; `./verify --cambios` and declared segment verification passed.
