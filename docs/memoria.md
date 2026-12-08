# Memoria del proyecto

Regla: máximo 30 entradas y 3 por cambio; para podar, borra líneas; nada de secretos ni credenciales.

- [decision] La memoria de cada proyecto vive en docs/memoria.md; el kit avisa si un cierre no la registra, pero nunca bloquea. (memoria-proyecto, 2026-12-07)
- [aprendizaje] Una regla escrita solo en la cabecera de un archivo no se cumple; hace falta un paso del cierre y un aviso comprobable. (memoria-proyecto, 2026-12-07)
- [decision] kit doctor revisa y repara Claude Code, Codex y Pi; --fix renueva lo antiguo según ~/.flucastr-ai/marca.json y no sobrescribe lo editado. (doctor-tres-herramientas, 2026-12-07)
- [aprendizaje] Toda prueba que instale el kit debe fijar HOME, CODEX_HOME y PI_CODING_AGENT_DIR en carpetas temporales; cambiar solo HOME escribe en la instalación real. (doctor-tres-herramientas, 2026-12-07)
- [aprendizaje] install.sh --only <herramienta> desinstala las demás; un comando que reinstale debe mirar antes el manifiesto. (doctor-tres-herramientas, 2026-12-07)
- [aprendizaje] Antes de añadir una tarifa a scripts/rates.json, buscar pruebas que usen ese modelo como «sin tarifa». (medidor-dolares, 2026-12-08)
- [decision] El US$ del medidor sale solo con --cost y --builder; la salida anterior no cambia. (medidor-dolares, 2026-12-08)
- [aprendizaje] Claude Code carga los agentes al abrir la sesión: tras reinstalar hay que reiniciarla antes de probar un agente. (builder-ligero, 2026-12-08)
- [decision] El builder de Claude Code tiene herramientas cerradas; si necesita otra, se añade en adapters/claude-code/agent-header.mjs. (builder-ligero, 2026-12-08)
- [decision] El avance en vivo es changes/<nombre>/avance.md, generado e ignorado en git; un paso [x] lo declara el builder, no significa verificado. (avance-en-vivo, 2026-12-08)
- [decision] Los tickets corren solo con kit run y format: 2, un tramo por ticket; el alcance del ticket N acumula los archivos de los tickets 1 a N. (modo-ticket, 2026-12-08)
- [aprendizaje] Al cambiar un control de la puerta, probar la entrada mal formada: un resultado «no verificable» no bloquea. (modo-ticket, 2026-12-08)
- [aprendizaje] En Claude Code, el retorno JSON de un plan con segment: queda INVALIDO en el observador (tools/run/termination.mjs:33); falta corregirlo. (modo-ticket, 2026-12-08)
- [decision] La huella de verify suma el contenido de HEAD sin changes/, no el id del commit: un merge sin cambios o un commit de solo planes no obliga a repetir verify. (huella-contenido, 2026-12-08)
- [aprendizaje] Una huella hecha solo de status y diff vale lo mismo en cualquier árbol limpio; para saber si algo ya se verificó hay que incluir lo confirmado. (huella-contenido, 2026-12-08)
- [decision] Tras Gate 1 el planner resuelve los bloqueos del builder y pregunta solo por la lista de daño (atascos.md, regla 4); `escalada: pedir` restaura las preguntas. (planner-autonomo, 2026-12-08)
- [aprendizaje] Un hallazgo anotado en el plan como «pendiente de un sí» puede ejecutarlo el builder; lo que espera a la persona va fuera del plan. (planner-autonomo, 2026-12-08)
- [aprendizaje] En el sandbox de Claude Code /tmp es de solo lectura; no escribir `TMPDIR=/tmp` en la verificación de un plan. (planner-autonomo, 2026-12-08)
