# Tramo 10 — aceptación y caché

A13 revisado según D-17: Level 3 puede reutilizar pasos aprobados solo si el proyecto lo declara y la huella vigente cubre entradas y dependencias; se informa qué se reutilizó. Si falta evidencia o cobertura, se ejecuta el paso; se respeta cualquier política de ejecución limpia más estricta. Construcción limpia y reutilización de pasos son conceptos distintos. No se cambió runtime ni contrato del proyecto.

Test-first falló por aserciones; tras una devolución se corrigió una regla que aún exigía siempre ausencia de caché y se agregó prueba negativa. A13 pasó 4/4; regresiones 56/56 y `./verify` completo pasó con huella `feb72b2cbc9d` (23 pasos ejecutados, 17 reutilizados); `kit check` pasó A13. Scope sin errores; plan ausente en base y aviso de proporción acumulada. Los tests estáticos y los casos de caché existentes no demuestran cobertura de todos los globs ni comportamiento de otros proyectos.

## Evidence
A13:
$ node --test tests/planner-validation/verification-cache.test.mjs
exit 0
