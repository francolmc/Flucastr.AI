# Notas — P13-scripts

## Done
- Segmento 1: `runtime/kit-{check,scope,close}.mjs` con envoltorios; instalador remoto con cinco carpetas; puerta en `runtime/` (A4, A5).
- Segmento 2: `runtime/kit-{run,await,escalera}.mjs` con envoltorios; inventario de 38 pares (A6).
- Segmento 3: `scripts/kit` y `scripts/kit.mjs`; `tests/kit/`; paso 28 de `./verify` (A1, A2, A3). D-10 revisado: APPROVED.
- Cierre (D-12): `AGENTS.md` actualizado (6105 B); pruebas que dependen de él 75/75, aceptación 4/4.
- `scripts/kit close` informa pasos sin evidencia porque exige líneas `$ cmd` sin viñeta; con el plan cerrado de P12 también falla.

## Pending
- Sin corrida de `./verify` de la persona registrada (en el sandbox del planner cae en el paso 5 por `EACCES`).

## Next action
- Persona: `./verify` fuera del sandbox, commit y PR contra `main`.
