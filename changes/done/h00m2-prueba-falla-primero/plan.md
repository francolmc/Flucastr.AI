---
status: done
format: 2
cobertura: 1
branch: feature/h00m2-prueba-falla-primero
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: 0b17b6d02f43ef65
---
# h00m2-prueba-falla-primero

## Goal
Evitar que un plan marcado acepte criterios de comportamiento probados sin exigir evidencia de fallo anterior al cambio.

## Request
1. Exigir Falla antes en A# con pruebas nuevas o modificadas bajo prueba-primero: 1; eximir revisión manual y verify general.
2. Emitir error identificando el A# y qué escribir; mantener planes sin marca.
3. Añadir la marca y el paso previo a la plantilla, sin tocar builder.
4. Demostrar fallo anterior, éxito posterior y pasar context-size y verify completo.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1, A3 | done | segment 1 |
| 2 | A1, A4 | done | segment 1 |
| 3 | A1, A6 | done | segment 1 |
| 4 | A2, A5, A6 | done | segment 1 |

## Exploration
Superficie: Cambia `scripts/review-plan.mjs`, `templates/plan.md`, `core/skills/plan-change/references/template.md` y pruebas en `tests/review-plan/`. Puede cambiar `core/skills/plan-change/SKILL.md` solo si una prueba lo exige y sin aumentar bytes. No tocar `core/agents/builder.md`, execute-plan, planner.md, `tools/verify/workspace-contracts.sh` ni `tools/verify/install-simulation.sh`: estos dos últimos exigen igualdad de plantillas. `tests/context-size/sizes.test.mjs` limita el tamaño de la referencia. Repositorio único confirmado; referencia de plantilla añadida al alcance por autorización explícita.

## Decisions already taken
- D-01, D-02
Executor: builder, solicitado y cambio no pequeño; requisitos, contexto, comprobaciones y exclusión de secretos y despliegue son accesibles.

## Scope
`scripts/review-plan.mjs`, `templates/plan.md`, `core/skills/plan-change/references/template.md`, `tests/review-plan/`; `core/skills/plan-change/SKILL.md` únicamente si una prueba lo exige, byte-neutral. No mover rutas ni modificar otras pruebas existentes o controles de verify.

## Verification
`./verify` — completo, esperado VERIFY OK y exit 0.

## Steps
### Segment 1 — Story: exigir prueba que falla primero
Files: `scripts/review-plan.mjs`, `templates/plan.md`, `core/skills/plan-change/references/template.md`, `tests/review-plan/prueba-primero.test.mjs`, `core/skills/plan-change/SKILL.md`
Dependencies: Node y entorno de `./verify`; la prueba nueva debe ejecutarse antes de editar el script.
Contracts to keep: planes sin marca mantienen resultados; sin debilitar pruebas ni controles. Rutas existentes no se mueven.
Convención D-02: exigir Falla antes para cualquier A# con comando `node --test`, salvo si su línea contiene literalmente «suite general sin pruebas nuevas o modificadas». La excepción expresa la declaración del autor; el revisor no puede comprobar su veracidad. Revisión manual y `./verify` general quedan exentos. La fórmula exige comando no vacío y «esperado exit distinto de 0» en la misma línea del A#; no basta el literal «Falla antes:» vacío. Ejemplo: un A1 marcado con `node --test tests/nueva.test.mjs` sin Falla antes produce exit 1 y un aviso que identifica A1 y la fórmula requerida.
Acceptance:
- A1: la marca exige en la línea de cada A# cuyo comando es `node --test` de prueba nueva o modificada `Falla antes: <comando contra el código sin el cambio>; esperado exit distinto de 0`; ausencia produce aviso de una línea con A# e instrucción; check `node --test tests/review-plan/*.test.mjs`; esperado exit 0.
- A2: la prueba nueva detecta el defecto ejecutada contra el script anterior, con evidencia de exit distinto de 0 antes y exit 0 después; check `node --test tests/review-plan/prueba-primero.test.mjs`; esperado exit 0 después.
- A3: revisión manual y `./verify` general pasan sin Falla antes; check `node --test tests/review-plan/*.test.mjs`; esperado exit 0.
- A4: sin marca no cambian los resultados; check `node --test tests/review-plan/*.test.mjs`; esperado exit 0.
- A5: límites de contexto respetados; check `node --test tests/context-size/*.test.mjs`; esperado exit 0.
- A6: plantillas idénticas contienen marca y ejemplo TODO previo; `./verify` completo termina VERIFY OK; check `./verify`; esperado exit 0.
TODO:
- [ ] Crear `tests/review-plan/prueba-primero.test.mjs` con casos negativos (también fórmula vacía), positivos, exenciones incluida D-02 y compatibilidad (A1, A2, A3, A4). Check: `node --test tests/review-plan/prueba-primero.test.mjs`; esperado exit distinto de 0 contra script sin editar; registrar salida y exit en Evidence antes de modificarlo.
- [ ] Implementar en `scripts/review-plan.mjs` la regla opt-in y diagnóstico (A1, A3, A4). Check: `node --test tests/review-plan/*.test.mjs`; esperado exit 0.
- [ ] Actualizar ambas plantillas `templates/plan.md` y `core/skills/plan-change/references/template.md` con marca y TODO «Antes de editar, corre <comando>: debe fallar; pega la salida en Evidence.» (A6). Check: `cmp templates/plan.md core/skills/plan-change/references/template.md && rg 'prueba-primero: 1|Antes de editar, corre' templates/plan.md`; esperado exit 0 y ambas líneas presentes.
- [ ] Comprobar `core/skills/plan-change/references/template.md` y límites (A5). Check: `node --test tests/context-size/*.test.mjs`; esperado exit 0.
- [ ] Ejecutar `./verify` completo (A6; duración según entorno). Check: `./verify`; esperado VERIFY OK y exit 0.
Segment verification: `./verify` — level 3; esperado exit 0; covers A1, A2, A3, A4, A5, A6; A2 requiere también la evidencia anterior.

