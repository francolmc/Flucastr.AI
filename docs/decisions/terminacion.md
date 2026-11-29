# Terminación de una ejecución del builder

## Contexto

El flujo necesita distinguir el resultado comunicado por el builder del estado registrado por un lanzador. Si se presentan como equivalentes, una respuesta válida podría confundirse con la evidencia de que el registro de ejecución se actualizó, aunque el contrato no asegura esa captura en todas las vías.

## Decisión

Se conserva el retorno terminal en una línea como interfaz del builder: `DONE` señala finalización y `PAUSED` solicita detenerse con motivo y datos para retomar. `INVALIDO` identifica un retorno que no satisface el contrato e `INTERRUMPIDO` una interrupción observada por el lanzador; la ausencia de progreso o un timeout no permite inferir por sí sola esta última condición.

Al completar, el lanzador añade `terminacion` al objeto del intento final en `runs.jsonl`, con fecha UTC de escritura y resultado. No debe cambiar los campos históricos de nivel superior, cuyo `fecha` conserva el significado de inicio del intento, ni marcar intentos intermedios o relanzados como terminales. Los datos adicionales de pausa copian los detalles de retorno correspondientes; `INVALIDO` e `INTERRUMPIDO` pueden incluir un retorno o detalle acotado.

## Consecuencias

- El retorno del builder y la evidencia persistida se pueden leer por separado.
- Un consumidor existente puede ignorar `terminacion` y seguir leyendo los campos históricos del intento.
- La marca terminal pertenece únicamente al intento final, no a cada intento de una misma ejecución.
- Quien documente o informe `DONE` no debe afirmar por ello que existe una línea terminal registrada en todos los modos de ejecución.

## Fuentes

- [`core/contracts/termination.md`](../../core/contracts/termination.md), contrato vigente del retorno y del registro terminal.
- [`core/agents/builder.md`](../../core/agents/builder.md), contrato de trabajo y formato de retorno del builder.
- [`scripts/kit-run.mjs`](../../scripts/kit-run.mjs), vía de ejecución del kit; su mención no implica que todas las vías de invocación pasen por ella.

## Límites comprobados

El contrato especifica el formato terminal y la escritura en el intento final; no establece que todo proceso, herramienta o ejecución externa produzca o capture siempre ese registro. No se afirma aquí cobertura universal ni comportamiento de vías no comprobadas.
