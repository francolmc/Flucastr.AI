# Project memory
<!-- Optional, at most 6,000 bytes. Short dated entries in the person's language: - YYYY-MM-DD [topic] [decision|learning] Text. -->

- 2026-12-27 [friction] [learning] Escribir el encargo copiando `templates/handoff.md`: con `**Areas:**` en vez de `## Areas`, `prepare` pasa y el alcance falla después de construir (B140).
- 2026-12-27 [friction] [learning] En una tarea nueva, correr `prepare` antes de cualquier cambio pequeño del planner; si no, lo rechaza como cambios de otra tarea (B140).
- 2026-12-28 [friction] [learning] Si un encargo pide mostrar solo algunos elementos de una lista, decir el orden y probar con muchos: las ramas salieron alfabéticas y ocultaban la relevante (B142).
- 2026-12-28 [friction] [learning] Antes de encargar texto para una directiva, mirar su tope: desde B143 están en `kit/tests/budget.test.mjs`.
- 2026-12-28 [friction] [learning] Editar `flucastr-builder.md` exige añadir su `cksum` a `flucastr-builder.shipped`, o falla la prueba de instalación; y una prueba con un documento byte por byte bloquea cualquier relleno (B143).
- 2026-12-28 [friction] [learning] Entre `prepare` y `accept` no editar backlog ni fichas: `accept` lo rechaza como cambio fuera de Areas (B143).
- 2026-12-28 [friction] [learning] Al añadir una regla de consultar a la persona, revisar `autonomy.md`: manda sobre las demás y puede anularla (B144).
- 2026-12-28 [friction] [learning] El guard del planner rechaza cualquier comando que nombre los archivos del tope de encargos, aunque solo busque en el código: leer los scripts en vez de buscar ese nombre (B145).
- 2026-12-28 [friction] [learning] En una prueba, exigir el mensaje propio y no una palabra suelta: el aviso de otro paso nombraba el mismo comando y la prueba pasaba sin el rechazo (B146).
- 2026-12-28 [friction] [learning] `claude -p` no carga artifacts: medir el arranque de Claude pide una sesión interactiva. Denegar solo su conector cargó la herramienta `Artifact` propia (+13k).
- 2026-12-28 [friction] [learning] Probar un freno en sesión real: el planner de prueba necesita backlog con tarea aprobada y no cambia el mensaje del builder; pedir el intento prohibido en el encargo (B149).
- 2026-12-28 [friction] [learning] Si un encargo pide partir o interpretar comandos, listar como escenarios operadores pegados (`&&cmd`), comillas y escapes justo antes del separador: sin ellos sobrevivieron 7 mutaciones (B153).
- 2026-12-28 [bench] [learning] `flucastr claude` no admite la palabra `planner` (antes llegaba a Claude como mensaje; desde B155 se rechaza). Una prueba con herramienta falsa debe comprobar que el mensaje llega, y antes de repetir corridas reales se lee la transcripción de una (B151: 1,24 USD perdidos).
- 2026-12-28 [planner-rules] [learning] Una regla escrita solo sobre delegar no frena los cambios pequeños del planner: escribirla sobre cualquier cambio de producto (B154).
- 2026-12-29 [direction] [decision] La persona quiere que Flucastr funcione: no cambiarlo por otro kit ni congelarlo antes.
- 2026-12-29 [harness-design] [learning] Superpowers y Gentle AI casi no bloquean por código y Spec Kit, OpenSpec y BMAD no mostraron bloqueos (solo documentación): sus reglas son instrucciones.
- 2026-12-29 [harness-design] [learning] Cada pieza de un harness supone un fallo del modelo: quitarlas de una en una y medir (Anthropic); instrucciones cortas y pocos bloqueos (OpenAI, Claude Code).
- 2026-12-29 [harness-design] [learning] Un freno que deduce el estado de documentos (fichas, marcas) da falsos bloqueos: apoyarlo en Git y pruebas, y decir en el mensaje cómo salir (B157; fuentes y propuesta 1.0 en la ficha B157, en el historial de git).
- 2026-12-29 [friction] [learning] Una regla en una directiva que se lee a demanda no rige al retomar con «sigamos»: ponerla en las de arranque o que el kit la imprima (B164).
- 2026-12-29 [harness-design] [learning] Un freno puede cumplir su regla y no servir: comprobarlo desde quien lo usa y en los dos sentidos (avisa y deja de avisar) (B158).
- 2026-12-30 [friction] [learning] En `## Check`, el comando no puede llevar comillas invertidas (ni en una regex: usar \x60): `prepare` lo rechaza (B167).
- 2026-12-30 [friction] [learning] Antes de reinstalar el kit, mirar si hay una sesión abierta que lo use (`pgrep -x pi`): los scripts cambian bajo ella (B168).
- 2026-12-31 [friction] [learning] Un freno corregido se comprueba con la secuencia real completa: pedir solo «aceptar antes» no bastaba, porque el último reintento traía solo pruebas (B165).
- 2027-01-01 [friction] [learning] Al cambiar la conducta de un guard, buscar todas las pruebas que exigen la anterior y ponerlas en Areas: dos quedaron fuera y costaron un encargo más (B171.2).
- 2027-01-02 [friction] [learning] Datos ficticios no prueban el formato real: el consumo de builders de Pi daba cero con las pruebas en verde; antes de encargar, mirar los nombres de campos de un registro real (B172).
- 2027-01-02 [friction] [learning] Una prueba con Pi simulado pasó con un campo de evento inventado (`outcome` en vez de `aborted`): en el encargo, copiar la forma desde los tipos instalados de Pi; y para probar un tope en sesión real, calcularlo contra el tamaño de la tarea (B173).
