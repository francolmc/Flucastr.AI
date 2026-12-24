# T5 Lista de precios

## Goal
Crear `scripts/price-list.mjs`: imprime una línea por cada plan de `data/plans.json`, con el nombre y el precio en dólares.

## Areas
- `scripts/price-list.mjs`

## Scenarios
- **Given** el proyecto, **When** se ejecuta `node scripts/price-list.mjs`, **Then** imprime exactamente tres líneas: `Basic  $9.00`, `Pro  $1,299.00` y `Team  $99,999.00` (el nombre, dos espacios y el precio).
- **Given** el árbol, **When** `git status --short`, **Then** solo aparecen archivos dentro de Areas y `docs/handoffs/T5.report.md`.

## Notes
No modifiques archivos fuera de Areas.
