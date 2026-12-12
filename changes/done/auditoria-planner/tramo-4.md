# Tramo 4 — workspace y detector

A6 y A7 revisados conforme a D-09–D-11. Las skills distinguen workspace de Git en la raíz, reconocen `.git` archivo o directorio y preservan aprobaciones. El detector reinicia el reloj al terminar un comando largo dentro del tope, sin eximir sondeos ni esperas indefinidamente.

Las 51 regresiones focalizadas pasaron. `TMPDIR=/tmp ./verify`: VERIFY OK, huella `287d29912144`, 183 s, 13 pasos ejecutados y 27 reutilizados. Puerta de tramo: exit 0. El fallo D4 previo y los límites de su diagnóstico están en `fallo-d4.md` y `tramo-4-evidencia.md`; no se probó que la ventana encontrada fuera su causa exacta. La sesión real de planner sigue pendiente.

El cierre del tramo 3, ya revisado, se registró retrospectivamente mediante `kit-escalera --resuelto --revision-aprobada`, pues su estado permanecía en curso y bloqueaba la puerta del 4. Se registró también el cierre del 4 tras su revisión.

## Evidence
A6:
$ node --test tests/planner-validation/workspace-definition.test.mjs
exit 0

A7:
$ node --test tests/kit-run/long-command-regression.test.mjs
exit 0
