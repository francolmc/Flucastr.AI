# Decisions — P12-tests

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | El cambio abarca únicamente el repositorio Flucastr.AI. | Confirmado por la persona usuaria. | 2026-11-29 | active |
| D-02 | Comprobar todas las carpetas listadas salvo las excepciones explícitas harness/ y runtime/. | Son destinos propuestos que aún no existen; la columna de estado está desactualizada. | 2026-11-29 | active |
| D-03 | Inventariar en tests/structure/ los pares actuales identificables de envoltorio y destino y comprobar su delegación. | No existe un inventario central de pares en el mapa. | 2026-11-29 | active |
| D-04 | Agregar únicamente el flujo de estructura a tests/acceptance/. | No se especificaron otros flujos nuevos. | 2026-11-29 | active |
| D-05 | Ampliar el mismo plan y la misma rama para corregir el observador de terminación de Pi. | La persona usuaria eligió resolver el defecto descubierto durante P12 sin abrir otra rama. | 2026-11-30 | active |
| D-06 | Ampliar P12 en la rama actual para proteger el cierre y rectificar cierres prematuros mediante un evento auditable. | La persona usuaria eligió ambas protecciones en vez de un cambio separado. | 2026-11-30 | active |
| D-07 | Exigir --revision-aprobada para cierres nuevos y rectificar identificando explícitamente el cierre erróneo. | La persona usuaria eligió la opción A y aceptó actualizar consumidores. | 2026-11-30 | active |
