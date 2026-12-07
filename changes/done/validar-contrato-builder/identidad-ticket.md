# Identidad y continuidad de los intentos

## Hallazgo comprobado

- `tools/run/escalera.mjs`, `historial()`, agrupa intentos por ruta literal del plan y número de tramo; no consulta un identificador de ticket ni el contenido de ese tramo.
- `runtime/kit-run.mjs` deriva `tickets/ticket-<segment>.md` del número de tramo y consulta ese mismo historial. `tools/run/estado.mjs` reconstruye estado por número de tramo.
- Cambiar el texto del plan o partir conceptualmente un tramo sin cambiar esa clave **no crea una identidad independiente**. Renombrar rutas o números solo para reiniciar contadores ocultaría el historial.
- Un `DONE` válido reinicia el contador; no debe registrarse para un tramo devuelto o incompleto. Las rectificaciones solo corrigen cierres indebidos con su fecha exacta, no reinician intentos legítimos.

## Corrección de la recomendación previa

No hace falta crear una identidad nueva para aplicar la opción existente de **reescribir o dividir el ticket y aprobar el plan de nuevo**: es una decisión explícita de recuperación, no un reinicio automático del contador. La documentación de paso 4 también contempla corregir el plan y relanzar. Mi indicación anterior de que era indispensable crear soporte de identidad fue demasiado restrictiva.

El plan dividido ya se aprobó. Si la persona decide continuar, conservar la clave y `runs.jsonl`, dejar constancia de que el relanzamiento es una decisión explícita tras la replanificación y no presentarlo como cupo automático nuevo. Preflight y escalera deben mostrar la situación real; no fabricar un DONE ni borrar registros. La interfaz de Pi no ofrece escalado de modelo por paso 3c.

Alternativa: mantener el trabajo en `partial` sin ejecutar más. Un mecanismo de identidad/linaje independiente sería una mejora distinta, no un requisito para la opción de recuperación existente.
