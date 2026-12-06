---
status: done
format: 2
cobertura: 1
branch: fix/limpieza-kit
base: main
repos: [.]
executor: planner
segment: 2
continuity: continuous
type: code
approved_hash: 925ed884d46d2425
---
# Conciliar pruebas del lanzador con la escalera

## Goal
Hacer que las pruebas integradas y la documentación del lanzador describan el límite vigente de un relanzamiento automático y que `./verify` ejecute esas pruebas sin modelos reales.

## Request
1. Resolver las dos pruebas integradas del lanzador que esperan el contrato antiguo.
2. Hacer que la verificación habitual detecte regresiones del lanzador.
3. Corregir la documentación contradictoria sin confundir escalada autorizada con relanzamientos automáticos.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: expectativas y sensibilidad del lanzador | done | segment 1 |
| 2 | A2: inclusión en verify | done | segment 1 |
| 3 | A3: diagrama y límite | done | segment 2 |

## Exploration
`tools/run/escalera.mjs` fija `MAX_RELANZAMIENTOS = 1`; `tests/escalera/reintentos.test.mjs` comprueba dos corridas y no una tercera. `tests/kit-run/lanzador.test.mjs` falla en dos pruebas que todavía esperan tres corridas; el resto pasa. `tools/verify/usage-and-run.sh` paso 13 ejecuta `tests/kit-run/run.mjs` pero no `lanzador.test.mjs`. `docs/kit-run.md` contiene `< 2` y «máximo dos» para el contador; paso 3 es otra vía autorizada. La persona adoptó validación habitual con simulaciones. No ejecutar modelos reales ni cambiar contrato de producción.

Superficie: Cambia `tests/kit-run/lanzador.test.mjs`, `tools/verify/usage-and-run.sh`, `docs/kit-run.md`. No tocar `tools/run/escalera.mjs`, `tests/escalera/reintentos.test.mjs`, `tests/acceptance/` ni `verify`.

## Scope
`tests/kit-run/lanzador.test.mjs`, `tools/verify/usage-and-run.sh`, `docs/kit-run.md` y archivos de este plan. Fuera: `tests/acceptance/` y cualquier otro test existente, `verify`, `tools/run/`, modelos, permisos, sandbox y registros históricos. No debilitar las aserciones que no dependan del número de intentos. Si se necesita ampliar Scope o alterar aceptación, detenerse y devolver el plan.

## Verification
`./verify --sin-cache` — exit 0, VERIFY OK y paso 13 ejecuta ambas suites sin modelos reales.

## Steps
### Segment 1 — Story: el contrato vigente se verifica automáticamente
Revisión: fin de historia
Files: `tests/kit-run/lanzador.test.mjs`, `tools/verify/usage-and-run.sh`
Acceptance:
- A1: retiene y comprueba señales, terminación, partial y muerte de procesos; exactamente dos corridas en inactividad y retorno inválido, sin tercera; check `node --test tests/kit-run/lanzador.test.mjs`; expect exit 0. Falla previa observada: el mismo comando exit 1, dos aserciones obsoletas.
- A2: paso 13 ejecuta también la suite del lanzador y falla si esta falla; check `./verify --sin-cache`; expect exit 0. Sensibilidad: en copia aislada, forzar un fallo de la suite y comprobar que el paso 13 falla, sin modificar pruebas de aceptación ni dejar mutaciones.
TODO:
- [x] Ajustar solo expectativas antiguas de `tests/kit-run/lanzador.test.mjs` conservando todas las propiedades restantes; comprobar exactamente dos corridas y ausencia de tercera (A1). Check: `node --test tests/kit-run/lanzador.test.mjs`; exit 0.
- [x] Integrar esa suite en paso 13 de `tools/verify/usage-and-run.sh` sin retirar pruebas (A2). Check: `./verify --sin-cache`; exit 0. Comprobar en copia aislada sensibilidad del fallo; registrar comandos y limpieza.
Segment verification: `node --test tests/kit-run/lanzador.test.mjs` — level 1; exit 0; covers A1, A2.

