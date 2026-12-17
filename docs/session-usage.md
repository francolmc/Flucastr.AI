# Consultar el uso de una sesión

Guía de consulta manual para Claude Code y Pi; no recopila sesiones ni genera informes automáticos.

## Claude Code

- En el prompt de Claude Code, ejecuta `/usage` y revisa el bloque **Session**. La documentación describe tokens de entrada/salida, lecturas y escrituras de caché, coste estimado por modelo y duración de API y de pared. Las cifras de caché y otros campos pueden no estar disponibles en todas las versiones/proveedores; la línea de caché principal requiere Claude Code 2.1.251 o posterior. `/clear` reinicia los totales de sesión.
- El coste es una estimación local basada en precios de lista, salvo que la organización configure `modelPricing`; no es una factura. En suscripciones Pro/Max/Ultra, el coste estimado no equivale al gasto/créditos del plan.
- Opcional: el status line recibe `model.id`/`display_name`, `cost.total_cost_usd`, duraciones de pared/API y uso de contexto de la respuesta más reciente. Para cache tokens recientes usa `context_window.current_usage`; `prompt_cache` resume la caché de la conversación principal (disponible desde 2.1.251). Sus campos pueden faltar o ser `null`; no interpretes ausencia como cero. El status line no añade uso de modelo por sí mismo.
- El desglose de atribución de `/usage` para planes Pro, Max, Ultra, Team y Enterprise informa porcentajes recientes de uso atribuidos a subagentes, skills, plugins y MCP. Es una atribución, no una contabilidad independiente por proceso o por trabajador.

## Pi

- Ejecuta `/session` durante una sesión: muestra archivo, ID, cantidad de mensajes, uso de tokens y coste. El pie interactivo también muestra modelo, contexto y uso/coste acumulado. Para ver la forma de volver a una sesión, la documentación indica `pi --continue` (sesión reciente del directorio) y `pi --resume` (selector); para consultar estadísticas de una ya abierta, usa `/session`.
- El formato documentado de uso de Pi incluye tokens de entrada/salida, `cacheRead`, `cacheWrite` y coste, asociados al modelo que respondió. Un cambio de modelo se registra. El coste depende de la información de uso/precio disponible; la documentación indica que modelos sin precio de catálogo pueden mostrar tokens sin coste. Si un campo no aparece, trátalo como no disponible, no como consumo cero. Evita sumar totales de ramas o mensajes más de una vez.
- Si la sesión está usando `pi-subagents`, ejecuta `/subagent-cost` para consultar el total combinado del padre y los hijos, con tokens/coste cuando sus metadatos estén disponibles. Pi solo no incorpora automáticamente al total de sesión el uso de hijos que llega únicamente en una notificación asíncrona; no uses `/session` o el pie por sí solos para inferir ese consumo. Si faltan artefactos/metadatos de ejecución, el total combinado puede ser un límite inferior o marcar datos no disponibles.

## Atribuir el uso al builder

No confundas el resumen del planner con el consumo del builder. En esta configuración, `kit/bin/flucastr` lanza la herramienta CLI con el rol elegido, y `kit/models.conf` configura modelos distintos por herramienta/rol; son pistas de qué se pidió ejecutar, no prueba del modelo realmente atendido ni una cifra de consumo.

- **Claude Code:** `/usage` consulta la sesión del proceso en el que se ejecuta. El status line documenta caché de la conversación principal, expresamente excluyendo subagentes. El desglose de plan puede atribuir parte del uso a subagentes, pero no demuestra que haya una cuenta separada del builder lanzado como CLI ni que esté incluido en el bloque Session. Consulta cada proceso/sesión disponible y no sumes ni atribuyas componentes sin identificadores/evidencia.
- **Pi:** el planner puede lanzar `pi-subagents`; `/subagent-cost` es el mecanismo documentado para combinar uso del padre e hijos con metadatos disponibles. El builder lanzado por `flucastr pi builder <ID>` es otro proceso CLI: no se pudo comprobar que ese uso externo se incluya en el total de hijos del planner. Consulta `/session` en la propia sesión del builder cuando esté accesible y evita dar por incluido su consumo en el planner.

Si el modelo, la caché, duración o precio no se informa, anótalo como desconocido; no lo reconstruyas contando mensajes ni sumes una sesión hija que ya esté contabilizada. Ninguno de estos métodos sustituye los informes de facturación del proveedor.

## Fuentes y límites

- Claude Code, [Manage costs effectively](https://code.claude.com/docs/en/costs) y [Customize your status line](https://code.claude.com/docs/en/statusline): consulta documental, sin acceso a una sesión real. Particularmente, la atribución depende del plan y los campos cambian por versión.
- Documentación local instalada de Pi 1.10.0: `docs/usage.md`, `docs/sessions.md`, `docs/session-format.md`, `docs/message-types.md`, `docs/models.md`.
- Documentación local instalada de `pi-subagents` 0.90.0: `docs/observability.md` (apartado “Usage and cost accounting”).
- Inspección de `kit/bin/flucastr` y `kit/models.conf`: muestra el lanzamiento por rol y modelos configurados, no registros reales de uso.

No se inspeccionaron historiales de sesión ni credenciales, ni se consultaron APIs de facturación. No se instalaron herramientas ni se añadió telemetría, almacenamiento de conversaciones o credenciales. Lo descrito es una guía de lectura, no una medición real de este planner/builder.