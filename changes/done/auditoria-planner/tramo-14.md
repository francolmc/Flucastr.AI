# Tramo 14 — regresiones del planner en verify

**APPROVED** — A17 y D-21. El paso 23 ejecuta la suite del planner; su mapa incorpora la suite y las lecturas actuales de referencias y documentos para selección y huella. README describe la integración.

Tras una devolución, las pruebas de integración usan clones para demostrar reutilización de caché válida, selección tras modificar una referencia, nueva ejecución de verify y abortar el paso 23 por una prueba planner sintéticamente fallida. ConClon limpia temporales y respeta TMPDIR heredado.

- Pruebas A17: 3/3; suite `tests/verify-niveles/*.test.mjs`: 15/15; planner y contexto: 61/61. El planner repitió Segment verification (3/3).
- `./verify`: VERIFY OK, huella `6cad04bc62af`; 2 pasos ejecutados y 38 reutilizados. Estado de aceptación contrastado para la misma huella. La ejecución anterior con `--cambios` construyó la caché.
- `kit check --segment 14`: A17 pasa; `kit close --modo-puerta-tramo`: exit 0.
- `kit scope` reportó `verify` fuera por una limitación conocida del parser para nombres de raíz sin extensión; está explícitamente autorizado en Scope y Files y se revisó manualmente. Demás archivos dentro; el plan no es comparable con la base porque allí no existe. Advertencia acumulada de proporción pruebas/producto.
- Limitación: este tramo no demuestra cobertura de todos los globs. Las pruebas del planner siguen siendo estáticas y no demuestran sesiones reales.
