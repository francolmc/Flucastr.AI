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
- `tools/run/escalera.mjs` fija `MAX_RELANZAMIENTOS = 1`: existe un relanzamiento automático compartido. `tope_min` y `KIT_RUN_TOPE_MS` son límites de tiempo, no de gasto; no garantizan un solo intento. Hay que resolver este control antes de correr el piloto, sin simular una restricción que no existe.

## Corridas propuestas, aún no autorizadas

- Codex: un cambio real representativo para medir A4, máximo un piloto; sin correcciones ni relanzamientos automáticos si no puede garantizarse el presupuesto. Éxito A4: ambos costes medibles, builder > 0, razón revisor/builder < 3 y sin ediciones ni sondeos del principal. Una muestra pasa el piloto, no demuestra rendimiento estadístico general.
- Claude: un recorrido real del builder, verify, puerta y revisor en repo aislado, únicamente si se demuestra un mecanismo que respete como máximo **1 crédito Claude en total**, o si la persona controla y confirma explícitamente otro límite equivalente. El medidor actual devuelve `null` para costes Claude; un supuesto tipo de cambio o un máximo en dólares no prueba equivalencia. Sin mecanismo seguro, no lanzar y registrar bloqueo.
- Pi: un recorrido real análogo, con un límite explícito todavía por determinar. No se considera éxito un retorno simulado o incompleto.
- En cualquier recorrido, primer fallo o permiso inesperado: parar y registrar; no usar modos de bypass. Si el harness no permite impedir relanzamientos, el plan debe diseñar un control verificable antes de cualquier corrida real.

## Después de las pruebas

- Contrastar resultados con los criterios históricos y el comportamiento actual; si algo falla, diagnosticar y planificar su corrección, no marcarlo cumplido.
- Revisar la decisión histórica que condicionaba Claude/Pi a A4, documentando que R06b implementó sus lanzadores después; pedir decisión explícita si el criterio o su interpretación cambian.
- Solo cuando el resultado y su destino sean aprobados, planear el archivo del plan histórico: preservar los cuatro registros y mantener correcto el consumidor de `tools/verify/pasos.mjs` mediante pruebas. Hasta entonces no mover, editar ni cerrar `changes/kit-run/`.

## Decisiones necesarias antes de historias ejecutables

- Presupuesto total para Codex y Pi y unidad verificable; la persona pidió que sean pocos pero no fijó una cifra.
- Fuente y mecanismo efectivo del límite de 1 crédito Claude para ambos procesos y sus reintentos; actualmente desconocidos.
- Cambio representativo, forma de atribución de costes y cómo verificar que el número de intentos queda limitado sin manipular protección o aceptación.
- Momento y autorización expresa de cada corrida con coste. La aprobación de preparación sin gasto no autoriza ejecuciones reales.
