# Backlog archive

## Done

- [x] B23 Consulta de salud a pedido: regla para revisar, informar hallazgos y pedir confirmación antes de mover o eliminar; validada por inspección y límite de tamaño
- [x] B30 Investigar el aviso de modo integrado de Codex: causa y alternativas documentadas; sin solución validada que conserve el servidor compartido y la configuración
- [x] B22 Instalador con `TMPDIR` inexistente: alternativa al temporal predeterminado; instalación, reinstalación y conflicto del agente Pi comprobados en aislamiento
- [x] B20 Primera instalación real: la persona comprobó `claude-flucastr` y `pi-flucastr` desde otra carpeta y el reemplazo de `models.conf` al reinstalar
- [x] B12 Builder mínimo: integrado con `pi-subagents` y probado como subagente Pi con `gpt-6-luna high`, contexto nuevo y traspaso real; comprobó una reinstalación aislada
- [x] B18 Validación por tarea: ciclo real planner → builder → planner comprobado con B12.2, revisando informe y evidencia de la reinstalación aislada
- [x] B5 El kit se usa sobre sí mismo: el planner gestionó el backlog de este repo con las directivas instaladas, coincidentes con las del repo
- [x] B19 Memoria del proyecto: directiva integrada al planner; comprobada por inspección de creación, lectura selectiva, límite de 6.000 bytes y consolidación
- [x] B16.1 Protección del planner de Pi para llamadas directas; comprobada con eventos simulados y lanzador aislado, sin validar despacho real de Pi
- [x] B16.2 Protección del planner de Claude para llamadas directas; comprobada con eventos JSON y lanzador aislado, sin modelo
- [x] B16.3 Protección del planner de Codex para Bash directo; comprobada con eventos JSON y lanzador aislado, sin modelo ni validación de despacho real
- [x] B16 Protecciones acotadas contra errores accidentales para los planners de Pi, Claude y Codex; validadas con pruebas deterministas, no son una barrera de seguridad completa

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
