# Backlog

Documento vivo mantenido por el planner, según `kit/directives/backlog.md`. Orden de construcción acordado: directiva → plantilla → agentes → traspaso → comando → instalación. El objetivo inmediato es el mínimo instalable para seguir trabajando con el propio kit: todo `Must` es ese mínimo, en ese orden.

## Must

## Should
- [ ] B55 Reducir el tamaño de la directiva YOLO sin perder reglas, límites ni paradas de seguridad; evaluar separación y comparar protecciones
- [ ] B54 Definir cuándo el planner evalúa actualizar project.md, proponer cambios en AGENTS.md o registrar aprendizajes tras decisiones relevantes y tareas validadas, sin ediciones innecesarias
- [ ] B44 Evitar traspasos que superen el límite de tamaño: revisar cómo comprobarlo antes de entregarlos al builder y definir una protección mínima
- [ ] B40 Revisar límites de seguridad y confirmación del planner y builder e identificar riesgos concretos
- [ ] B47 Diseñar y validar autonomía supervisada, modos temporales y resumen de sesión; explorar configuración por proyecto para planner, builder y YOLO, con opciones, formato y relación con YOLO actual por definir
- [ ] B51 Registrar por proyecto consumo y costo por sesión y tarea en JSON para consulta del planner; evaluar resumen diario y distinguir datos reales, estimados o ausentes
- [ ] B52 Buscar y evaluar un skill UI/UX popular y actualizado para web y móvil, preferentemente general, y definir cómo incorporarlo al planner con revisión de fuente y seguridad

## Could

- [ ] B41 Evaluar con un caso real si el flujo de diagnóstico y corrección de bugs necesita una adaptación mínima
- [ ] B14 El planner gestiona más de un builder para tareas en paralelo; pospuesto hasta identificar una necesidad concreta
- [ ] B9 Mejorar el builder: reintentos automáticos ante fallo

## Won't

- [ ] B10 Verificación del sistema completo y observabilidad: fuera del mínimo por ahora (la validación por tarea está en B18 y la memoria en B19)
- [ ] B31 Resolver el aviso de Codex — cancelada por decisión de la persona
  - [x] B31.1 Evaluar roles y guard en servidor temporal compartido → comprobado con proveedor y Git simulados
  - [ ] B31.2 Conectar la interfaz al servidor compartido conservando instrucciones, configuración y guard → cancelada por decisión de la persona
- [ ] B32 Delegación del builder como subagente en Codex — cancelada por decisión de la persona
- [ ] B33 Investigar la baja productividad de Codex — cancelada por decisión de la persona

## Done

- [x] B53 Gestionar bloqueos del builder → pruebas deterministas; sin sesión real. Excepción aceptada: task-yolo.md preexistente 4544/4000 bytes; corregir en B55
  - [x] B53.1 Detectar e informar bloqueos → probado con instrucciones deterministas
  - [x] B53.2 Evaluar bloqueos e interrupciones → probado con instrucciones deterministas
- [x] B38 Validar Flucastr en otro proyecto → persona reporta tareas completadas en Byteria, como pruebas locales y formulario; fricciones: salud y captura de contexto; sin inspección independiente
- [x] B50 Diseñar y probar un registro local y acotado de eventos de desarrollo → comprobado con pruebas deterministas; sin sesión Pi real ni activación, límite de rutas en docs/project.md
  - [x] B50.1 Diseñar el experimento local de eventos → comprobado con propuesta revisada y aprobada
  - [x] B50.2 Implementar almacenamiento privado y limitado → comprobado con archivos temporales y eventos ficticios
  - [x] B50.3 Integrar activación explícita y anotaciones en Pi → comprobado con pruebas deterministas y Pi simulado
- [x] B49 Mejorar la captura de ideas y contexto con tareas propuestas y fichas bajo demanda → comprobado con pruebas deterministas de instrucciones; sin sesión real
  - [x] B49.1 Detectar trabajos conversados, proponer tareas y preservar contexto en fichas → comprobado con pruebas deterministas de instrucciones
  - [x] B49.2 Consultar fichas al retomar y proponer preservación y archivo con aprobación al cerrar → comprobado con pruebas deterministas de instrucciones
- [x] B48 Mejorar salud y preparación de proyectos, con migración aprobada y exploración posterior del material histórico → comprobado por inspección y pruebas deterministas; sin migración ni sesión real
  - [x] B48.1 Proponer preparación y migración preservando información y aprobaciones → comprobado con pruebas de instrucciones para proyectos nuevos y existentes
  - [x] B48.2 Proponer exploración histórica y tratar posibles conflictos de memoria → comprobado con pruebas de instrucciones para memory.md y memoria.md
- [x] B39 Recuperar y aplicar decisiones confirmadas sin repetir preguntas rutinarias → comprobado por inspección y pruebas deterministas; sin sesión real del kit actualizado ni diagnóstico de la sesión YOLO relatada
- [x] B46 Incorporar autonomía YOLO limitada a una tarea y sus subtareas, con exploración acotada, paradas de seguridad y caducidad explícita → comprobado por inspección y pruebas deterministas; sin sesión real ni activación del modo
- [x] B45 Continuar la salud y migración con cambios y tareas aprobados, para un repositorio o workspace → comprobado por inspección y prueba determinista de instrucciones y tamaño; sin migración ni sesión real
- [x] B43 Mejorar la revisión de salud y migración de proyectos existentes, incluidos `AGENTS.md` y planes parciales → comprobado por inspección y pruebas de instrucciones; sin sesión real ni migración aplicada
- [x] B42 Indicar cuándo evaluar la consulta y el registro de memoria → comprobado por inspección y tamaño de directiva; sin sesión real con el kit reinstalado
- [x] B13 Evaluar necesidades de skills y scripts reutilizables → revisión de roles, directivas e instalación y lanzamiento existentes; sin fricción concreta identificada, no se propone crear ninguno por ahora
