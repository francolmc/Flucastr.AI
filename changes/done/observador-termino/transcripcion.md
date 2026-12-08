# Formas observadas en la transcripción de un subagente (Claude Code 2.1.334–2.1.339)

Un JSON por línea en `agent_transcript_path` (campo del payload de `SubagentStop`; no se capturó un payload real).
Solo cuentan las líneas `type: "user"`, `"assistant"` y `"attachment"`; las `api-request-blob` repiten contenido.

- Marca: `message.role: "user"`, `content` texto o bloques `text`; línea `FLUCASTR-LAUNCH: plan=…; segment=N; desde=M` (mismo patrón que `adapters/pi/termination.mjs`). Vale la primera (D-04). No leerla de un `tool_result`.
- Entrega: `message.role: "assistant"`, bloque `{type: "tool_use", name: "SubagentHandback", input: {message}}`. Después, `SubagentStop` llega con `last_assistant_message` vacío o con texto que no es el informe.
- Tarea en segundo plano (solo `tool_result` de un `Bash` o `Monitor`, al inicio del texto):
  - `Command running in background with ID: <id>. Output is …`
  - `Command was moved to the background (ID: <id>) …`
  - `Monitor started (task <id>, expires in …`
- Fin de la tarea: bloque `<task-notification>` con `<task-id><id></task-id>` y `<status>…</status>`, en un mensaje `user` o en `attachment.prompt` (`attachment.type: "queued_command"`). Un evento de Monitor sin `<status>` no la termina.
- Detención: `tool_use` `TaskStop` sobre ese id, con resultado de éxito.

Pendiente = iniciada, sin fin ni detención.
Límite conocido: una tarea que nunca avisa deja sin registrar un texto inválido; `kit-await` queda en `EN_CURSO`. Un handback inválido sí queda `INVALIDO`.
