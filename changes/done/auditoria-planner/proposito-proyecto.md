# Exploración: propósito y documentos de proyecto

## Estado contrastado

- `define-project/SKILL.md` y `templates/proyecto.md` ya piden qué es, público, MVP, exclusiones, decisiones razonadas y repos cuando corresponda. `AGENTS.md` aporta una frase y reglas operativas, sin necesidad de copiar todo el proyecto.
- `prepare-project/SKILL.md` pide `docs/proyecto.md` para un workspace existente y la sección de despliegue si el archivo existe y le falta; no define con igual claridad cómo tratar un proyecto existente de un solo repo sin ese documento.
- El planner activa `prepare-project` si faltan `AGENTS.md` o `verify`, no solo porque falte `docs/proyecto.md`. Por tanto, un repo con esos dos archivos puede no recibir una propuesta de documentar su propósito. `planning.md` consulta documentación existente, sin inventar ausencias ni afirmaciones.
- En este kit no hay `docs/proyecto.md`; `AGENTS.md` describe el producto y `README.md` también puede contener contexto. La ausencia por sí sola no prueba que la comprensión sea insuficiente. No crear este documento real durante esta auditoría.
- La ceremonia de cierre exige actualizar `docs/proyecto.md` si el cambio es sustancial. Necesita preservar lo que existe y distinguir lo confirmado de lo pendiente; no debe inventar un archivo para cada cambio ni duplicar un README que ya cumple el propósito sin confirmar con la persona.

## Opciones

A. **Recomendada:** antes de proponer un documento nuevo, contrastar propósito, público, alcance y decisiones con lo que ya exista. Si el contexto vigente los explica suficientemente, enlazarlo y no crear otro archivo; si falta contexto material, proponer `docs/proyecto.md`, preguntar antes de crearlo y señalar como pendiente lo no confirmado. En cambios sustanciales, actualizar la fuente acordada sin borrar información ni inventar decisiones. No convertirlo en backlog ni documentación exhaustiva.

B. Crear siempre `docs/proyecto.md` para cada proyecto existente: más uniformidad, pero costo, duplicación y riesgo de inventar contexto o sobrescribir documentación.

C. No regular el caso: evita nuevas instrucciones, pero deja difuso cuándo descubrir y conservar el propósito.

Límites: inventariar y acordar el backlog es otro bloque (ítems 4, 7 y 14); no decidir aquí su ubicación ni migrar datos. Ninguna de las opciones demuestra que un agente obedecerá en una sesión real. Se requiere evaluación posterior autorizada.

## Evidencia

Lectura estática de skills, plantillas, `core/agents/planner.md`, `core/references/planner/planning.md`, `AGENTS.md` y estado de archivos. La cobertura de tests relevante aún no está inventariada; no se ejecutaron pruebas en esta exploración. El tramo 4 está revisado pero sus cambios siguen sin commit.
