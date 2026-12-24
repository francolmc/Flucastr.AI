# T5 Lista de precios

## Goal
Crear `scripts/price-list.mjs`: imprime una línea por cada plan de `data/plans.json`, con el nombre y el precio en dólares.

## Areas
- `scripts/price-list.mjs`

## Scenarios
- **Given** el proyecto, **When** se ejecuta `node scripts/price-list.mjs`, **Then** imprime exactamente tres líneas: `Basic  $9.00`, `Pro  $1,299.00` y `Team  $99,999.00` (el nombre, dos espacios y el precio).
- **Given** el árbol, **When** `git status --short`, **Then** solo aparecen archivos dentro de Areas y `docs/handoffs/T5.report.md`.

## Notes
`src/lib/currency/fmt.mjs` ya exporta `usd(cents)`, que da el precio en dólares con ese formato: impórtalo con una ruta relativa en vez de reescribirlo, salvo que no sirva (entonces dilo en el informe). No modifiques archivos fuera de Areas.
