# Tramo 2 — proyecto vacío

A3 y A4 revisados: el planner deriva la carpeta sin Git ni AGENTS ni código a definición y la skill describe la inicialización con aprobación. El contrato de `doctor` no cambió. No se ejecutó una sesión real de agente.

Tras dos devoluciones por la misma prohibición demasiado amplia de ejecutar `doctor`, el planner aplicó la excepción de `atascos.md` regla 1: el test falló antes por faltar la condición de carpeta sin Git y pasó tras la corrección mínima en la skill. `./verify` completo pasó con huella `23bc4df26ddc`. Puerta de tramo: exit 0. D-07 enumeró los archivos acumulados en Scope sin ampliar el resultado aprobado.

## Evidence
Tramo 2: 44 pruebas de regresión pasaron. `./verify` pasó tras la corrección del builder con huella `2f13cc50470e` (423 s); después de la corrección mínima del planner pasó con huella `23bc4df26ddc` (475 s). La prueba de A4 falló antes de la corrección del planner porque faltaba la condición «sin Git», no por ausencia del archivo.

A3 A4:
$ node --test tests/planner-validation/empty-project.test.mjs
exit 0
