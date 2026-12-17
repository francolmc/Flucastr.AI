# Backlog

Documento vivo mantenido por el planner, según `kit/directives/backlog.md`. Orden de construcción acordado: directiva → plantilla → agentes → traspaso → comando → instalación. El objetivo inmediato es el mínimo instalable para seguir trabajando con el propio kit: todo `Must` es ese mínimo, en ese orden.

## Must

## Should

- [ ] B35 Comunicar claramente el cierre de una tarea y todas sus subtareas validadas, resumir los cambios y señalar que la persona realiza el commit y PR
- [ ] B26 Estadísticas por sesión: consumo y rendimiento; definir métricas útiles antes de implementar
- [ ] B27 Compactación controlada y óptima: decidir cuándo y cómo preservar el contexto relevante
- [ ] B29 Definir un sello de calidad general para cambios grandes, conservando la validación por tarea: evaluar pruebas unitarias y cobertura según proyecto y lenguaje, evaluaciones de agentes y pruebas Playwright cuando haya frontend; acordar criterios antes de implementar
- [ ] B28 Mostrar el agente planner dentro de la interfaz de Claude Code y Pi cuando sea posible; investigar las opciones de cada herramienta y el comportamiento anterior

## Could

- [ ] B14 El planner gestiona más de un builder para tareas en paralelo; pospuesto hasta identificar una necesidad concreta
- [ ] B13 Skills del kit: capacidades reutilizables que usan los agentes; pospuesto hasta identificar una necesidad concreta
- [ ] B9 Mejorar el builder: reintentos automáticos ante fallo

## Won't

- [ ] B10 Verificación del sistema completo y observabilidad: fuera del mínimo por ahora (la validación por tarea está en B18 y la memoria en B19)
- [ ] B31 Resolver el aviso de Codex — cancelada por decisión de la persona
  - [x] B31.1 Evaluar roles y guard en servidor temporal compartido → comprobado con proveedor y Git simulados
  - [ ] B31.2 Conectar la interfaz al servidor compartido conservando instrucciones, configuración y guard → cancelada por decisión de la persona
- [ ] B32 Delegación del builder como subagente en Codex — cancelada por decisión de la persona
- [ ] B33 Investigar la baja productividad de Codex — cancelada por decisión de la persona

## Done

- [x] B34 Plantillas para traspaso, informe, proyecto e instrucciones; backlog existente reutilizado y memoria y archivo sin plantilla por simplicidad → comprobado por inspección
  - [x] B34.1 Crear plantillas de traspaso e informe → comprobado por inspección contra la directiva de traspaso
  - [x] B34.2 Crear plantillas mínimas de proyecto e instrucciones → comprobado por inspección de contenido genérico y coherencia con las directivas
- [x] B21 Modelos y razonamientos de Claude y Pi validados según confirmación de la persona; sin detalle adicional de la evidencia en el backlog
  - [x] B21.1 Configurar los modelos elegidos para Codex → comprobado con lanzamiento aislado de ambos roles y argumentos capturados
- [x] B25 Rama por tarea y repositorio: protocolo de creación y reutilización comprobado por inspección y repositorios aislados; sin sesión real
  - [x] B25.1 Definir y comprobar el protocolo de nombre automático, creación segura y reutilización de la rama → inspección y Git en repositorios aislados; sin sesión real
- [x] B24 Soporte de repositorio único y workspace multirrepo: descubrimiento y protocolo de trabajo comprobados por inspección y estructuras aisladas; sin sesión real
  - [x] B24.1 Detectar y documentar repositorios confirmados al inicio, en salud y a pedido → comprobado por inspección de instrucciones y ejemplos aislados, incluido `.git` como archivo; sin sesión real
  - [x] B24.2 Organizar traspasos y trabajo del builder entre repos desde la raíz principal → comprobado con un workspace aislado y revisión de instrucciones; sin sesión real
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
