# Decisions — avance-en-vivo

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | El avance se genera en `changes/<nombre>/avance.md`; el builder no edita el plan ni marca sus casillas. | La persona eligió la opción recomendada; mantiene R03. | 2026-12-07 | active |
| D-02 | El builder informa cada paso con `kit-nota <plan> start\|done <tramo>.<posición>`, sin depender de hooks. | `kit-nota` sirve igual en Claude Code, Codex y Pi. | 2026-12-07 | active |
| D-03 | Un paso terminado se muestra como «declarado»; «verificado» es solo el tramo que `state.json` marca `hecho`. | Una declaración del builder no es evidencia. | 2026-12-07 | active |
| D-04 | Se reutilizan los eventos `paso_iniciado` y `casilla_marcada` con `o: builder`; el avance ignora los de otro origen. | Ya existen y los leen el estado y el resumen. | 2026-12-07 | active |
| D-05 | `kit-nota` regenera `avance.md` tras cada anotación exitosa (no solo start/done), para que un bloqueo también aparezca. | El bloqueo es lo que la persona más necesita ver en vivo. | 2026-12-07 | active |
| D-06 | Un tramo sin estado en `state.json` muestra «en curso» si tiene un paso iniciado o declarado; «pendiente» queda para tramos sin pasos reportados. | El builder ya trabaja en ese tramo; «pendiente» lo oculta en vivo. | 2026-12-07 | active |
| D-07 | La regla de `type: docs` pasa a `references/detalle.md`; la skill solo la nombra. | Para caber en el tope de 5120 B de builder.md más SKILL.md. | 2026-12-07 | active |
| D-08 | La comprobación de A4 (`avance: 1`) vive en `scripts/review-plan.mjs` y no en un módulo nuevo de `tools/check/`. | *Scope* nombra `scripts/review-plan.mjs` y no lista un archivo nuevo. | 2026-12-07 | active |
| D-09 | `criterionPaths` descarta tokens con forma de número de paso (`1.1`) antes de tomarlos como rutas de A#; la plantilla quita «exige » de un comentario para caber en 3072 B. | Sin el filtro, `1.1` aparecía como ruta fuera de Files; la plantilla llegó a 3068 B con `avance: 1` y los pasos numerados. | 2026-12-07 | active |
