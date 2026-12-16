# Backlog

Documento vivo mantenido por el planner, según `kit/directives/backlog.md`. Orden de construcción acordado: directiva → plantilla → agentes → traspaso → comando → instalación. El objetivo inmediato es el mínimo instalable para seguir trabajando con el propio kit: todo `Must` es ese mínimo, en ese orden.

## Must

- [ ] B20 Primera instalación real: la persona ejecuta `kit/install.sh` → se comprueba con `claude-flucastr` y `pi-flucastr` funcionando desde cualquier carpeta
- [ ] B12 Agente builder mínimo en `kit/agents/builder.md`: aprobado por la persona; falta probarlo con un traspaso real ejecutado con `claude-flucastr builder <ID>` → se comprueba con esa prueba
- [ ] B18 Validación por tarea (Polya: entender → ejecutar → validar esa solución, no el todo): las reglas ya están en `handoff.md` y `planner.md`; falta verlas funcionar en un ciclo real planner → builder → planner con una tarea pequeña, de a una → se comprueba con ese ciclo
- [ ] B5 Que el kit se use sobre sí mismo: este repo gestiona su backlog con la misma directiva

## Should

- [ ] B13 Skills del kit: capacidades reutilizables que usan los agentes (cuáles hacen falta se decide cuando B12 y B18 estén probados)
- [ ] B19 Memoria del proyecto: un solo Markdown de tamaño acotado (entradas cortas y fechadas de tipo decisión o aprendizaje, con etiqueta de tema); al pasar el tope se consolida fusionando parecidas y descartando primero las viejas y no consultadas, nunca las decisiones vigentes; se carga solo lo relevante. Definir el algoritmo con la persona antes de escribirlo
- [ ] B16 Hooks que hagan cumplir lo esencial de la directiva del planner aunque el agente lo olvide (bloquear commit/push y lectura de secretos); se decide la forma ahora que existe el lanzador
- [ ] B14 El planner gestiona más de un builder (se empieza con uno; decidir si hacen falta dos)
- [ ] B21 Modelos y razonamiento de Pi y Codex en `kit/models.conf`: hoy usan los valores por defecto de la herramienta; elegir uno por rol (Claude ya tiene `sonnet high` para el planner y `haiku low` para el builder, propuestos por el planner y sin validar)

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
- [x] B6 Instalador `kit/install.sh`; comprobado en carpetas temporales: copia el kit, enlaza los dos comandos, funciona desde otra carpeta y una reinstalación conserva `models.conf`
