# Exploración: la suite del planner y verify

`rg -n 'planner-validation' --glob '!changes/**' --glob '!pruebas/**' --glob '!old/**' .` no encontró referencias: el `./verify` completo no incluye `tests/planner-validation/*.test.mjs`. En los tramos anteriores esta suite se ejecutó explícitamente por separado, por lo que esos resultados siguen siendo válidos; un `VERIFY OK` futuro por sí solo no garantiza estas regresiones. Línea base: `node --test tests/planner-validation/*.test.mjs`: 47/47 en 0,30 s aprox.

`verify:115–116` ejecuta el paso 23 con tests de contexto y compactación; `tools/verify/areas.json` define sus entradas para selección y huella, y actualmente no incluye esa suite ni `core/references/planner/**` ni dos docs leídos por `protocol.test.mjs`. Incluir pruebas en el paso sin actualizar esas entradas podría reutilizar incorrectamente una ejecución previa o saltar cambios relevantes con `--cambios`.

Alternativas: (1) seguir con ejecución manual: conserva el hueco; (2) recomendada: agregar la suite al paso 23 y añadir al mapa selección y huella para la suite y todas sus lecturas actuales, con pruebas en clones que demuestren selección e invalidación ante cambio de prueba y al menos una referencia y documento; documentar el cambio. Evitar broadening de docs completo para no dañar el presupuesto de cambios solo de docs; entradas explícitas `docs/evaluaciones/planner.md` y `docs/como-funciona.md`. (3) paso nuevo: mayor cambio al inventario de pasos sin beneficio probado.

La evidencia no demuestra que todos los globs del proyecto sean completos; el resto del ítem 11 sigue pendiente. Consultar `tests/verify-niveles/areas.test.mjs`, `cache.test.mjs`, `escenarios.test.mjs` y `lista.test.mjs`, `README.md` y herramientas de verificación antes de redactar alcance.
