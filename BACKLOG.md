# Backlog

Reglas: `kit/directives/backlog.md`; mapa: `docs/workflow.md`.

## Must

- [ ] B120 Las tareas se abren en partes pequeñas visibles en el backlog, no en encargos sin fin; docs/tasks/B120.md
  - [ ] B120.1 Un encargo solo usa un ID que está en el backlog, con un máximo de reintentos; al pasarse, la subtarea se abre y la ficha dice por qué → prueba de `flucastr-handoff` con proyecto ficticio
  - [ ] B120.2 El triage deja las subtareas y su comprobación escritas antes del primer encargo → pruebas del kit
- [ ] B121 Al cerrar una tarea sus encargos se eliminan y su ficha se archiva; docs/tasks/B121.md
  - [ ] B121.1 Las directivas dicen lo mismo: los encargos son temporales, se borran en `Done` o `Won't` y no se archivan → pruebas del kit
  - [ ] B121.2 Un comando del kit borra los encargos e informes de una tarea cerrada, dice cuáles y conserva la evidencia → prueba con proyecto ficticio
  - [ ] B121.3 La ficha de una tarea cerrada se archiva al cerrarla → prueba de `flucastr-archive`
- [ ] B118 Un problema ajeno a la comprobación de la tarea se anota aparte y no se persigue dentro de ella
- [ ] B119 No empezar la siguiente subtarea con la anterior sin commit

## Should

## Could

- [ ] B94 Escenarios de aceptación ejecutables cuando haya comando de pruebas; docs/tasks/B90.md

## Won't

- [ ] B82.2 Triage del planner y búsqueda previa del builder («el código es memoria») — sin evidencia (18 de 18 en un turno, 16 de 16 en cadena); se reabre con un caso real del fallo (handoff, repo y modelo); docs/tasks/B82.md
- [ ] B61 Continuidad planner–builders — interrumpida sin validar; superada por B72–B78; evidencia: docs/tasks/B61.md (subtareas B61.1–B61.9 allí)
- [ ] B64.2–B64.5 Regresión por trazas y mutaciones — sobredimensionada; ver docs/tasks/B64.md
- [ ] B56 Registrar consumo/costo de sesiones y builders de Claude: datos reales, estimados y ausentes — sin necesidad concreta; el consumo no importa por ahora (decisión de la persona, 24-12-2026)
- [ ] B57 Evaluar consumo y costo disponibles en Codex e incorporar registro equivalente si es posible — sin necesidad concreta; el consumo no importa por ahora (decisión de la persona, 24-12-2026)
- [ ] B58 Atribuir consumo con precisión a tareas y calcular diferencias entre referencias (antes B51.3) — sin necesidad concreta; el consumo no importa por ahora (decisión de la persona, 24-12-2026)
- [ ] B14 Planner: builders en paralelo — sin necesidad concreta; se reactiva si aparece
- [ ] B59 Resumen diario de consumo (antes B51.4) — sin necesidad concreta
- [ ] B9 Reintentos automáticos del builder — contradice builder-blockers
- [ ] B10 Verificación integral y observabilidad: fuera del mínimo por ahora (validación por tarea B18; memoria B19)
- [ ] B31 Resolver el aviso de Codex — cancelada por la persona
  - [x] B31.1 Roles y guard en servidor temporal compartido → comprobado con proveedor y Git simulados
  - [ ] B31.2 Conectar interfaz al servidor compartido → cancelada por la persona
- [ ] B32 Delegación del builder como subagente en Codex — cancelada por la persona
- [ ] B33 Investigar la baja productividad de Codex — cancelada por la persona

## Done

- [x] B117 Tope de 8 encargos por tarea; solo la persona lo amplía, desde su terminal (B117.1–B117.3) → 55 pruebas del kit y 5 roturas deliberadas; sin modelo real ni reinstalar; docs/tasks/B117.md
- [x] B116 Reinstalar borra lo que dejó la v2 fuera del kit (enlaces, agentes y comandos sin editar) → previous-version.test y ensayo sobre una copia
- [x] B115 El builder corre con el modelo y nivel de `models.conf` en Claude Code y Codex → builder-launch.test y ambas herramientas con modelo simulado
- [x] B114 En Pi el builder corre con el nivel configurado, el comando de encargos se encuentra y un cambio propio fuera de alcance no se consulta → handoff-command.test
- [x] B113 Menos tokens: medir consumo, menos pasos por encargo y aviso de sesión larga; ahorro sin medir en uso real; docs/tasks/B113.md
  - [x] B113.1 `flucastr-usage` → cifras iguales a las medidas en Pi
  - [x] B113.2 `flucastr-handoff`, builder en primer plano → handoff-command.test
  - [x] B113.3 Aviso de sesión larga (no verificado en Codex) → context-notice.test
- [x] B112 Solo se deja una tarea sin terminar si la persona lo pide o está bloqueada por algo externo, anotando en su ficha qué falta; es texto, sin freno en código
- [x] B111 El planner se detiene menos: tras tres encargos sin validar cambia de enfoque solo, arregla lo pequeño y el kit le devuelve una vez el cierre si hubo trabajo del builder (falta verlo con un modelo real); docs/tasks/B111.md
  - [x] B111.1 Freno sin aprobación de la persona → scope-strategy.test
  - [x] B111.2 `directives/delegating.md` y triage antes del primer encargo → pruebas del kit
  - [x] B111.3 Devolución única tras trabajo del builder → turn-handover.test y herramientas reales con modelo simulado
- [x] B110 Antes de aprobar una tarea, el planner dice qué se podrá probar, cuándo está terminada y qué puede impedir cerrarla (`directives/triage.md`; falta verlo con un modelo real); docs/tasks/B110.md
