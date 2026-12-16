# Backlog

Documento vivo mantenido por el planner, según `kit/directives/backlog.md`. Orden de construcción acordado: directiva → plantilla → agentes → traspaso → comando → instalación. El objetivo inmediato es el mínimo instalable para seguir trabajando con el propio kit: todo `Must` es ese mínimo, en ese orden.

## Must


## Should

- [ ] B13 Skills del kit: capacidades reutilizables que usan los agentes (cuáles hacen falta se decide cuando B12 y B18 estén probados)
- [ ] B19 Memoria del proyecto: un solo Markdown de tamaño acotado (entradas cortas y fechadas de tipo decisión o aprendizaje, con etiqueta de tema); al pasar el tope se consolida fusionando parecidas y descartando primero las viejas y no consultadas, nunca las decisiones vigentes; se carga solo lo relevante. Definir el algoritmo con la persona antes de escribirlo
- [ ] B16 Hooks que hagan cumplir lo esencial de la directiva del planner aunque el agente lo olvide (bloquear commit/push y lectura de secretos); se decide la forma ahora que existe el lanzador
- [ ] B14 El planner gestiona más de un builder (se empieza con uno; decidir si hacen falta dos)
- [ ] B21 Modelos y razonamiento en `kit/models.conf`: configuración actual de Claude y Pi confirmada por la persona; Codex usa los valores por defecto. Falta validar los modelos elegidos en uso real y decidir los de Codex
- [ ] B22 Revisar el fallo del instalador cuando `TMPDIR` apunta a una carpeta inexistente

## Could

- [ ] B9 Mejorar el builder: reintentos automáticos ante fallo

## Won't

- [ ] B10 Verificación del sistema completo y observabilidad: fuera del mínimo por ahora (la validación por tarea está en B18 y la memoria en B19)

## Done

- [x] B0 Reiniciar el repo desde cero y fijar alcance, comandos y lenguaje
- [x] B1 Directiva del backlog en `kit/directives/backlog.md`, aprobada por la persona
- [x] B15 Directiva de conducta del planner en `kit/directives/planner.md`, aprobada por la persona
- [x] B2 Plantilla de `BACKLOG.md` en `kit/templates/backlog.md`; comprobada: copiada a una carpeta vacía, las cinco secciones salen en el orden de la directiva
- [x] B11 Formato de los traspasos en `kit/directives/handoff.md`, aprobado por la persona
- [x] B17 Presupuesto de costos y contexto en `kit/directives/budget.md` y `kit/models.conf`, aprobado por la persona
- [x] B3 Agente planner en `kit/agents/planner.md`, aprobado; comprobado con `claude` y con `pi` reales en una carpeta vacía: leen las directivas, ofrecen crear `BACKLOG.md` y no crean nada sin aceptación
- [x] B4 `claude-flucastr` en `kit/bin/`; comprobado con herramientas simuladas (modelo `sonnet`/`haiku`, ruta del kit sustituida, rol builder con ID) y con `claude` real para el planner; el builder real se prueba en B12
- [x] B8 `pi-flucastr` en `kit/bin/`; comprobado con `pi` real: usa el modelo por defecto de Pi (B21)
- [x] B7 `codex-flucastr` en `kit/bin/`; comprobado con `codex` real: recibe el agente por `developer_instructions`, lee las directivas del kit y ofrece crear `BACKLOG.md`. Modelo y razonamiento de las tres herramientas en `models.conf` (4.ª columna) y el agente sabe con cuál corre
- [x] B6 Instalador `kit/install.sh`; comprobado en carpetas temporales. La reinstalación reemplaza `models.conf` desde el repositorio, comprobado en B20
- [x] B20 Primera instalación real: la persona comprobó `claude-flucastr` y `pi-flucastr` desde otra carpeta y el reemplazo de `models.conf` al reinstalar
- [x] B12 Builder mínimo: integrado con `pi-subagents` y probado como subagente Pi con `gpt-6-luna high`, contexto nuevo y traspaso real; comprobó una reinstalación aislada
- [x] B18 Validación por tarea: ciclo real planner → builder → planner comprobado con B12.2, revisando informe y evidencia de la reinstalación aislada
- [x] B5 El kit se usa sobre sí mismo: el planner gestionó el backlog de este repo con las directivas instaladas, coincidentes con las del repo
