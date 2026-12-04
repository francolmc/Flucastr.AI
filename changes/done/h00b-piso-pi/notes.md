# h00b-piso-pi — notas

- Claude Code: `changes/done/compactacion-planner/diagnostico.md` y `changes/done/piso-planner/notes.md`: registros de sesiones reales del planner; primera llamada tras cada compactación, 66 muestras, mediana 84388, máximo 102971 tokens (prefijo fijo 31478). Incluye resumen y mensajes/archivos restaurados: no es piso de arranque. `changes/done/piso-planner/medir-piso.mjs` suma input y tokens de caché de la primera respuesta posterior. Se registraron 60100 tokens para la primera llamada de una sesión nueva, por separado.
- Pi 1.8.0: `get_session_stats` sin mensajes devolvió 0 pese a instrucciones fijas; no prueba el piso. `docs/rpc-commands.md` y `docs/extensions.md` describen estimaciones basadas en uso de asistente.
- Línea base antes del cambio: `node scripts/resolver.mjs ventanas | sha256sum` con `pipefail`: SHA-256 de stdout `de6f2441b35dd1be68e167f30f5008554318ef9adacf276ed81c8e9caeb4c3c2`; exit del resolver 1 por avisos de Pi y Codex. Comparar hash y exit después.

- Huellas antes del plan reescrito: `tools/resolver/piso-pi.mjs` SHA-256 `d482ae74f64c50af87a06bb3e9ac4464d68b741bb24f42c8ae55f9e5cfc317ff`; `tests/compaction/piso-pi.test.mjs` SHA-256 `42278b296bf7f71067e7315c52752b6e3df667343240b8700101c2933bb12311`. No se leen ni usan como implementación; D-07 permite su ejecución en `./verify`.

- Dos retornos anteriores: `INVALIDO: plan=changes/h00b-piso-pi/plan.md; segment=1; detalle=retorno de builder no cumple el contrato`. La evidencia histórica no acredita el plan reescrito.

## Next action
Gate 2: la persona revisa la evidencia; no hacer commit. Los archivos previos siguen intactos y sin seguimiento.
