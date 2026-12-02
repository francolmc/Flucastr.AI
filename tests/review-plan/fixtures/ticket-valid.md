# Ticket T1 — save the change

## Goal
Guardar el cambio en `src/a.js` y devolverlo al volver.

## Files you may edit
- `src/a.js`
- `tests/a.test.mjs`

## Context
- `src/a.js:12` exports `save(change)`.
- D-01, quoted verbatim: «The ticket layout of plan.md is opt-in with `format: 3`.»

## Acceptance
- `node --test tests/a.test.mjs`; expect exit 0.
- `node --check src/a.js`; expect exit 0.

## Return
DONE or PAUSED, with the changed paths and the check output tail.
