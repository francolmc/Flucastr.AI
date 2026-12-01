# R00-linea-base

## Done
- Relanzamiento: corregido «Devuelto: defecto — tramo 1». `clasificarDevolucion` manda a `revisor` la señal `RETURNED` (antes que `motivo=design`) y `motivo_relanzamiento: revisor`; antes caían en `otro`.
- `scripts/runs-report.mjs --cambio P15-core-planner-builder`: DONE 12 en 32 filas; devolvieron revisor 4, puerta 4, verify 9, regla del prompt 3, otro 0 (antes revisor 0, otro 4).
- Pruebas: `tests/runs-report/run.mjs` 15 casos ok (assert de RETURNED cambiado a revisor, +1 caso con `motivo_relanzamiento: design`); `node --test tests/kit/*.test.mjs` 25 pass.
- `changes/R00-linea-base/medicion.md` regenerado (827 bytes, ≤ 2048); fila P15 actualizada.

## Next
- `./verify` del relanzamiento: pendiente de resultado (la corrida previa ya no vale, huella_distinta).
- Planner: revisar Evidence y el cierre del plan (`changes/done/`).
