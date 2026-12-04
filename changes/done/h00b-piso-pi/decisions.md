# Decisions — h00b-piso-pi

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | Medir la primera llamada mínima de planner y builder en Pi y etiquetarla como piso de arranque aproximado, distinto del piso tras compactar. | La lectura anterior a la primera llamada devolvió cero y no mide las instrucciones. | 2026-12-04 | active |
| D-02 | Documentar la medición posterior a compactación con trabajo real, sin ejecutarla en este cambio. | Es la magnitud comparable para la regla de ventanas. | 2026-12-04 | active |
| D-03 | `scripts/kit piso --herramienta pi` lee solo contadores de la primera respuesta de `PI_SESSION_FILE`, etiqueta el resultado y falla con mensaje claro si no hay datos válidos. | Evitar divulgar contenido y distinguir la estimación del piso tras compactar. | 2026-12-04 | active |
| D-04 | No editar `models.json`, `compaction.floors`, ventanas ni reservas; incluir `scripts/kit.mjs` y probar los envoltorios. | Preservar la configuración y la compatibilidad. | 2026-12-04 | active |
| D-05 | Máximo tres tramos de uno o dos archivos cada uno y plan menor de 8192 bytes; sin excepción de tamaño. | Mantener el cambio pequeño y revisable. | 2026-12-04 | active |
| D-06 | El planner ejecuta dos tickets: `scripts/kit.mjs` con pruebas en un archivo nuevo y un documento en `docs/`. | La persona lo pidió tras dos retornos inválidos del builder. | 2026-12-04 | active |
| D-07 | Conservar intactos los dos archivos sin seguimiento anteriores y permitir su ejecución automática por `./verify`, sin adoptarlos como implementación. | La persona autorizó esa ejecución para conservar la verificación. | 2026-12-04 | active |
