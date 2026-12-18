# Backlog

Documento vivo mantenido por el planner, según `kit/directives/backlog.md`. Orden de construcción acordado: directiva → plantilla → agentes → traspaso → comando → instalación. El objetivo inmediato es el mínimo instalable para seguir trabajando con el propio kit: todo `Must` es ese mínimo, en ese orden.

## Must

## Should

- [ ] B38 Validar Flucastr en una tarea pequeña de otro proyecto y registrar fricciones y límites
- [ ] B39 Evaluar si los documentos existentes permiten recuperar requisitos y decisiones tras cerrar tareas
- [ ] B40 Revisar límites de seguridad y confirmación del planner y builder e identificar riesgos concretos
- [ ] B46 Incorporar autonomía YOLO limitada a una tarea y sus subtareas, con exploración acotada, paradas de seguridad y caducidad explícita
- [ ] B44 Evitar traspasos que superen el límite de tamaño: revisar cómo comprobarlo antes de entregarlos al builder y definir una protección mínima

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
