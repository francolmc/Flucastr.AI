# Backlog

Documento vivo mantenido por el planner, según `kit/directives/backlog.md`. Orden de construcción acordado: directiva → plantilla → agentes → traspaso → comando → instalación. El objetivo inmediato es el mínimo instalable para seguir trabajando con el propio kit: todo `Must` es ese mínimo, en ese orden.

## Must


## Should

- [ ] B13 Skills del kit: capacidades reutilizables que usan los agentes; pospuesto hasta identificar una necesidad concreta
- [ ] B16 Hooks que hagan cumplir lo esencial de la directiva del planner aunque el agente lo olvide (bloquear commit/push y lectura de secretos); se decide la forma ahora que existe el lanzador
- [ ] B14 El planner gestiona más de un builder (se empieza con uno; decidir si hacen falta dos)
- [ ] B21 Modelos y razonamiento en `kit/models.conf`: configuración actual de Claude y Pi confirmada por la persona; Codex usa los valores por defecto. Falta validar los modelos elegidos en uso real y decidir los de Codex
- [ ] B22 Revisar el fallo del instalador cuando `TMPDIR` apunta a una carpeta inexistente

## Could

- [ ] B9 Mejorar el builder: reintentos automáticos ante fallo

## Won't

- [ ] B10 Verificación del sistema completo y observabilidad: fuera del mínimo por ahora (la validación por tarea está en B18 y la memoria en B19)

## Done

- [x] B20 Primera instalación real: la persona comprobó `claude-flucastr` y `pi-flucastr` desde otra carpeta y el reemplazo de `models.conf` al reinstalar
- [x] B12 Builder mínimo: integrado con `pi-subagents` y probado como subagente Pi con `gpt-6-luna high`, contexto nuevo y traspaso real; comprobó una reinstalación aislada
- [x] B18 Validación por tarea: ciclo real planner → builder → planner comprobado con B12.2, revisando informe y evidencia de la reinstalación aislada
- [x] B5 El kit se usa sobre sí mismo: el planner gestionó el backlog de este repo con las directivas instaladas, coincidentes con las del repo
- [x] B19 Memoria del proyecto: directiva integrada al planner; comprobada por inspección de creación, lectura selectiva, límite de 6.000 bytes y consolidación
