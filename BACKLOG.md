# Backlog

Reglas: `kit/directives/backlog.md`; mapa: `docs/workflow.md`.

## Must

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
- [x] B109 La ficha es obligatoria con subtareas, segundo handoff o decisiones que conservar; el doctor avisa (`task-without-sheet`); docs/tasks/B109.md
- [x] B108 Fichas archivadas con `flucastr-archive` (18 movidas aquí) y aviso de archivos grandes antes de que entren en git; docs/tasks/B108.md
- [x] B107 Al cerrar cada tarea el planner detecta qué documentos quedaron atrasados (`flucastr-doctor --docs`); docs/tasks/B107.md
- [x] B106 «Dónde estamos» de `docs/workflow.md` en pocas líneas; historial íntegro en `docs/archive/workflow-history.md`
- [x] B105 El freno de handoffs cuenta solo los que no quedaron validados (`flucastr-scope validated <ID>`); docs/tasks/B105.md
- [x] B104 El planner no cierra con `✅` una tarea abierta, pide aprobar la tarea completa y explica qué frena cada bloqueo (falta verlo con un modelo real); docs/tasks/B104.md
- [x] B103 `node kit/tests/harness-check.mjs` comprueba a mano la entrega de turno con Claude Code, Pi y Codex reales y un modelo simulado; docs/tasks/B103.md
- [x] B102 Cada respuesta del planner dice quién sigue, comprobado por el kit en Claude Code, Codex y Pi; docs/tasks/B102.md
- [x] B101 Claude lee el kit sin pedir confianza en cada sesión; comprobado por la persona; docs/tasks/B101.md
- [x] B100 El instalador actualiza su builder de Pi si nadie lo editó (el instalado llevaba desde el 15-12 sin actualizarse); docs/tasks/B100.md
- [x] B99 Todo documento del kit parte de una plantilla; corregida la de handoff; docs/tasks/B99.md
