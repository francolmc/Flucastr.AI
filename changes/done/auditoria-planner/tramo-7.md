# Tramo 7 — cambios de alcance

A10 revisado conforme a D-14: se distingue la incorporación de archivos necesarios al mismo A# según regla 4 de una nueva solicitud o cambio de resultado, que vuelve a exploración y Gate 1; se preservan solicitud, cobertura y evidencia. Una devolución corrigió la exigencia excesiva de Gate 1 para cualquier condición de daño, sin relajar la regla 4.

Prueba nueva: fallo inicial por aserciones antes de editar; 23/23 pruebas focalizadas y 58/58 regresiones. `./verify` y `./verify --cambios` pasaron con huella `e84f07d89b99`; `kit check` pasó A10. Scope sin errores; no puede comparar el plan ausente de la base y avisa de proporción de pruebas acumulada. No se demostró comportamiento en sesión real.

## Evidence
A10:
$ node --test tests/planner-validation/scope-change.test.mjs
exit 0
