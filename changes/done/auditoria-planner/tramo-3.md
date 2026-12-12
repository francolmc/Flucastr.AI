# Tramo 3 — clasificación

A5 revisado conforme a D-08: seis ejemplos coherentes con las condiciones existentes, sin cambiar los umbrales ni crear excepciones. La prueba estática falló antes de añadir la sección y pasó después. No demuestra el comportamiento de una sesión real: ítem 22 pendiente.

Regresiones: 26 pruebas pasan; `TMPDIR=/tmp ./verify` pasó en 447 s (20 pasos ejecutados, 20 reutilizados), huella `f1eae3c1cf38`. `kit check --segment 3`: A5 pasa. Puerta de tramo: exit 0. `kit scope`: sin errores para archivos de producto; no verificable el plan contra la base porque no existe allí.

## Evidence
A5:
$ node --test tests/planner-validation/classification.test.mjs
exit 0
