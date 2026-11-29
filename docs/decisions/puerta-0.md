# Decisión: evaluar comprensión, riesgo y continuidad antes de planificar

## Contexto

Antes de proponer una ruta de trabajo, el planner necesita saber si comprende el cambio, qué riesgo tiene y si podrá retomarse sin perder el contexto. Saltar directamente a editar o a escribir un plan puede ocultar dudas de alcance, dependencias entre repositorios o información que todavía hace falta confirmar.

## Decisión

La Puerta 0 es la evaluación inicial de comprensión, riesgo y capacidad de retomar, antes de decidir entre la ruta corta y la ruta completa. Si falta información cuya respuesta puede cambiar el alcance, el comportamiento o la decisión, el planner la obtiene en Exploración y registra lo confirmado. Si el trabajo requiere un plan, la aprobación de la persona usuaria sigue siendo la Puerta 1; la Puerta 0 no la sustituye ni autoriza la ejecución.

La selección de ruta respeta las condiciones vigentes del planner: la ruta corta solo aplica cuando se cumplen todas las condiciones de cambio pequeño; ante duda se usa la ruta completa. Las decisiones de producto o alcance no se suponen.

## Consecuencias

- Se hacen visibles antes de construir las dudas que afectan el resultado, el riesgo y los requisitos para retomar el trabajo.
- Los planes pueden registrar contexto suficiente para que otra sesión continúe de forma segura.
- La evaluación no elimina la revisión humana: los cambios por plan requieren Puerta 1 y la evidencia queda sujeta a Puerta 2.
- La conversación puede requerir más Exploración si la comprensión o la continuidad no están aseguradas; no se presenta la incertidumbre como decisión tomada.

## Fuentes

- `core/agents/planner.md`, «Gate 0» y «Workflow»: evalúa comprensión, riesgo y retoma; las preguntas de comportamiento, alcance, repositorio y decisión se resuelven en Exploración.
- `core/skills/plan-change/SKILL.md`: reglas vigentes para decidir si aplica el cambio pequeño y para preparar planes y tramos verificables.
- [Guía del kit](../guide.md): describe el flujo, las Puertas 1 y 2 y que el trabajo no pequeño va por plan.
