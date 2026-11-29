# Decisión: idioma según la persona usuaria

## Contexto

El kit tiene instrucciones compartidas para agentes y skills, documentación para sus mantenedores y conversaciones con personas usuarias que pueden cambiar de idioma. Mantener las instrucciones operativas uniformes facilita su mantenimiento; la respuesta debe seguir siendo accesible para quien solicita el trabajo.

## Decisión

Las instrucciones operativas de agentes y skills se escriben en inglés. La documentación del repositorio se mantiene en español. Los agentes responden en el idioma que usa la persona usuaria, y cambian si la conversación cambia de idioma. Se conservan sin traducir los identificadores, rutas, marcadores, comandos y fragmentos de código. Los mensajes emitidos por comandos permanecen en español.

## Consecuencias

- Las instrucciones compartidas no dependen del idioma de cada interacción, mientras que las respuestas se adaptan a la conversación.
- La documentación ordinaria permanece consistente en español; las excepciones de anonimización documentadas se tratan como excepciones y no cambian esta regla general.
- Al editar instrucciones o documentación se debe respetar la separación anterior y no traducir identificadores o sintaxis ejecutable.

## Fuentes

- `AGENTS.md`, «Invariantes»: instrucciones operativas en inglés, documentación en español y respuestas en el idioma de la conversación.
- `core/agents/planner.md` y `core/agents/builder.md`: instrucciones explícitas para detectar y seguir el idioma de la persona usuaria.
- `docs/como-funciona.md`, apartado «Idioma»: resume la regla y enlaza las excepciones documentadas en `changes/done/idioma-adaptable/excepciones.md`.
