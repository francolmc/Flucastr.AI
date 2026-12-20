# Backlog

Documento vivo mantenido por el planner, según `kit/directives/backlog.md`. Orden de construcción acordado: directiva → plantilla → agentes → traspaso → comando → instalación. El objetivo inmediato es el mínimo instalable para seguir trabajando con el propio kit: todo `Must` es ese mínimo, en ese orden.

## Must
- [ ] B51 Registrar por proyecto consumo y costo de Pi y sus builders por sesión y tarea en JSON para consulta del planner; evaluar resumen diario y distinguir datos reales, estimados o ausentes
  - [ ] B51.1 Definir formato JSON y calcular diferencias entre referencias, con ausencias y resultados incompletos → comprobado con datos ficticios
  - [ ] B51.2 Conectar Pi y pi-subagents y guardar y consultar instantáneas locales por proyecto sin contenido de conversaciones → comprobado con datos ficticios
  - [ ] B51.3 Identificar explícitamente inicio e instantánea o cierre de tarea y comprobar atribución y sesiones reanudadas → comprobado con datos ficticios
  - [ ] B51.4 Evaluar la utilidad del resumen diario y documentar la decisión → comprobado mediante revisión de la propuesta

## Should
- [ ] B56 Incorporar el registro de consumo y costo de sesiones y builders de Claude, distinguiendo datos reales, estimados y ausentes
- [ ] B57 Evaluar la disponibilidad de datos de consumo y costo en Codex e incorporar el registro equivalente cuando sea posible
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

- [x] B47 Autonomía supervisada y resumen a pedido → pruebas deterministas; sesión real sin herramientas solo para B47.1. YOLO existente sin nueva sesión; configuración por proyecto postergada hasta necesidad concreta
  - [x] B47.1 Reducir preguntas rutinarias → pruebas y sesión real sin herramientas
  - [x] B47.2 Resumir sesión a pedido o cierre explícito → pruebas textuales; sin sesión real
- [x] B40 Revisar límites de seguridad y confirmación → inspección y pruebas deterministas; sin sesión real ni aislamiento demostrado; riesgos en docs/project.md
- [x] B44 Medir handoffs antes de delegar → pruebas deterministas de bytes; pauta no automática, sin sesión real; contexto actualizado
- [x] B54 Evaluar actualizaciones de contexto → pruebas deterministas; sin sesión real; contexto actualizado en docs/project.md
- [x] B55 Dividir la directiva YOLO preservando protecciones → cada parte bajo 4000 bytes; pruebas deterministas, sin sesión real
