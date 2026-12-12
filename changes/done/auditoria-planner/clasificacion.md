# Exploración: cambio pequeño y recuperación

Estado: evaluación, no implementación. Referencias: `core/agents/planner.md` Hard Rules; `core/references/planner/planning.md` Choose the size; `tests/builder-contract.mjs` A4; `docs/investigaciones/flujos-agentes-traspaso.md` §2.1 y §5; `docs/evaluaciones/planner.md`.

## Actual

El planner hace cambios directamente solo cuando se cumplen las seis condiciones: un objetivo, un repo, límites de archivos/líneas, tipo permitido o prueba de comportamiento nuevo, ausencia de riesgos prohibidos, check ejecutable previo y que la persona no haya pedido plan/builder. Si aparece riesgo o excede límites durante la ejecución, detiene la vía rápida. Gate 0 también exige que pueda retomarse con seguridad. El usuario puede exigir plan.

`tests/builder-contract.mjs` comprueba literalmente la lista de riesgos, límites de líneas, prueba para nuevas conductas y Gate 2, incluyendo dos mutaciones negativas. No hemos comprobado aquí cobertura real de todas las seis condiciones ni que un modelo las aplique. El protocolo de `docs/evaluaciones/planner.md` no tiene resultados reales.

## Evaluación

- **Mantener reglas y añadir ejemplos verificables y casos de prueba** (recomendado): menos riesgo de modificar límites de seguridad; aclara cuándo procede planner, cuándo builder y cuándo detener/replanificar. La recuperabilidad complementa las condiciones, no las sustituye. Coste: instrucciones y pruebas adicionales; no demuestra obediencia real.
- Cambiar umbrales o sustituirlos por recuperabilidad: potencialmente reduce proceso, pero no hay mediciones para justificar el cambio y podría permitir cambios sensibles. Aplazar hasta tener evaluación aprobada y datos.
- No cambiar nada: evita trabajo y burocracia, pero deja ejemplos de aplicación y cobertura de límites por revisar.

Casos para contrastar: corrección pequeña con check antes de editar; comportamiento nuevo sin test; cambio de seguridad aunque sea de una línea; petición explícita de builder; cambio inicialmente pequeño que supera el límite; proyecto que no se puede retomar con seguridad. Ninguno se interpreta como autorización para dividir artificialmente un cambio.

## Siguiente decisión

¿Conservar los seis límites actuales y diseñar un tramo de ejemplos y pruebas que cubra los casos sin crear reglas duplicadas ni relajar seguridad? La comparación real entre plataformas y costos requiere autorización de presupuesto y sigue pendiente en el ítem 22. No se corrieron pruebas ni se cambiaron archivos de producto durante esta exploración.