## Evidence
- Comprobación del planner con la prueba actual y `scripts/review-plan.mjs` original de `git show HEAD:scripts/review-plan.mjs`, aislados bajo el registro del cambio: `node --test .../tests/review-plan/prueba-primero.test.mjs`; salida `tests 1`, `pass 0`, `fail 1`, `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: 0 !== 1`, `actual: 0`, `expected: 1`; exit 1. El directorio temporal se eliminó.
- Tras corrección del planner: `node --test tests/review-plan/*.test.mjs` 76/76, exit 0; `node --test tests/context-size/*.test.mjs` 11/11, exit 0; `./verify` VERIFY OK, fingerprint `fa9103bbc9a8` (17 pasos ejecutados, 23 reutilizados).
- Ejecución de esta reanudación, antes de corregir revisión: `node --test tests/review-plan/prueba-primero.test.mjs` terminó exit 1 (1 test failed); el caso format 1 sin `## Steps` esperaba aviso A1 y obtuvo exit 0. Esta salida se recuperó en la sesión actual; el stdout original de la ejecución anterior no está disponible, por tanto no se atribuye esta salida a aquella ejecución.
- Tras la corrección: `node --test tests/review-plan/prueba-primero.test.mjs` exit 0; cubre formato previo, exención explícita de `./verify`, revisión manual, excepción D-02 únicamente en la línea A# y compatibilidad sin marca.
- `node --test tests/review-plan/*.test.mjs`: exit 0, 76/76.
- `cmp templates/plan.md core/skills/plan-change/references/template.md && rg 'prueba-primero: 1|Antes de editar, corre' templates/plan.md`: exit 0; plantillas idénticas y marca/paso encontrados.
- `node --test tests/context-size/*.test.mjs`: exit 0, 11/11.
- `./verify --cambios`: VERIFY OK.
- `./verify --cambios`: VERIFY OK; Fingerprint: a8a13fa21ad1.
- `./verify`: VERIFY OK; Fingerprint: a8a13fa21ad1.
- `git diff --check`: exit 0.

## Notes
- Corrección 3a autorizada: regla también para format 3 y prueba correspondiente; A2 reproducido con el script original, sin modificarlo.
- Devuelto: defecto — tramo 1 — A1: `format: 3` evita la regla; A2: Evidence no muestra la salida contra el script anterior al cambio. Segundo fallo de revisión; sin relanzamientos automáticos.
- Revisión de retorno: la regla opt-in ahora se aplica también a A# de planes anteriores/globales sin `## Steps`; la excepción D-02 solo cuenta en la línea de criterio. Añadidos casos para formato previo, declaración en continuación y exención explícita de `./verify`.
- Evidencia de fallo primero recuperada en esta ejecución: suite nueva falló antes del cambio con exit 1; prueba y salida están descritas arriba. La salida original anterior no estaba disponible para recuperar.
- Checkpoint tramo 1 (segunda ejecución): cambios en `scripts/review-plan.mjs` y `tests/review-plan/prueba-primero.test.mjs`; pruebas focal y completas, context-size, identidad de plantillas, `./verify --cambios` y `./verify` pasan. Evidencia final: Fingerprint `a8a13fa21ad1`; sin tareas pendientes del segmento.
- `review-plan` detecta A# de historias format 2 por línea y continuaciones sangradas; exige cualquier texto entre acentos graves y resultado esperado o revisión manual, sin validar el binario.
- `tieneCobertura` activa cobertura solo con `cobertura: 1` en frontmatter; entonces analiza Request y Coverage e informa totales.
- La detección textual no decide si una prueba es nueva o modificada; aplica la convención D-02, confirmada por la persona.
