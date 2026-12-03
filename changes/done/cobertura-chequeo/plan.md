---
status: done
format: 2
cobertura: 1
branch: feature/cobertura-chequeo
base: main
repos: [.]
executor: builder
segment: 3
continuity: continuous
type: code
---
# Cobertura de alcance (2/2): chequeo, cierre y documentación

## Goal
`review-plan` valida Request y Coverage en planes con `cobertura: 1`, emite la nota de totales, no cuenta los tramos hechos contra el tope, y `kit-close` no cierra un plan con filas `pending`. D-01 a D-05.

## Request
1. `review-plan` avisa (prefijo `cobertura:`): ítem sin fila, estado inválido, A# huérfano o fila que apunta a un A# inexistente, `dropped` sin motivo, sección faltante.
2. Los avisos no se explican: se corrigen o se pide `dropped`; va en `references/cobertura.md`, no en SKILL.md.
3. Nota `nota: cobertura N ítems · X in segment · Y done · Z pending: <nombres>` en stderr, salida 0 sin avisos; el planner la repite al pedir aprobación.
4. El tope de 3 tramos y 8 KB no falla por tramos hechos en `tramo-N.md`.
5. `tools/check/cierre.mjs`: con `cobertura: 1` y una fila `pending` no cierra; pruebas en `tests/kit-close/`.
6. Docs: `como-funciona.md` (línea de `review-plan` y de tamaños) y glosario (Request, Coverage); sin tocar `AGENTS.md`.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | avisos de cobertura, A1 | done | segment 1 |
| 3 | nota en stderr, A2 | done | segment 1 |
| 4 | tope de tramos hechos, A3 | done | segment 1 |
| 5 | cierre con pending, A4 | done | segment 2 |
| 2 | texto de reglas en referencias, A5 | done | segment 2 |
| 6 | docs y restricciones, A6, A7 | done | segment 3 |

## Exploration
Superficie:
- Cambia: `scripts/review-plan.mjs` (`tramoCount` en la línea ~170 usa `max(cabeceras, enlaces tramo-N.md)`: los enlaces de tramos hechos cuentan), `tools/check/cobertura.mjs` (nuevo, puro), `tools/check/cierre.mjs` (`revisarCierre`; la única entrada es `frontmatter`), `core/skills/plan-change/references/cobertura.md`, `core/references/planner/cobertura.md`, `docs/como-funciona.md` (líneas 12 y 62), `docs/glosario.md`.
- Puede cambiar: pruebas y fixtures nuevos en `tests/review-plan/` y `tests/kit-close/run.mjs`.
- No tocar: `AGENTS.md`, `core/agents/planner.md`, `core/skills/plan-change/SKILL.md`, `runtime/kit-doctor.mjs`, `runtime/kit-close.mjs` (ya trata una fila `error` como código 1).
- Los avisos existentes salen por stdout con exit 1; la nota «formato anterior» sale por stderr (línea ~362).

## Scope
`scripts/review-plan.mjs`, `tools/check/cobertura.mjs`, `tools/check/cierre.mjs`, `core/skills/plan-change/references/cobertura.md`, `core/references/planner/cobertura.md`, `docs/como-funciona.md`, `docs/glosario.md`.
Scope ampliable para pruebas: `tests/review-plan/**`, `tests/kit-close/**`
Scope ampliable para registros del cambio: `changes/cobertura-chequeo/**`

## Verification
`node --test tests/review-plan/*.test.mjs tests/kit-close/run.mjs tests/context-size/*.test.mjs && ./verify` — exit 0.

## Steps
### Segment 1 — Story: review-plan valida la cobertura
Files: `tools/check/cobertura.mjs`, `scripts/review-plan.mjs`, `tests/review-plan/cobertura.test.mjs`
WHEN un plan tiene `cobertura: 1` THEN `review-plan` avisa lo que falta, imprime la nota y no cuenta tramos hechos (A1, A2, A3)
Acceptance:
- A1: avisos `cobertura:` para ítem huérfano, estado inválido, A# huérfano (y fila `in segment` con A# inexistente), `dropped` sin motivo y sección faltante; el plan completo sale 0 sin avisos. Check `node --test tests/review-plan/cobertura.test.mjs`; expect exit 0.
- A2: con `cobertura: 1`, stderr lleva `nota: cobertura N ítems · X in segment · Y done · Z pending: <números o ninguno>` con o sin avisos; sin el marcador no hay línea ni avisos `cobertura:`. Check el mismo archivo de pruebas; expect exit 0.
- A3: con `cobertura: 1`, enlaces a archivos de tramo en líneas con `done` no cuentan para el tope de 3; sin el marcador el mismo plan avisa como hoy. Check el mismo archivo y `node --test tests/review-plan/*.test.mjs`; expect exit 0.
TODO:
- [x] Crear `tools/check/cobertura.mjs` con el análisis puro (Request, filas, avisos, nota). Check: `node -e "import('./tools/check/cobertura.mjs')"`; expect exit 0.
- [x] En `scripts/review-plan.mjs` llamar al análisis (solo plan con `cobertura: 1`, no tramo ni ticket) y ajustar el tope de `tramoCount`. Check: `node --test tests/review-plan/*.test.mjs`; expect exit 0.
- [x] Crear `tests/review-plan/cobertura.test.mjs` con fixtures: completo, ítem huérfano, A# huérfano, `dropped` sin motivo, sin marcador, tramos hechos (A1–A3). Check: `node --test tests/review-plan/cobertura.test.mjs`; expect exit 0.
Segment verification: `node --test tests/review-plan/*.test.mjs` — level 1; exit 0; covers A1, A2, A3.

