# Tramo 11 — retorno y evidencia

A14 revisado conforme a D-18: DONE y la línea clásica son declaraciones, no evidencia independiente. La revisión coteja comando, nivel, resultado, huella, Scope y A#; distingue evidencia insuficiente de un fallo previo en el mismo árbol y evita repetirlo sin corrección. No se cambiaron parser, formato ni runtime.

Test-first: cuatro aserciones fallaron antes del cambio; A14 pasó 4/4 y regresiones 55/55. `./verify` completo pasó con huella `99f568052739` (21 pasos ejecutados, 19 reutilizados); `kit check` pasó A14. Scope sin errores; plan sin versión en base y aviso de proporción acumulada. Las pruebas estáticas no acreditan una sesión real.

Nota menor: la nueva redacción aplica la consulta de estado también a revisiones de bajo riesgo; observar en evaluación real si causa repeticiones innecesarias de comprobaciones ya realizadas.

## Evidence
A14:
$ node --test tests/planner-validation/builder-evidence.test.mjs
exit 0
