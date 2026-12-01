# Línea base por cambio y tramo (R00)

Comando: `node scripts/runs-report.mjs --cambio <carpeta>`. Primer intento y minutos según D-04; devoluciones por clase según D-03. Filas leídas: válidas de `runs.jsonl` sobre sus líneas no vacías (D-02: las líneas rechazadas no se corrigen).

| Plan | Filas leídas | DONE | Tramos | DONE al primer intento | Devueltos por clase |
|---|---|---|---|---|---|
| P14 | sin registro (plan retirado) | — | — | — | — |
| P15 | 32 de 32 filas leídas | 12 en 32 filas | 10 | 3 de 10 | revisor 4, puerta 4, verify 9, regla del prompt 3, otro 0 |
| P16 | 3 de 16 filas leídas | 0 en 3 filas | 1 | 0 de 1 | revisor 0, puerta 0, verify 2, regla del prompt 1, otro 0 |

P16 tiene 13 líneas corruptas (terminaciones sueltas que el validador rechaza hoy); no entran en ninguna cifra.
