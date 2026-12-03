---
status: done
format: 2
branch: fix/verify-reglas-deny-cache
base: main
repos: [.]
executor: builder
type: code
---
# `./verify` no depende de variables de un paso reutilizado

## Goal
Que `./verify` con caché pase cuando el paso 6 sale «reutilizado»: hoy el paso 7 falla («las reglas deny no son exactamente las 28 del kit») porque `REGLAS_DENY` se define dentro de `if paso 6`.

## Exploration
Hecho comprobado el 2026-12-02: `./verify` falla en el paso 7 con caché (dos corridas) y pasa con `./verify --sin-cache` (40 pasos). `REGLAS_DENY` y `REGLAS_DENY_NUEVAS` están en `tools/verify/project-permissions.sh` líneas 5–6, dentro de `if paso 6` (línea 2). `tools/verify/migration.sh` línea 43 usa `"${REGLAS_DENY[@]}"` (paso 7) y compara con `JSON.stringify` (orden exacto); con el array vacío falla. El paso 6 y el 6b ya usan las mismas variables dentro de su propio bloque.
Superficie:
- Cambia: `tools/verify/project-permissions.sh`; prueba nueva `tests/verify-niveles/reglas-deny.test.mjs`.
- Puede cambiar: `tools/verify/areas.json` solo si el paso 7 deja de depender del archivo de reglas (no se prevé).
- No tocar: `tools/verify/migration.sh`, `tools/verify/pasos.mjs`, `verify`, `install.sh`, `guardrails/`. Las 28 reglas no cambian de contenido ni de orden.
Decisión: D-01.

## Scope
Product: `tools/verify/project-permissions.sh`.
Scope ampliable para pruebas: `tests/verify-niveles/reglas-deny.test.mjs`.

## Verification
`./verify --sin-cache` — exit 0. Después `./verify` una segunda vez, sin cambios: exit 0 con el paso 6 «reutilizado».

## Steps
### Segment 1 — Story: el paso 7 ve las reglas deny aunque el paso 6 se reutilice
Dependencies: Not applicable.
Contracts to keep: las 28 reglas de `REGLAS_DENY` y las 21 de `REGLAS_DENY_NUEVAS`, mismo contenido y orden; los pasos 6, 6b y 7 se comportan igual cuando corren.
Concrete example of the expected result: con `paso` devolviendo siempre 1 (reutilizado), cargar `tools/verify/project-permissions.sh` deja `${#REGLAS_DENY[@]}` en 28 y `${#REGLAS_DENY_NUEVAS[@]}` en 21.
Files: `tools/verify/project-permissions.sh`, `tests/verify-niveles/reglas-deny.test.mjs`
WHEN el paso 6 sale reutilizado THEN `REGLAS_DENY` y `REGLAS_DENY_NUEVAS` siguen definidos con 28 y 21 elementos (A1)
Acceptance:
- A1: arrays definidos fuera de `if paso 6`; check `node --test tests/verify-niveles/reglas-deny.test.mjs`; expect exit 0.
TODO:
- [ ] Escribir `tests/verify-niveles/reglas-deny.test.mjs`: `spawnSync('bash', ['-c', ...], {stdio:['ignore','pipe','pipe']})` define `paso() { return 1; }` y `fallo() { exit 1; }`, carga el archivo y imprime los dos tamaños; espera «28 21» (A1). Check: `node --test tests/verify-niveles/reglas-deny.test.mjs`; expect fallar antes del arreglo.
- [ ] En `tools/verify/project-permissions.sh` mover las líneas de `REGLAS_DENY` y `REGLAS_DENY_NUEVAS` antes de `if paso 6`, sin cambiarlas (A1). Check: `node --test tests/verify-niveles/reglas-deny.test.mjs`; expect exit 0.
- [ ] Revisar `tools/verify/*.sh` por variables definidas dentro de un `if paso` y usadas en otro; anotar en *Notes*; si hay otra, no tocarla y devolver `blocked` (A1). Check: `grep -n "^if paso" tools/verify/*.sh`; expect lista revisada en *Notes*.
Segment verification: `node --test tests/verify-niveles/*.test.mjs` — level 1; exit 0; covers A1.
Handoff: la causa es de alcance de variables bajo la caché de P19, no del instalador (las 28 reglas salen bien al reproducir a mano). Si `tests/verify-niveles/` no corre en ningún paso de `./verify`, anótalo en *Notes*; no lo conectes aquí.

## Evidence
- A1: `node --test tests/verify-niveles/reglas-deny.test.mjs` pasa (1/1); antes del arreglo: «0 0», esperado «28 21».
- Segment verification `node --test tests/verify-niveles/*.test.mjs`: 12/12 pasan, exit 0.
- `./verify --cambios`: VERIFY OK, exit 0, Fingerprint: 515c24903f41.
- `./verify --sin-cache`: VERIFY OK, exit 0, 40 pasos corrieron, Fingerprint: 515c24903f41.
- `./verify` (con caché, segunda corrida sin cambios): VERIFY OK, exit 0; paso 6 «reutilizado», paso 6b «reutilizado», paso 7 «reutilizado»; 38 reutilizados, 2 corrieron, Fingerprint: 515c24903f41.

## Notes
- Segmento 1, paso 1: `tests/verify-niveles/reglas-deny.test.mjs` creado; antes del arreglo falla con «0 0» (esperado 28 21).
- Segmento 1, paso 2: arrays movidos antes de `if paso 6` en `tools/verify/project-permissions.sh` (contenido idéntico, solo cambia la posición); además un comentario de una línea. A1 pasa.
- Segment verification `node --test tests/verify-niveles/*.test.mjs`: 12 de 12 pasan (nivel 1).
- Revisión paso 3 (`grep -n "^if paso" tools/verify/*.sh` y cruce de variables entre bloques `if paso`): solo `REGLAS_DENY` y `REGLAS_DENY_NUEVAS` cruzan bloques, y ese es el caso corregido. Los grupos `T8` (pasos 8 y sus fuentes) y `T6`/`T7`/`T9`/`T11`/`TH`/`FIX` quedan dentro de su propio bloque. Sin otra variable que cruce bloques: no hubo `blocked`.
- `tests/verify-niveles/` no lo corre ningún paso de `./verify` (búsqueda en `tools/verify/` y `verify` sin resultados); queda anotado, no conectado, según el plan.
