# Puerto de memoria
## Alcance
Describe el contrato para un futuro adaptador MCP; no implementa transporte ni cambia las rutas de cada cambio.
Las notas junto al plan tienen ≤15 líneas: `## Next action`, decisiones por ID y progreso; `progress.jsonl` es solo anexo.
El hook `memory/after-compact.mjs` emite punteros al plan y notas; no lee ni imprime el contenido de memoria.
## Operaciones
`leer({cambio})` → `{notas, decisiones, plan}`; error `cambio_no_encontrado`; ejemplo: `leer({cambio:"P07-memory"})`.
`escribir({cambio, seccion, texto})` → `{guardado:true}`; solo anexa progreso o actualiza notas permitidas; error `seccion_no_permitida`.
Ejemplo: `escribir({cambio:"P07-memory", seccion:"progreso", texto:"A1 completado"})` anexa una línea JSON como `{"t":"2026-11-28T12:00:00.000Z","seg":1,"tipo":"nota","o":"manual","texto":"A1 completado"}`; genera fecha y campos mediante el contrato de eventos, con redacción y truncado existentes.
`buscar({texto, cambio?})` → `{coincidencias:[{ruta, linea, fragmento}]}`; busca solo memoria accesible; error `consulta_vacia`.
Ejemplo: `buscar({texto:"Next action", cambio:"P07-memory"})` devuelve coincidencias sin secretos ni archivos de entorno.
Las entradas son objetos validados; las salidas son JSON sin contenido sensible; los errores usan códigos estables y mensaje breve.
El alcance incluye planes, notas, decisiones y progreso del cambio; excluye credenciales, `.env`, `old/` y contenido ajeno al cambio.
