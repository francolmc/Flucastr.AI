# Decisions — R00-linea-base

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | P14 va en la tabla como «sin registro (plan retirado)»; no hay carpeta ni runs.jsonl. | El plan se retiró en 2aaf875; no se inventan cifras. | 2026-12-01 | active |
| D-02 | No se toca el validador: P16 se mide con sus filas legibles y medicion.md declara «N de M filas leídas». | 13 de 16 líneas de P16 son terminaciones sueltas rechazadas hoy; leerlas cambia otras cifras y pruebas. | 2026-12-01 | active |
| D-03 | «Quién devolvió» se deriva por señal y motivo: puerta, revisor, verify, regla del prompt (PAUSED con motivo ambiguous, design, scope o access), otro. | runs.jsonl no tiene campo «regla del prompt». | 2026-12-01 | active |
| D-04 | Primer intento: la primera fila del tramo, en orden de línea, tiene resultado DONE. Minutos de reloj: fecha de la última fila menos la de la primera; un tramo de una fila da 0. | Es la definición pedida; subestima porque `fecha` marca el fin del intento. | 2026-12-01 | active |
| D-05 | El detalle por tramo sale solo con `--cambio <carpeta>`; sin la opción solo el resumen por cambio. | El informe de todo `changes/` sería demasiado largo. | 2026-12-01 | active |
