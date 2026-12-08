# Decisions — planner-autonomo

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | El planner resuelve los bloqueos tras Gate 1 por defecto en todos los proyectos y pregunta solo por la lista de daño. | La persona responde tarde y no quiere detener el trabajo. | 2026-12-08 | active |
| D-02 | En `auto` el planner puede subir de modelo una vez por ticket sin preguntar. | La persona aceptó lo recomendado. | 2026-12-08 | active |
| D-03 | La lista de daño es: datos o esquema; accesos, seguridad, secretos o dinero; contrato de API o lo pedido; pruebas debilitadas o `verify` en rojo; acciones que solo hace la persona. | La persona la aceptó y se ajusta con el uso. | 2026-12-08 | active |
| D-04 | Las pruebas existentes se ajustan solo al nuevo default y el comportamiento `pedir` sigue comprobado. | Cambiar el default no puede debilitar la cobertura. | 2026-12-08 | active |
| D-05 | Los diagnósticos `plan` y `decision` usan un texto neutro que sirve a `auto` y a `pedir` (la regla 4 y `escalada: pedir`), sin leer `escalada` dentro de `diagnostico()`. | `runtime/` no se toca en este plan y `kit run` llama a `diagnostico({ clase, senal })` sin política. | 2026-12-08 | active |
| D-06 | El rescate de la regla 4 es un lanzamiento adicional a los dos automáticos; en el paso 2 de la escalera, con `auto`, el planner elige la opción de paso 3 por la regla 4 en lugar de preguntar. | Lo pide A2 (un rescate único por ticket) y la escalera debe seguir coherente con la regla 4. | 2026-12-08 | active |
| D-07 | El tramo 3 corrige los hallazgos abiertos de los tramos 1 y 2: `QUE_HACER.plan` y `.decision` sin «sin preguntar» (preguntan por riesgo de daño o si `escalada` es `pedir`), la primera línea de `atascos.md` con `pedir` exigiendo sí, y la fila `plan` de `paused-and-interrupted.md` con un cambio de A# preguntado por la regla 4 (c). | La revisión del planner lo dejó para el tramo 3 con el sí pendiente; cae en *Scope* y no cambia pruebas más allá de A3. | 2026-12-08 | active |
| D-08 | La persona conserva los ajustes de D-07, agrega `core/references/planner/launch.md` al plan y aprueba volver a sellarlo. | Sin ese archivo, el planner seguiría preguntando al ampliar el alcance. | 2026-12-08 | active |
