# Investigación del fallo D4

`TMPDIR=/tmp ./verify` falló en el paso 13: `tests/kit-run/run.mjs`, caso D4, terminó PAUSED `pegado (sin_avance)` en vez de DONE mientras simulaba una espera legítima por `./verify`. La huella fallida es `16d61d5499b6`. El caso previo de aceptación no se modificó. No se repitió `verify`.

## Hallazgo reproducible y límite

En D4 el builder falso emite `comando_iniciado` para `./verify`, espera 5 s, emite `comando_terminado` y después escribe el estado y termina. El detector (`tools/run/pegado.mjs`) reconoce el comando largo solo mientras está abierto, pero no registra su finalización como avance; su reloj sigue desde el inicio. Con los umbrales de D4 (2 s sin avance, sondeo cada 200 ms), existe una ventana entre la finalización del comando y la salida del builder en la que un sondeo puede cortarlo.

Se reprodujo determinísticamente la evaluación, sin repetir la suite: con el comando abierto a los 4,9 s devuelve `ok`; con su evento terminado a los 5,001 s devuelve `pegado/sin_avance`. Eso demuestra la ventana lógica, **no prueba** que haya causado la corrida fallida: sus eventos temporales ya no están disponibles, pues la suite limpia su temporal. Tampoco se ha demostrado una falla ajena preexistente bajo la misma huella; hay evidencia de D4 pasando en `changes/done/kit-run-pegado/plan.md`.

## Recomendación

Cubrir la ventana con una regresión determinista nueva y corregir conservadoramente el detector para que el fin de un comando largo declarado reinicie el tiempo sin avance sin eximir indefinidamente ni contar sondeos como avance. Mantener D4 y todas las pruebas existentes sin debilitar, probar también que transcurrido el umbral se detecta el bloqueo. Tras una modificación justificada, ejecutar la prueba focalizada y `TMPDIR=/tmp ./verify`; un segundo fallo de verify pausa. Esta corrección afecta lógica concurrente y requiere plan y builder. Después resolver el archivo `.git` de worktree en A6 y revisar la evidencia completa del tramo 4.
