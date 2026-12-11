# Exploración: documentos de traspaso al builder

## Hallazgo comprobado

`core/skills/plan-change/SKILL.md` presenta `plan.md` como «the only document the builder receives» y como traspaso completo. Es una simplificación falsa para dos modos ya existentes:

- Tramos externalizados: `core/skills/plan-change/references/segments.md` indica leer el plan y el `tramo-N.md` activo; `core/skills/execute-plan/references/detalle.md` indica leer cada tramo antes de usarlo. El plan conserva índice y contexto acordado.
- Tickets: `runtime/kit-run.mjs:243` y `tools/run/prompts.mjs:38–46` seleccionan el ticket; `docs/kit-run.md:231` y `core/skills/execute-plan/references/detalle.md` describen que el builder recibe el ticket, no el plan. El harness conserva la aprobación y la verificación; no son propiedades inferibles del ticket. Los tickets solo corren con `kit run`.

El resultado no implica que una sesión real haya fallado por esta descripción. Sí implica que un lector puede recibir instrucciones contradictorias antes de planificar y elegir un traspaso incorrecto.

## Alternativas

1. No cambiar nada: costo cero, mantiene contradicción.
2. Recomendada: aclarar en la cabecera y el texto introductorio de la skill el traspaso normal, tramos vinculados y ticket vía `kit run`; enlazar a las referencias ya existentes y preservar límites y contratos. Añadir prueba estática que distinga explícitamente los tres modos, incluyendo las garantías del harness para tickets. Sin cambios a runtime, contrato ni plantillas.
3. Rediseñar traspaso y formatos o añadir un generador: mayor costo y riesgo; sin evidencia suficiente de que se necesite. No propuesto.

La skill mide 6000 bytes y su límite es 6144. La edición debe respetarlo. Línea base: `node --test tests/context-size/*.test.mjs`: 14/14. `cmp -s templates/plan.md core/skills/plan-change/references/template.md` devuelve 0. Pruebas estáticas no miden comprensión humana ni sesiones reales; la evaluación sigue pendiente.