### Segment 2 — Story: el cierre respeta pending y las reglas quedan escritas
Files: `tools/check/cierre.mjs`, `core/skills/plan-change/references/cobertura.md`, `core/references/planner/cobertura.md`, `tests/kit-close/run.mjs`
WHEN un plan con `cobertura: 1` tiene una fila `pending` THEN `revisarCierre` da una fila `error` y el plan no se mueve (A4, A5)
Acceptance:
- A4: error con `pending`; sin `pending` cierra igual que hoy; plan sin marcador cierra igual que hoy. Check `node --test tests/kit-close/run.mjs`; expect exit 0.
- A5: la referencia de la skill dice que los avisos `cobertura:` se corrigen o se pide `dropped` a la persona, y la convención de A# en la fila; la del planner dice que repite la línea `nota: cobertura` al pedir aprobación. Check `grep -q 'cobertura:' core/skills/plan-change/references/cobertura.md && grep -q 'nota: cobertura' core/references/planner/cobertura.md && node --test tests/context-size/*.test.mjs`; expect exit 0.
TODO:
- [x] En `tools/check/cierre.mjs` reutilizar `tools/check/cobertura.mjs` y añadir la fila `error` por `pending` (A4). Check: `node --test tests/kit-close/run.mjs`; expect exit 0.
- [x] Añadir pruebas en `tests/kit-close/run.mjs`: con `pending`, sin `pending` y sin marcador (A4). Check: `node --test tests/kit-close/run.mjs`; expect exit 0.
- [x] Editar `core/skills/plan-change/references/cobertura.md` y `core/references/planner/cobertura.md` según A5 (A5). Check: el `grep` de A5; expect exit 0.
Segment verification: `node --test tests/kit-close/run.mjs tests/context-size/*.test.mjs` — level 1; exit 0; covers A4, A5.

### Segment 3 — Story: documentación al día
Files: `docs/como-funciona.md`, `docs/glosario.md`
WHEN alguien lee la documentación THEN `review-plan`, los tamaños y los términos Request y Coverage son correctos (A6, A7)
Acceptance:
- A6: la línea de `review-plan` menciona la cobertura; la de tamaños da los bytes reales de `wc -c` del archivo de la skill y del del planner; el glosario define Request y Coverage. Check `grep -q 'cobertura' docs/como-funciona.md && grep -q 'Coverage' docs/glosario.md && grep -q 'Request' docs/glosario.md`; expect exit 0.
- A7: la guía del agente, la skill de planes, la guía del proyecto y el doctor quedan sin cambios. Check `! git diff --name-only main | grep -q -e AGENTS -e "agents.planner" -e "change.SKILL" -e kit-doctor`; expect exit 0.
TODO:
- [x] Actualizar en `docs/como-funciona.md` la línea de `review-plan` y la de tamaños con `wc -c` (A6). Check: `grep -q cobertura docs/como-funciona.md`; expect exit 0.
- [x] Añadir Request y Coverage a `docs/glosario.md` (A6). Check: `grep -q Coverage docs/glosario.md`; expect exit 0.
Segment verification: `! git diff --name-only main | grep -q -e AGENTS -e "agents.planner" -e "change.SKILL" -e kit-doctor` — level 1; exit 0; covers A6, A7.

## Evidence
Segmento 1 (A1, A2, A3):

