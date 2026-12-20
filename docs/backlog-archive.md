# Backlog archive

## Done

- [x] B53 Gestionar bloqueos del builder → pruebas deterministas; sin sesión real. Excepción aceptada: task-yolo.md preexistente 4544/4000 bytes; corregir en B55
  - [x] B53.1 Detectar e informar bloqueos → probado con instrucciones deterministas
  - [x] B53.2 Evaluar bloqueos e interrupciones → probado con instrucciones deterministas
- [x] B38 Validar Flucastr en otro proyecto → persona reporta tareas completadas en Byteria, como pruebas locales y formulario; fricciones: salud y captura de contexto; sin inspección independiente
- [x] B50 Diseñar y probar un registro local y acotado de eventos de desarrollo → comprobado con pruebas deterministas; sin sesión Pi real ni activación, límite de rutas en docs/project.md
  - [x] B50.1 Diseñar experimento local → propuesta revisada y aprobada
  - [x] B50.2 Almacenamiento privado y limitado → archivos temporales y eventos ficticios
  - [x] B50.3 Activación explícita y anotaciones Pi → pruebas deterministas y Pi simulado
- [x] B49 Mejorar la captura de ideas y contexto con tareas propuestas y fichas bajo demanda → comprobado con pruebas deterministas de instrucciones; sin sesión real
  - [x] B49.1 Detectar trabajos y preservar contexto en fichas → pruebas deterministas de instrucciones
  - [x] B49.2 Consultar fichas y proponer preservación y archivo aprobado al cerrar → pruebas deterministas de instrucciones
- [x] B48 Mejorar salud y preparación de proyectos, con migración aprobada y exploración posterior del material histórico → comprobado por inspección y pruebas deterministas; sin migración ni sesión real
  - [x] B48.1 Proponer preparación y migración preservando información y aprobaciones → comprobado con pruebas de instrucciones para proyectos nuevos y existentes
  - [x] B48.2 Proponer exploración histórica y tratar posibles conflictos de memoria → comprobado con pruebas de instrucciones para memory.md y memoria.md
- [x] B39 Recuperar y aplicar decisiones confirmadas sin repetir preguntas rutinarias → comprobado por inspección y pruebas deterministas; sin sesión real del kit actualizado ni diagnóstico de la sesión YOLO relatada
- [x] B46 Incorporar autonomía YOLO limitada a una tarea y sus subtareas, con exploración acotada, paradas de seguridad y caducidad explícita → comprobado por inspección y pruebas deterministas; sin sesión real ni activación del modo
- [x] B45 Continuar la salud y migración con cambios y tareas aprobados, para un repositorio o workspace → comprobado por inspección y prueba determinista de instrucciones y tamaño; sin migración ni sesión real
- [x] B43 Mejorar la revisión de salud y migración de proyectos existentes, incluidos `AGENTS.md` y planes parciales → comprobado por inspección y pruebas de instrucciones; sin sesión real ni migración aplicada
- [x] B42 Indicar cuándo evaluar la consulta y el registro de memoria → comprobado por inspección y tamaño de directiva; sin sesión real con el kit reinstalado
- [x] B13 Evaluar necesidades de skills y scripts reutilizables → revisión de roles, directivas e instalación y lanzamiento existentes; sin fricción concreta identificada, no se propone crear ninguno por ahora

- [x] B28 Mostrar el planner dentro de la interfaz cuando sea posible: indicador en Pi; en Claude se conserva la configuración y queda sin indicador persistente por falta de un método aditivo seguro comprobado → pruebas deterministas; sin sesión visual real
  - [x] B28.1 Mostrar el planner en Pi y, cuando respete la configuración existente, en Claude Code → comprobado con pruebas deterministas y límites explícitos

- [x] B29 Control de calidad proporcional para cambios grandes, con selección de pruebas y entorno según riesgos y aceptación explícita de riesgos pendientes → comprobado por inspección y tamaño de directiva; sin sesión real ni pruebas E2E de aplicaciones
- [x] B27 Acordar estrategia mínima de compactación y recuperación para Pi y Claude Code → comprobado con documentación y una sesión retomada en Pi; costo inmediato medido sin comparación de ahorro, Claude sin prueba real
- [x] B26 Guía mínima de estadísticas por sesión en Claude Code y Pi: consultas y atribución al builder → comprobado por documentación e inspección; sin sesiones reales ni resumen automático
- [x] B37 Registrar y proponer la rama base predeterminada confirmada de cada repositorio sin omitir la confirmación por tarea → comprobado por inspección y límite de tamaño; sin sesión real con el kit reinstalado
- [x] B36 Compactar `docs/project.md` y definir una regla general de medición y revisión → comprobado por inspección y tamaño; sin sesión real con el kit reinstalado
- [x] B35 Comunicar el cierre de la tarea y sus subtareas validadas, resumir cambios y recordar que la persona hace commit y PR → comprobado por inspección y límite de tamaño; sin sesión real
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