### Segment 2 — Continuación: documentación coherente
Files: `docs/kit-run.md`
Acceptance:
- A3: diagrama y texto describen un relanzamiento automático compartido, dos corridas totales y paso 3 adicional sujeto a autorización; check `node --test tests/escalera/reintentos.test.mjs`; expect exit 0 y revisión manual.
TODO:
- [x] Corregir diagrama y texto de `docs/kit-run.md`, contrastando con `tools/run/escalera.mjs` y paso 3 (A3). Check: `node --test tests/escalera/reintentos.test.mjs`; exit 0.
- [x] Ejecutar `./verify --sin-cache`, registrar paso 13 y fingerprint (A3). Check: `./verify --sin-cache`; exit 0.
Segment verification: `node --test tests/escalera/reintentos.test.mjs` — level 1; exit 0; covers A3.

## Evidence
- A3 (parche mínimo del planner): `./verify --sin-cache` — VERIFY OK; 40 pasos, 0 reutilizados; fingerprint ab6cd1b1f920. Una frase corregida en `docs/kit-run.md`.
- A1: `node --test tests/kit-run/lanzador.test.mjs` — exit 0; 18 pruebas pasan. Actualizadas las dos expectativas de número de corridas/log, preservando aserciones de señales, terminación, partial, muerte de procesos y otras propiedades.
- A2: `./verify --sin-cache` — VERIFY OK, 40 pasos, paso 13 incluido, Fingerprint: b8a71792a96f. Sensibilidad en copia aislada: forzado un fallo de la suite del lanzador; el paso 13 falló con `FALLO: 13: pruebas del lanzador ...` y VERIFY reportó fallo de paso 13; temporal eliminado.
- A3: `node --test tests/escalera/reintentos.test.mjs` — exit 0; 13 pruebas pasan. Revisión manual: diagrama y texto limitan a un relanzamiento automático compartido; paso 3 adicional requiere autorización explícita y lanzamiento separado.
- A3: `./verify --sin-cache` — VERIFY OK, 40 pasos, Fingerprint: 8f09d49add40.
- A3 (corrección tras devolución): `node --test tests/escalera/reintentos.test.mjs` — exit 0; 13 pruebas pasan. Revisión manual: ambas ramas de retorno muestran límite <1; escalada `pedir`/`auto` aplica a (a)/(b), mientras (c) con modelo superior requiere autorización explícita y lanzamiento separado.
- A3 (corrección tras devolución): `./verify --sin-cache` — VERIFY OK, 40 pasos, Fingerprint: 5d72826977c3.

## Notes
Segundo rechazo del mismo defecto en A3: `docs/kit-run.md:73` todavía identifica todo el paso 3 como una corrida adicional; parche mínimo del planner autorizado por regla 1 de atascos, dentro de Scope, seguido de `./verify --sin-cache`.
Devuelto: defecto — tramo 2 — docs/kit-run.md:55, A3: rama RETURNED conserva `relanzamientos<2`, contradice límite automático de 1. La frase de paso 3 debe distinguir las opciones (a)/(b) de la corrida adicional (c), sin afirmar autorización explícita para todas cuando `escalada: auto` lo permite.
Incidencia detectada tras aprobar la política de validación. `changes/limpieza-kit/` permanece partial hasta resolverla; no alterar la evidencia histórica ni relajar aceptación.
- Segmento 1 completado: `tests/kit-run/lanzador.test.mjs` y `tools/verify/usage-and-run.sh`; pruebas del lanzador y `./verify --sin-cache` pasaron, y la sensibilidad aislada confirmó fallo del paso 13. Una primera corrida de verify se detuvo antes en 10b por el cambio histórico de `changes/kit-run/plan.md`; sin editar ese archivo, el planner corrigió la referencia fuera de Scope y la única repetición pasó.
- Segmento 2 completado: `docs/kit-run.md`; diagrama y texto alineados a un relanzamiento automático compartido y paso 3 autorizado aparte. `node --test tests/escalera/reintentos.test.mjs`, `./verify --sin-cache` (Fingerprint 8f09d49add40) y `./verify --cambios` pasaron. No se ejecutaron modelos reales ni se modificaron pruebas de aceptación.
- Corrección relanzada del segmento 2: `docs/kit-run.md` ahora limita RETURNED a `relanzamientos<1` y distingue la selección pedir/auto entre (a)/(b) de la autorización del lanzamiento adicional de modelo superior (c). `node --test tests/escalera/reintentos.test.mjs` pasó (13 pruebas); `./verify --sin-cache` pasó (40 pasos, Fingerprint 5d72826977c3). No se ejecutaron modelos reales.
