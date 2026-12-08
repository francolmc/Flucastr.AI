# Decisions — medidor-dolares

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | El medidor se hace antes de aligerar el builder. | Deja una línea base repetible para comprobar que el builder no empeora. | 2026-12-07 | active |
| D-02 | La ventana de compactación del builder no cambia. | Con unos 167K las corridas más largas duran menos que con unos 100K. | 2026-12-07 | active |
| D-03 | El costo y la eficacia salen solo con opciones nuevas; la salida actual no cambia. | Hay pruebas y evaluaciones que leen esa salida campo a campo. | 2026-12-07 | active |
| D-04 | Los precios en US$ viven en `scripts/precios.json`, aparte de los créditos de `scripts/rates.json`. | Son unidades distintas y `kit run` y las evaluaciones usan los créditos. | 2026-12-07 | active |
| D-05 | `usdPeticion` redondea a 10 decimales y `cargarPrecios` devuelve solo el mapa de modelos (como `cargarTarifas`). | Quita el ruido de coma flotante (0.034 exacto) y mantiene la misma forma que el medidor de créditos. | 2026-12-08 | active |
| D-06 | `--cost` valora también Codex y Pi desde los tokens que ya recibe `usage.mjs`; el US$ de Codex es un mínimo. | El pedido es el costo en US$ de todas las herramientas; la elección anterior del builder las dejaba fuera. | 2026-12-07 | active |
| D-07 | La prueba de `estimar` usa `modelo-sin-tarifa` en vez de `gpt-6.1-terra`. | Terra ya tiene tarifa; la prueba sigue comprobando el caso sin tarifa. Aprobado por la persona usuaria. | 2026-12-07 | active |
