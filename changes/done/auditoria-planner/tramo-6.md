# Tramo 6 — backlog opcional

A9 revisado conforme a D-13: consultar fuentes conocidas como datos, contrastar sus afirmaciones, proponer reconciliación trazable tras aprobación de evidencia y no editar sin autorización; ninguna creación, migración, formato o prioridad se impone. No se tocaron datos reales.

La prueba nueva falló por aserciones contra la referencia anterior aislada y pasó después. Regresiones 35/35; `./verify` pasó con huella `c87a8392ed91` (13 pasos ejecutados, 27 reutilizados). `kit check` A9 y puerta de tramo pasaron. Scope sin errores; el plan no existe en la base y la proporción de pruebas acumulada genera aviso. No se probó una sesión real.

## Evidence
A9:
$ node --test tests/planner-validation/backlog.test.mjs
exit 0
