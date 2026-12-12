# Tramo 9 — selección de comprobaciones

A12 revisado conforme a D-16: orientar la selección por superficie y dependientes, pruebas focalizadas y regresiones, tipos, lint y unidades disponibles; agregar integración cuando riesgo o contrato lo requieran. Las carencias se declaran y una comprobación parcial no sustituye la aceptación final. No se cambió el contrato de niveles ni el selector de globs.

Test-first falló por aserciones antes del cambio; A12 pasó 4/4 y regresiones 47/47. `./verify --cambios` pasó tras usar `TMPDIR=/var/tmp` por falta de espacio en `/tmp`. En revisión, `TMPDIR=/var/tmp ./verify` pasó con huella `dac620a3ff31` (13 pasos ejecutados, 27 reutilizados); `kit check` pasó A12. Scope sin errores; el plan no existe en base y hay aviso de proporción acumulada. No se demostró comportamiento en sesión real.

## Evidence
A12:
$ node --test tests/planner-validation/verification-selection.test.mjs
exit 0
