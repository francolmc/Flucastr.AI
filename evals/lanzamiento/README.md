# Banco offline de lanzamiento

`node evals/lanzamiento/autoprueba.mjs` ejecuta cuatro fixtures aislados con el `kit-await` real. No llama a la red ni a modelos; sus métricas son **simuladas** y no sirven como medición de Haiku, gpt-luna ni Kelvo.

## Casos y métricas

`casos.json` mantiene oráculos esperados independientes de la salida observada. La autoprueba contrasta cada código de salida (`DONE`/0, `INVALIDO`/1, `EN_CURSO`/3 y `PEGADO`/4), rechaza un oráculo modificado y limpia cada directorio temporal mediante `finally`, también si falla una aserción. `sin-retorno` no se considera interrupción: sin término ni patrón de pegado, `kit-await` informa `EN_CURSO`.

Los cuatro campos de métricas son `continuoSolo` (sí/no), `donePrimera` (sí/no), `relanzamientos` y `tokens`. Los valores del banco llevan `origen: "simulado"`; los tokens no disponibles se dejan `null` y se declaran en `noDisponibles`, nunca como cero. Un dato real ausente se registra como `no verificado`; no se completa por inferencia.

## Captura futura de una corrida real

No se recogen mediciones en esta evaluación. Cuando exista autorización y acceso, registrar **una corrida por caso y modelo** (Haiku, gpt-luna y Kelvo si existe), con `n=1` hasta que el mismo caso/modelo se repita. No mezclar las corridas simuladas con las reales.

Formato JSONL sugerido, un objeto por corrida:

```json
{"caso":"retorno-valido","modelo":"Haiku","n":1,"origen":"real","fecha":"<ISO-8601 UTC>","continuoSolo":"<sí|no|no verificado>","donePrimera":"<sí|no|no verificado>","relanzamientos":"<entero|no verificado>","tokens":"<entero|no verificado>","procedencia":"<identificador de corrida y fuente de cada valor>"}
```

Para cualquier modelo no disponible —incluido Kelvo si no existe o no se puede ejecutar— anotar `no verificado` en vez de inventar una corrida o interpretar una ausencia como cero. Con `n=1` los resultados son exploratorios y no permiten conclusiones comparativas.
