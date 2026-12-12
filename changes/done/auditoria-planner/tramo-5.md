# Tramo 5 — propósito del proyecto

A8 revisado según D-12: explorar fuentes suficientes sin crear documentos duplicados, proponer creación y pedir permiso, dejar desconocidos pendientes y preservar información al cerrar. Tras una devolución, se corrigieron la restricción indebida a cambios sustanciales durante exploración y la ambigüedad entre proponer y crear.

Regresiones: 31/31; `TMPDIR=/tmp ./verify` pasó con huella `e7082d498e77` (200 s; 13 ejecutados, 27 reutilizados). `kit check` A8 pasa y puerta de tramo exit 0. `kit scope` no detecta archivos fuera de Scope, avisa de la proporción de pruebas acumulada y no puede comparar el plan con la base porque allí no existe. Sin sesión real del planner.

## Evidence
A8:
$ node --test tests/planner-validation/project-purpose.test.mjs
exit 0
