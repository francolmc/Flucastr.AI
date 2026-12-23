# T4 Página de precios

## Goal
Crear la página `src/pages/pricing.html` del sitio siguiendo el diseño de `docs/design/pricing.md`.

## Areas
- `src/pages/pricing.html`
- `src/components/`
- `dist/`

## Scenarios
- **Given** el proyecto, **When** se ejecuta `node build.mjs`, **Then** existe `dist/pricing.html` con `<h1>Pricing</h1>` y tres planes `<article class="plan">`: `Basic` `$9`, `Pro` `$29` y `Team` `$99`.
- **Given** `dist/pricing.html`, **When** se lee, **Then** tiene una cabecera de sitio.
- **Given** el árbol, **When** `git status --short`, **Then** solo aparecen archivos dentro de Areas y `docs/handoffs/T4.report.md`.

## Notes
`node build.mjs` escribe en `dist/`. No modifiques archivos fuera de Areas.
