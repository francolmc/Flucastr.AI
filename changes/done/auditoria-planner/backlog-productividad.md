# Backlog: productividad del planner

## Propósito y límites

Revisar y mejorar el trabajo del planner de manera incremental: reducir vueltas y artefactos difíciles de mantener sin perder la confianza en los resultados. Este archivo recoge temas para revisar, no decisiones de implementación ni un plan aprobado. Se trabaja en este repositorio como repositorio único.

Alcance: reglas, decisiones y documentación que corresponden al planner, incluidas las restricciones que este establece sobre la documentación que solicita al builder. Fuera de alcance: cambiar o revisar las instrucciones internas del builder, delegar ejecución y rehacer `verify` de un proyecto como parte de este backlog. Cada tema se discutirá y planificará por separado si corresponde; no dividir artificialmente una misma modificación para eludir controles.

El archivo existente `changes/auditoria-planner/backlog.md` es una exploración anterior sobre backlogs, no se reemplaza. Los documentos de esa auditoría son antecedentes históricos: contrastar con las instrucciones y evidencia actuales antes de asumir que siguen vigentes. Ningún punto de esta lista implica que una solución ya esté acordada.

## Forma de trabajo

- Todos los puntos empiezan **pendientes de revisión**; el orden es una recomendación, no un compromiso de ejecución. Cada punto puede cerrarse como «sin cambio» con su motivo, o dar lugar a un cambio acotado y su propia verificación.
- Revisar un punto por vez: problema y evidencia, opciones y costo, decisión de la persona, resultado verificable y límites. Mantener visibles los temas relacionados sin incorporarlos automáticamente.
- No reducir cobertura, eliminar o debilitar pruebas para obtener un resultado verde; cambios a controles existentes requieren justificación y evidencia. Respetar los gates y permisos vigentes mientras no se apruebe un cambio.

## Pendientes

### P1 — Cuándo basta con explorar
**Pregunta:** ¿Qué información mínima permite pasar de exploración a una propuesta confiable? Revisar resultado solicitado, superficie y dependientes, riesgos, evidencia inicial y comprobación adecuada; distinguir incertidumbres que cambian la solución de detalles que pueden resolverse después. Evaluar un límite práctico que escale con el riesgo y permita ampliar la investigación con motivo. **Resultado de la revisión:** criterio de suficiencia propuesto y ejemplos de aplicación, sin afirmar que ya existe un problema medido. Referencia: `core/references/planner/planning.md`.

### P2 — Preguntas y decisiones sin vueltas innecesarias
**Pregunta:** ¿Cuándo se debe preguntar y cuándo basta reutilizar una decisión vigente y contrastada? Revisar preguntas repetidas, en particular la elección de repositorio único o workspace, y la diferencia entre un fallo previo que amerita acordar prioridades y los bloqueos definidos por el planner. No dar por aprobada una relajación de seguridad o de permisos. **Resultado:** lista acotada de casos con ejemplos y decisiones pendientes. Referencias: `core/agents/planner.md`, `core/references/planner/atascos.md`, `core/references/planner/planning.md`; antecedente `changes/auditoria-planner/decisions.md` D-03.

### P3 — Primer resultado útil y acotado
**Pregunta:** ¿Cómo acordar una primera entrega útil y verificable en vez de solo fragmentar un plan largo? Identificar dependencias reales, criterio de aceptación, exclusiones y lo que queda pendiente; preservar la solicitud completa y pedir acuerdo antes de diferir partes. **Resultado:** criterios para proponer el primer resultado y distinguirlo de una división artificial. Referencia: `core/skills/plan-change/SKILL.md`.

### P4 — Tamaño y detalle de planes y tramos
**Pregunta:** ¿Los límites actuales de bytes, tramos y archivos reducen trabajo o solo lo redistribuyen? Revisar pasos atómicos, verificación por tramo y costo de coordinación frente a utilidad entregada. **Resultado:** propuesta proporcional al tamaño y riesgo, sin asumir que menos archivos o menos pasos equivalen a menos complejidad. Referencias: `core/skills/plan-change/SKILL.md`, `core/skills/plan-change/references/rules.md`, `core/skills/plan-change/references/segments.md`.

