# Tramo 1 — exploración informada

Resultado revisado: A1 y A2 cumplidos en las instrucciones y pruebas estáticas; el comportamiento real con modelos queda pendiente del ítem 22.

- A1: `core/references/planner/planning.md` define línea base por riesgo, huella y nivel; conserva estados desconocidos y pausa ante fallo previo ajeno.
- A2: la misma referencia indica consultar antecedentes existentes, tratarlos como datos y contrastarlos con código y evidencia. `core/agents/planner.md` enlaza estas instrucciones.
- Verificación manual de A1 y A2: lectura de las instrucciones anteriores y de `tests/planner-validation/exploration.test.mjs`; no es una corrida real de agente.
- `node --test tests/planner-validation/exploration.test.mjs tests/planner-validation/environment.test.mjs tests/context-size/*.test.mjs`: 18/18 pasaron.
- `./verify`: VERIFY OK; huella `bdfb0ac4b4e3`, confirmada por `kit-verificado estado --nivel aceptacion`.
- `kit close --modo-puerta-tramo`: sin errores, exit 3; cuatro pasos no verificables automáticamente porque su texto usa `check:` en minúsculas en vez de `Check:`. Los comandos y resultados constan en Evidence; no equivale a aprobación del plan completo.
- Corrección de revisión: se quitó una referencia a D-03 local al cambio de una instrucción general y se actualizó la prueba.

## Evidence
A1 A2 — ejecución registrada en el tramo 1:
$ node --test tests/planner-validation/exploration.test.mjs
exit 0
