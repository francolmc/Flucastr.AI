# Segment 2 — Requisitos vigentes y cambios claros

A2: el planner distingue fuentes existentes contrastadas, propuestas, incertidumbre y aceptación; solo actualiza la fuente vigente tras evidencia y permisos, o deja pendiente. Alcance: `core/references/planner/planning.md`, `core/skills/plan-change/references/rules.md`, `tests/planner-validation/requisitos-vigentes.test.mjs`.

## Exploration
Superficie: Cambia las dos referencias y una prueba nueva; no modifica fuentes de proyectos, builder ni plantillas.

## Evidence
- Prueba nueva falló antes de modificar las referencias; después pasó junto a regresiones vecinas, 16/16.
- `./verify --cambios` pasó; fingerprint `ed70c8573b3f`, confirmada para nivel rápida.
- Revisión APPROVED: A2 cumple en las referencias y las 16 pruebas pasaron independientemente. Son pruebas estáticas, no demuestran una sesión real.
- Intento 1 bloqueado ENV por cambios del tramo 1 sin commit; la persona los confirmó y el intento 2 completó el trabajo. Historial en `runs.jsonl`.