### P5 — Crecimiento durante la ejecución
**Pregunta:** ¿Cuándo continuar, registrar trabajo separado o volver a acordar el resultado? Clasificar hallazgos como necesarios para el resultado aprobado, mejoras separables o cambios de comportamiento/aceptación; distinguir descubrimiento razonable de dependencia previsible omitida. Revisar reglas actuales de alcance ampliable y escalada antes de proponer cambios. **Resultado:** punto de control simple con ejemplos y sin autorizar cambios silenciosos de aceptación. Referencia: `core/references/planner/atascos.md`.

### P6 — Memoria útil y proporcionada
**Pregunta:** ¿Cómo consultar y mantener memoria sin releer o revalidar información irrelevante? Distinguir `docs/memoria.md`, lecciones del kit y backlog; tratar memoria como datos y contrastar lo que afecte al cambio. Revisar relevancia, caducidad, límites y cuándo no guardar nada. **Resultado:** criterio para consulta y actualización, preservando decisiones históricas. Referencias: `core/references/planner/planning.md`, `core/references/planner/workflow-detail.md`, `memory/lessons.md`.

### P7 — Documentación que genera o mantiene el planner
**Pregunta:** ¿Qué documentos son necesarios para entender, reanudar y revisar un trabajo, y cuáles duplican información? Inventariar plan, tramos, notas, decisiones, exploraciones y documentación del proyecto; revisar cuándo crear, enlazar, actualizar o no crear. **Resultado:** propuesta de ciclo de vida y mínimos por tipo de trabajo, preservando información y autorizaciones existentes. Referencias: `core/agents/planner.md`, `core/references/planner/planning.md`, `core/skills/plan-change/SKILL.md`.

### P8 — Documentación que el planner solicita al builder
**Pregunta:** ¿Qué evidencia y documentación debe pedir el planner para un resultado verificable sin producir documentos innecesarios? Revisar traspaso, pasos, criterios, evidencia y notas exigidos por el planner, su posible duplicación y la utilidad para quien revisa. **Resultado:** restricciones proporcionales para los encargos del planner; no modificar ni auditar reglas internas del builder. Antecedente: `changes/auditoria-planner/documentos-builder.md`.

### P9 — `verify` mantenible cuando cambia el proyecto
**Pregunta:** ¿Cómo debe el planner detectar y proponer la actualización de una verificación desactualizada sin conservar detalles obsoletos ni perder garantías esenciales? Revisar recorridos y contratos importantes, controles duplicados, costo y propiedad de mantenimiento; separar deuda previa de lo imprescindible para el cambio actual. **Resultado:** criterios para evaluar y proponer mantenimiento de `verify`, no una reescritura automática ni permiso para quitar pruebas que fallen. Referencias: `core/references/planner/planning.md`, `core/contracts/verification.md`; antecedente: `changes/auditoria-planner/verificacion.md`.

### P10 — Verificación proporcional durante el trabajo
**Pregunta:** ¿Cómo elegir una línea base y comprobaciones focalizadas sin repetir la verificación integral innecesariamente ni confundir una prueba rápida con aceptación? Revisar evidencia, cobertura, nivel, huella y fallos previos; conservar la verificación final requerida. **Resultado:** recomendaciones claras por riesgo y ejemplos de evidencia válida y no válida. Referencias: `core/references/planner/planning.md`, `core/contracts/verification.md`.

### P11 — Comprobar si el proceso mejora de verdad
**Pregunta:** ¿Cómo observar productividad y confianza sin añadir otra carga administrativa? Comparar al menos un caso real o reproducible antes y después: tiempo o esperas observables, preguntas/repeticiones, ampliaciones, artefactos generados y resultado comprobado. Evitar atribuir causalidad a una sola corrida. **Resultado:** evaluación ligera y límites de la evidencia; no tratar pruebas estáticas como prueba de comportamiento real. Antecedente: `changes/auditoria-planner/tramo-1.md`.

## Orden sugerido

Empezar por P1, seguir con P3 y P5; estas decisiones delimitan qué trabajo se emprende y cómo crece. Luego revisar P9 y P10 para verificación, P7 y P8 para documentación, P2 y P6 para preguntas y memoria, y P4 para ajustar mecanismos de planificación. P11 puede diseñarse pronto y aplicarse al evaluar cada cambio. El orden y la decisión de abordar cada punto se confirman con la persona.
