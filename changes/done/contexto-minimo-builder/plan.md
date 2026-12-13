---
status: done
format: 2
cobertura: 1
tramo-listo: 1
prueba-primero: 1
branch: feature/contexto-minimo-builder
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: 692b7c83adba620b
memoria: 1
---
# Contexto mínimo para el builder

## Goal
B05.1 — Reunir la información mínima que el planner debe hacer accesible al builder para ejecutar una historia sin adivinar, sin duplicar instrucciones ni perder garantías.

## Request
1. Reunir lo mínimo necesario para el builder —resultado, alcance, contexto aplicable, dependencias, criterios y comprobaciones— sin cambiar sus instrucciones internas ni eliminar garantías.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: información mínima accesible y garantías conservadas | done | segment 1 |

## Exploration
La persona confirmó un único repositorio y D-01. `TODO.md` B05.1 sigue pendiente; B05.3 ya admite referencias precisas. La plantilla `core/skills/plan-change/references/template.md` enumera campos y `core/skills/plan-change/references/rules.md` contiene el test de ejecutabilidad, pero no reúne explícitamente las categorías acordadas. `core/skills/plan-change/SKILL.md` remite a rules antes de escribir; su límite es 6144 bytes y mide 6117. Las plantillas idénticas miden 3066 de 3072 bytes. La prueba focalizada `node --test tests/planner-validation/handoff-documents.test.mjs tests/planner-validation/plan-sin-duplicacion.test.mjs tests/context-size/sizes.test.mjs` pasó 16/16; no se corrió `./verify` en exploración. Las pruebas estáticas no demuestran una sesión real.
Superficie: Cambia `core/skills/plan-change/references/rules.md` y una prueba nueva. Puede cambiar la preparación de planes; los consumidores incluyen la skill, las plantillas, `tests/builder-contract.mjs`, `tests/contracts/coherence.test.mjs` y `tests/planner-validation/verification-cache.test.mjs`. No tocar las plantillas, instrucciones del builder, `TODO.md`, instaladores ni `verify`.

## Evaluation
Se recomienda reunir categorías en la referencia ya leída al planificar, sin añadir campos obligatorios ni duplicar el protocolo. Frente a ampliar plantillas casi al límite, cuesta menos y evita alterar su formato; el riesgo es que pruebas estáticas no prueban comportamiento real. Sin pantallas: se omite diseño de experiencia.

## Decisions already taken
- D-01
- Executor: builder, porque el cambio de instrucciones operativas requiere regresión; contexto y comandos son accesibles sin credenciales ni despliegue.

## Scope
`core/skills/plan-change/references/rules.md` (guía de planificación), `tests/planner-validation/contexto-minimo-builder.test.mjs` (regresión nueva), registros `changes/contexto-minimo-builder/`. No alterar instrucciones internas del builder, plantillas, pruebas existentes, backlog, instaladores ni `verify`; no retirar ni debilitar garantías existentes.

## Verification
`node --test tests/planner-validation/contexto-minimo-builder.test.mjs tests/planner-validation/handoff-documents.test.mjs tests/planner-validation/plan-sin-duplicacion.test.mjs tests/planner-validation/verification-cache.test.mjs tests/contracts/coherence.test.mjs tests/context-size/sizes.test.mjs && node tests/builder-contract.mjs && ./verify` — regresiones de instrucciones y aceptación completa; exit 0.

## Steps
### Segment 1 — Story: preparar información suficiente para el builder
Context: `core/skills/plan-change/references/rules.md:24` y `core/skills/plan-change/references/rules.md:27`; la skill remite a esta referencia antes de escribir un plan.
Edge cases: información inaccesible o inaplicable; referencias ambiguas; dependencias externas; instrucciones irrelevantes; un plan que ya contiene el dato; preservar el test de ejecutabilidad y requisitos previos.
Contracts to keep: no exigir repetición ni campos nuevos; mantener revisión humana de suficiencia, rutas y dependencias, comportamiento de plantillas, garantías y frases comprobadas; instrucciones operativas en inglés.
Concrete example of the expected result: un plan identifica el resultado, archivos permitidos, contexto accesible, dependencia externa si aplica y criterio con comando y resultado; una referencia precisa al dato ya escrito basta.
Do not touch: ver exclusiones en Scope.
Files: `core/skills/plan-change/references/rules.md`, `tests/planner-validation/contexto-minimo-builder.test.mjs`.
WHEN el planner prepara el traspaso de una historia THEN dispone de una guía reunida del mínimo necesario para que el builder pueda ejecutarla sin adivinar (A1).
Acceptance:
- A1: la guía reúne resultado, alcance y exclusiones, contexto y prerrequisitos accesibles, dependencias y contratos aplicables, criterios observables y comprobaciones con resultados esperados; admite referencias precisas sin duplicar ni debilitar garantías; check with `node --test tests/planner-validation/contexto-minimo-builder.test.mjs`; expect exit 0. Falla antes: `node --test tests/planner-validation/contexto-minimo-builder.test.mjs`; esperado exit distinto de 0 tras crear la prueba y antes de cambiar la guía.
TODO:
- [ ] 1.1 Crear prueba de A1; Check: `node --test tests/planner-validation/contexto-minimo-builder.test.mjs`; expect exit distinto de 0 antes de editar la guía.
- [ ] 1.2 Reunir la guía en `rules.md` conservando garantías; Check: `node --test tests/planner-validation/contexto-minimo-builder.test.mjs`; expect exit 0.
- [ ] 1.3 Comprobar consumidores y límites; Check: `node --test tests/planner-validation/handoff-documents.test.mjs tests/planner-validation/plan-sin-duplicacion.test.mjs tests/planner-validation/verification-cache.test.mjs tests/contracts/coherence.test.mjs tests/context-size/sizes.test.mjs && node tests/builder-contract.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/contexto-minimo-builder.test.mjs tests/planner-validation/handoff-documents.test.mjs tests/planner-validation/plan-sin-duplicacion.test.mjs tests/planner-validation/verification-cache.test.mjs tests/contracts/coherence.test.mjs tests/context-size/sizes.test.mjs && node tests/builder-contract.mjs` — level 1; exit 0; covers A1.

## Evidence

- 1.1: La prueba nueva falló antes de editar la guía, con 0/2 passing (faltaba la información mínima y el criterio de referencias).
- 1.2: `node --test tests/planner-validation/contexto-minimo-builder.test.mjs` pasó, 2/2.
- 1.3: El conjunto de consumidores y contratos pasó, 21 tests; `node tests/builder-contract.mjs` terminó con `ok`.
- Verificación del tramo: conjunto declarado pasó, 23 tests; `node tests/builder-contract.mjs` pasó; `./verify` terminó con `VERIFY OK` (40 pasos).

## Notes
- Revisión final: APPROVED. A1 cumple D-01; alcance y garantías conservados. Aceptación válida: Fingerprint `b33399dea183`.
- Hallazgo menor: la regresión comprueba texto estáticamente; no demuestra el comportamiento en una sesión real.
- Cierre: `TODO.md` actualizado con autorización; `./verify` pasó con Fingerprint `1e412d3b2abf` (4 pasos ejecutados, 36 reutilizados). Se revirtió un añadido a `AGENTS.md` que superaba su límite; comprobación de tamaño posterior 9/9.