A1, A2, A3 (`tests/review-plan/cobertura.test.mjs`, dentro de la suite):
$ node --test tests/review-plan/*.test.mjs
exit 0 (72 pruebas, 72 pasan; incluye las 11 de cobertura)

TODO 1 (`tools/check/cobertura.mjs` importable):
$ node -e "import('./tools/check/cobertura.mjs')"
exit 0

Verification de cambios:
$ ./verify --cambios
exit 0, VERIFY OK
Fingerprint: 12135026e5a3

Segmento 2 (A4, A5):

A4 (`tests/kit-close/run.mjs`: con pending, sin pending y sin marcador):
$ node --test tests/kit-close/run.mjs
exit 0 (38 pruebas, 38 pasan)

A5 (referencias con `cobertura:` y `nota: cobertura`, y pruebas de tamaño):
$ grep -q 'cobertura:' core/skills/plan-change/references/cobertura.md && grep -q 'nota: cobertura' core/references/planner/cobertura.md && node --test tests/context-size/*.test.mjs
exit 0

Verification de cambios (segmento 2):
$ ./verify --cambios
exit 0, VERIFY OK
Fingerprint: d3f9f83b3762

Segmento 3 (A6, A7):

A6 (docs con `cobertura`, `Coverage` y `Request`):
$ grep -q 'cobertura' docs/como-funciona.md && grep -q 'Coverage' docs/glosario.md && grep -q 'Request' docs/glosario.md
exit 0

A7 (sin cambios en AGENTS, planner, skill de planes ni doctor):
$ ! git diff --name-only main | grep -q -e AGENTS -e "agents.planner" -e "change.SKILL" -e kit-doctor
exit 0

Verification completa del plan:
$ node --test tests/review-plan/*.test.mjs tests/kit-close/run.mjs tests/context-size/*.test.mjs && ./verify
exit 0 (121 pruebas node pasan; ./verify VERIFY OK)
Fingerprint: 9516bdc92d2e

Revisión del planner (comandos de los pasos 3, 7 y 8 ejecutados tal cual):
$ node --test tests/review-plan/cobertura.test.mjs
exit 0
$ grep -q cobertura docs/como-funciona.md
exit 0
$ grep -q Coverage docs/glosario.md
exit 0

## Notes
Checkpoint segmento 1: `tools/check/cobertura.mjs` (nuevo: `analizarCobertura`, `tieneCobertura`), `scripts/review-plan.mjs` (import, avisos y nota «cobertura», enlaces `done` fuera del tope, texto de ayuda), `tests/review-plan/cobertura.test.mjs` (nuevo, 11 pruebas; ámbito ampliable `tests/review-plan/**`). Decisiones: D-06 en `decisions.md`; D-02 aplicado (un A# no definido avisa solo en filas «in segment»). Comprobaciones: segmento 1 OK; `./verify --cambios` OK. Siguiente: segmento 2 (`tools/check/cierre.mjs`, referencias de cobertura, `tests/kit-close/run.mjs`).

Checkpoint segmento 2: `tools/check/cierre.mjs` (importa `analizarCobertura`; fila `error` «ítems pending en Coverage» solo con el marcador), `tests/kit-close/run.mjs` (describe A4, 3 pruebas; ámbito ampliable `tests/kit-close/**`), `core/skills/plan-change/references/cobertura.md` (convención de A# en `scope`, párrafo «Review» con los avisos `cobertura:`), `core/references/planner/cobertura.md` (repetir `nota: cobertura` al pedir aprobación). Decisiones: D-05 aplicado; sin decisiones nuevas. Comprobaciones: A4 OK, A5 OK, `./verify --cambios` OK. Siguiente: segmento 3 (`docs/como-funciona.md`, `docs/glosario.md`).

Checkpoint segmento 3 (final): `docs/como-funciona.md` (línea de `review-plan` con cobertura y `kit-close`; tamaños con `wc -c`: SKILL 6141, planner 8186, AGENTS 6141), `docs/glosario.md` (Request, Coverage). A6 y A7 OK; Verification completa OK (Fingerprint 9516bdc92d2e). Archivos tocados: `tools/check/cobertura.mjs` (nuevo), `tools/check/cierre.mjs`, `scripts/review-plan.mjs`, `tests/review-plan/cobertura.test.mjs` (nuevo), `tests/kit-close/run.mjs`, `core/skills/plan-change/references/cobertura.md`, `core/references/planner/cobertura.md`, `docs/como-funciona.md`, `docs/glosario.md`. Decisiones nuevas: D-06 (`decisions.md`). Las 8 casillas `- [ ]` siguen sin marcar por la regla 5: cada una tiene su evidencia arriba, pero no hay `state.json` en esta carpeta; el planner revisa el cierre y el conteo de casillas. Por la regla de Coverage no se usa `dropped` ni se cambia la fila de cada ítem; el planner marca `done` en su revisión.
