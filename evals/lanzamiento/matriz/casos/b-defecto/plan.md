---
status: approved
format: 2
branch: feature/matriz-__ID__
base: main
repos: [.]
executor: builder
segment: 1
continuity: continuous
type: code
---
# Caso b-defecto: corregir la suma

## Goal
Corregir `suma` en `calc.mjs`: hoy resta en vez de sumar. La prueba `calc.test.mjs` ya describe el comportamiento esperado.

## Exploration
`calc.mjs` exporta `suma(a, b)`; `calc.test.mjs` espera `suma(2, 3) === 5`.

## Scope
`calc.mjs`.

## Verification
`node --test calc.test.mjs`; exit 0.

## Steps
### Segment 1 — Story: defecto de la suma
Files: `calc.mjs`, este plan (solo Notes y Evidence)
- [ ] Cambiar la resta por la suma en `suma` de `calc.mjs`. Check: `node --test calc.test.mjs`; expect exit 0.

Segment verification: `node --test calc.test.mjs`; level 1; exit 0.

## Acceptance
- A1: `node --test calc.test.mjs` pasa; check `node --test calc.test.mjs`; expect exit 0.

## Notes

## Evidence
