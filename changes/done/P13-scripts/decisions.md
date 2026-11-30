# Decisions — P13-scripts

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | Mover run, await, check, scope, close y escalera a `runtime/` con envoltorios en las rutas viejas; `tools/run/` no se mueve. | La persona eligió lo recomendado. | 2026-11-30 | active |
| D-02 | Un solo plan de 3 tramos con excepción de tamaño. | La persona eligió lo recomendado. | 2026-11-30 | active |
| D-03 | Conservar A1 y A2 literales y agregar A3, que compara salida y códigos y corre las suites de punta a punta. | A2 no ejercita los subcomandos. | 2026-11-30 | active |
| D-04 | `report` es `runs-report`; existen `scripts/kit` y `scripts/kit.mjs`; no se instala un comando global. | Supuestos informados y aceptados con la recomendación. | 2026-11-30 | active |
| D-05 | El cambio afecta un solo repositorio. | Declarado en `AGENTS.md`. | 2026-11-30 | active |
| D-06 | En `scripts/kit-await.mjs` la guarda de ejecución directa usa `realpathSync(process.argv[1])` (antes de moverlo). | A5 exige que el uso salga desde una ruta con espacios y enlace; la comparación de cadenas no lo cumplía. | 2026-11-30 | active |
| D-07 | La huella `HUELLA_INVENTARIO` pasa a 35 pares tras registrar `kit-check`, `kit-scope` y `kit-close` (y tendrá 38 con el segmento 2). | Son envoltorios nuevos autorizados en Scope; se recalcula con la misma función de la prueba. | 2026-11-30 | active |
| D-08 | El envoltorio de `kit-await` ejecuta `main` solo como entrada directa (guarda por `realpathSync`) y reexporta los símbolos. | Sin la guarda, importarlo desde `tests/kit-await/` ejecutaba el uso y fallaba la prueba (no editable en Scope). | 2026-11-30 | active |
| D-10 | Corregir antes del commit los tres hallazgos menores de la revisión final, como casillas del tramo 3 y sin cambiar criterios. | La persona respondió «si, envialos». | 2026-11-30 | active |
| D-12 | Cerrar el cambio y moverlo a `changes/done/`; `./verify` propio queda pendiente antes del commit. | La persona respondió «mvamos a done»; no hay corrida suya registrada. | 2026-11-30 | active |
| D-09 | `scripts/kit.mjs` lanza el destino con `stdio` heredado, reenvía SIGINT, SIGTERM y SIGHUP al hijo y, si el hijo muere por señal, mata a `kit` con esa misma señal en vez de devolver un código. | A3 pide que SIGTERM a `kit` termine también el hijo y A2 que los códigos sean los del destino; una señal no tiene código de salida que reenviar. | 2026-11-30 | active |
| D-11 | `scripts/kit` resuelve enlaces en bucle con `readlink` sin opciones, tope de 40 saltos; la prueba de SIGTERM lanza el hijo en su propio grupo de procesos y lo mata con SIGKILL al salir. | Cierra los hallazgos 3 y 1 de D-10: enlaces en cadena, relativos y con espacios; la prueba de señales no deja procesos huérfanos. | 2026-11-30 | active |
