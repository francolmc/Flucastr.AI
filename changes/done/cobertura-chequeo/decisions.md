# Decisions — cobertura-chequeo

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | El análisis vive en `tools/check/cobertura.mjs` (puro) y lo usan `review-plan` y `cierre`. | Una sola lectura de Request y Coverage; mismo estilo que `tools/check/`. | 2026-12-03 | active |
| D-02 | Las filas citan sus A# en la celda `scope` (p. ej. `A1, A2`); todo A# de `## Steps` debe aparecer en alguna fila, y una fila `in segment` con un A# que el plan no define avisa. | Es la forma de enlazar tramo y fila sin cambiar la tabla de 1/2. | 2026-12-03 | active |
| D-03 | Sin `cobertura: 1` no hay línea ni avisos `cobertura:`; el plan se comporta como hoy (la nota «formato anterior» sigue). La nota lista números de ítem `pending`, o `ninguno`. | Restricción del pedido; «nombres» se toma como números de ítem, como ya dice la referencia del planner. | 2026-12-03 | active |
| D-04 | Un enlace `tramo-N.md` en una línea con `done` no cuenta para el tope de 3, solo con `cobertura: 1`; el aviso de `continuity` no cambia. | Ajuste mínimo; planes sin marcador idénticos. | 2026-12-03 | active |
| D-05 | El cierre bloquea solo por `pending`; las filas `in segment` las pasa a `done` el planner en su revisión antes de cerrar. | Es lo pedido; coincide con la regla «Close only when clean». | 2026-12-03 | active |
| D-06 | La nota cuenta filas de Coverage para «in segment», «done» y «pending»; «N ítems» cuenta los ítems numerados de Request. | Un ítem puede tener varias filas («una fila por ítem o parte de ítem»); contar filas evita mezclar unidades. | 2026-12-03 | active |
