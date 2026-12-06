# Diseño preliminar de pilotos de kit run

Estado: exploración; no autoriza ejecución ni cambia el estado del plan histórico `changes/kit-run/plan.md`.

## Objetivos confirmados

1. Evaluar con evidencia actual el objetivo histórico: coste del principal/revisor menor que tres veces el del builder, sin ediciones ni sondeos del principal en la ejecución medida.
2. Comprobar un recorrido real de `kit run --herramienta claude` y otro de `kit run --herramienta pi`; un subagente no sustituye esos recorridos.
3. Conservar el resultado histórico A4 = 6,6 como fallo histórico y distinguirlo de la medición nueva.

## Preparación sin gasto

- Revisar los límites y capacidades locales de los CLIs y del kit sin leer configuración sensible ni credenciales; identificar, sin prometerlo, si hay límite aplicable al proceso completo (builder y revisor), no solo a una llamada.
- Diseñar un repositorio temporal aislado con un cambio representativo de código, plan verificable y pruebas rápidas, sin secretos, red de producto ni acceso a proyectos reales. No ejecutar agentes/modelos en esta fase.
- Definir recogida de evidencia: versión del kit y modelos/effort, planes y diff, resultado del builder, verificación, revisión, número de intentos, permisos, efectos y límites. Redactar datos sensibles; no guardar prompts o registros que los contengan.
- Definir medición comparable para Codex: unidades y tarifas de `scripts/usage.mjs` como estimación, no facturación; identificar sesiones e intervalos, y separar builder y revisor. Si la atribución o la tarifa falta, resultado «no medible», nunca cero.
- Definir control de coste y tiempo antes de ejecutar, incluido cualquier reintento interno del harness; si no puede imponerse o comprobarse el límite, detener el piloto correspondiente. No debilitar permisos, sandbox ni pruebas.

## Hallazgos locales sin gasto

- `claude --help` ofrece `--max-budget-usd` en dólares solo con `--print`. No identifica equivalencia con un crédito Claude ni demuestra un tope compartido entre builder y revisor. `tools/run/commands.mjs` no añade esa opción a los procesos Claude; no hay límite global demostrado.
- `codex exec --help` y `pi --help`, filtrados por budget/cost/limit, no mostraron un límite monetario aplicable. Es una observación de la ayuda local, no prueba de que no exista otro mecanismo.
- `tools/run/escalera.mjs` fija `MAX_RELANZAMIENTOS = 1`: por defecto existe un relanzamiento automático compartido. El tramo 5 añadió `--sin-reintentos` / `--no-retries`: como máximo un builder y un revisor por invocación, con pruebas simuladas y sin omitir la escalera agotada. `tope_min` y `KIT_RUN_TOPE_MS` siguen siendo límites de tiempo, no de gasto; la opción tampoco limita el consumo interno de una llamada ni las invocaciones manuales.

## Aclaración externa sobre créditos Claude

Consulta de documentación pública de Anthropic: [Manage usage credits for paid Claude plans](https://support.claude.com/en/articles/12429409-manage-usage-credits-for-paid-claude-plans). Describe créditos de uso de planes personales Pro/Max/Ultra, distintos de créditos API; Claude y Claude Code comparten el consumo de créditos de uso, que continúa hasta el límite mensual o agotar saldo con recarga automática desactivada. Esto no identifica qué significa el «1 crédito» de la persona ni acredita un límite exclusivo por piloto, la unidad o el estado efectivo de su cuenta. No se accedió a la cuenta ni se cambiaron ajustes. La persona confirmó que agotó el uso incluido de su suscripción, pagó uso adicional y le queda como máximo 1 crédito para Claude; también confirmó que la recarga automática está desactivada. Según la fuente, con recarga desactivada el consumo de créditos de uso continúa hasta agotar saldo o alcanzar el límite mensual. Es un límite compartido de cuenta, no un presupuesto exclusivo del piloto ni evidencia de atribución por proceso; la persona debe evitar otros consumos durante la medición. No se ha comprobado la unidad de facturación ni cómo distinguir consumo incluido si la cuota se reinicia.

## Corridas propuestas, aún no autorizadas

- Codex: un cambio real representativo para medir A4, máximo un piloto; sin correcciones ni relanzamientos automáticos si no puede garantizarse el presupuesto. Éxito A4: ambos costes medibles, builder > 0, razón revisor/builder < 3 y sin ediciones ni sondeos del principal. Una muestra pasa el piloto, no demuestra rendimiento estadístico general.
- Claude: un recorrido real del builder, verify, puerta y revisor en repo aislado, únicamente tras verificar cómo se aplican al piloto el saldo compartido restante y la recarga desactivada que confirmó la persona, evitar cualquier otro consumo simultáneo y recibir autorización expresa. El medidor actual devuelve `null` para costes Claude; un supuesto tipo de cambio o un máximo en dólares no prueba equivalencia ni atribución por proceso. Si la cuenta cambia de cuota, saldo, recarga o unidad, o no puede comprobarse el control, no lanzar y registrar bloqueo.
- Pi: un recorrido real análogo, con un límite explícito todavía por determinar. No se considera éxito un retorno simulado o incompleto.
- En cualquier recorrido, usar `--sin-reintentos`; al primer fallo o permiso inesperado, parar y registrar; no usar modos de bypass. El control de intentos no sustituye al límite verificable de gasto.

## Comprobaciones reales mínimas autorizadas por la persona

- Pi: `pi --no-session -p --model openai/gpt-6-luna --thinking low --tools read,grep,find,ls 'Responde solamente: OK'` devolvió `OK`, exit 0, una invocación.
- Claude: `claude -p --permission-mode plan --permission-prompts none --model claude-haiku-5-5 --effort low --max-turns 1 --max-budget-usd 0.10 'Responde solamente: OK'` devolvió `OK`, exit 0, una invocación. Aviso del CLI: la sesión puede vencer hasta 2026-12-07. El límite del comando se expresó en USD; no se ha comprobado el consumo en créditos ni una equivalencia.
- Son pruebas directas de conexión con modelos, **no** recorridos de `kit run`, no ejercitan builder/verify/puerta/revisor y no demuestran A4. No se midieron costes por rol, no se repitieron llamadas y no se usaron credenciales explícitas.

## Después de las pruebas

- Contrastar resultados con los criterios históricos y el comportamiento actual; si algo falla, diagnosticar y planificar su corrección, no marcarlo cumplido.
- Revisar la decisión histórica que condicionaba Claude/Pi a A4, documentando que R06b implementó sus lanzadores después; pedir decisión explícita si el criterio o su interpretación cambian.
- Solo cuando el resultado y su destino sean aprobados, planear el archivo del plan histórico: preservar los cuatro registros y mantener correcto el consumidor de `tools/verify/pasos.mjs` mediante pruebas. Hasta entonces no mover, editar ni cerrar `changes/kit-run/`.

## Decisiones necesarias antes de historias ejecutables

- Presupuesto total para Codex y Pi y unidad verificable; la persona pidió que sean pocos pero no fijó una cifra.
- La persona confirmó saldo máximo de 1 crédito de uso adicional y recarga desactivada. Falta acordar la comprobación previa al piloto, excluir actividad simultánea y resolver atribución por proceso; el saldo es compartido, no un límite dedicado.
- Cambio representativo y forma de atribución de costes. El límite de intentos por invocación tiene pruebas simuladas; aún no es evidencia de un recorrido real.
- Momento y autorización expresa de cada corrida con coste. La aprobación de preparación sin gasto no autoriza ejecuciones reales.
