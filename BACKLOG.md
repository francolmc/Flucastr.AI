# Backlog

Documento vivo mantenido por el planner, según `kit/directives/backlog.md`. Orden de construcción acordado: directiva → plantilla → agentes → traspaso → comando → instalación. El objetivo inmediato es el mínimo instalable para seguir trabajando con el propio kit: todo `Must` es ese mínimo, en ese orden.

## Must

- [ ] B61 Diseñar, implementar y comprobar controles de continuidad del contexto entre planner y builders durante todo el trabajo

## Should
- [ ] B56 Incorporar el registro de consumo y costo de sesiones y builders de Claude, distinguiendo datos reales, estimados y ausentes
- [ ] B57 Evaluar la disponibilidad de datos de consumo y costo en Codex e incorporar el registro equivalente cuando sea posible
- [ ] B58 Atribuir consumo con precisión a tareas y calcular diferencias entre referencias (antes B51.3)

## Could

- [ ] B41 Evaluar con un caso real si el flujo de diagnóstico y corrección de bugs necesita una adaptación mínima
- [ ] B14 El planner gestiona más de un builder para tareas en paralelo; pospuesto hasta identificar una necesidad concreta
- [ ] B9 Mejorar el builder: reintentos automáticos ante fallo
- [ ] B59 Evaluar la utilidad de un resumen diario de consumo (antes B51.4)

## Won't

- [ ] B10 Verificación del sistema completo y observabilidad: fuera del mínimo por ahora (la validación por tarea está en B18 y la memoria en B19)
- [ ] B31 Resolver el aviso de Codex — cancelada por decisión de la persona
  - [x] B31.1 Evaluar roles y guard en servidor temporal compartido → comprobado con proveedor y Git simulados
  - [ ] B31.2 Conectar la interfaz al servidor compartido conservando instrucciones, configuración y guard → cancelada por decisión de la persona
- [ ] B32 Delegación del builder como subagente en Codex — cancelada por decisión de la persona
- [ ] B33 Investigar la baja productividad de Codex — cancelada por decisión de la persona

## Done

- [x] B60 Asegurar la transferencia al builder de verificaciones para diseños aprobados → 26 pruebas deterministas; sin sesión real ni fidelidad visual demostrada; contexto en docs/project.md
- [x] B52 Incorporar guías de diseño de producto y visual bajo demanda → fuentes fijadas y 40 pruebas deterministas; sin sesión real ni mejora demostrada, CLI y escritorio nativo no verificados; contexto en docs/project.md
  - [x] B52.1 Evaluar fuentes y seguridad → comparación documental con casos ficticios; revisión parcial, sin auditoría completa
  - [x] B52.2 Integrar referencias y licencias → instalación y lanzamientos ficticios de Claude, Codex y Pi verificados
- [x] B51 Registrar uso Pi y builders identificables en JSON local → 18 pruebas ficticias y sesión real controlada con lanzador RPC tras el refactor; cobertura incompleta, instalación e interacción no verificadas; contexto en docs/tasks/B51.md
  - [x] B51.1 Definir formato JSON y calcular diferencias entre referencias → comprobado con datos ficticios; sin integración con Pi
  - [x] B51.2 Guardar y consultar instantáneas privadas separadas por proyecto → comprobado con datos ficticios; sin integración con Pi
  - [x] B51.7 Evaluar algoritmos de uso de Pi y ccusage → revisión de fuente y fixtures aislados de v20.1.3; builders sin validación real en esta evaluación
  - [x] B51.5 Capturar a pedido métricas de sesión Pi → 14 pruebas ficticias; integración real evaluada en B51.6 y B51.8
  - [x] B51.6 Incorporar builders directos sin duplicar consumo en JSON v2 compatible con v1 → 17 pruebas ficticias y sesión real controlada; cobertura incompleta
  - [x] B51.8 Mostrar costos estimados cuando haya evidencia suficiente → 17 pruebas ficticias y save/list de sesión real controlada
  - [x] B51.9 Compartir el cálculo de costos duplicado sin alterar comportamiento → 18 pruebas ficticias y save/list de sesión real controlada previa
- [x] B47 Autonomía supervisada y resumen a pedido → pruebas deterministas; sesión real sin herramientas solo para B47.1. YOLO existente sin nueva sesión; configuración por proyecto postergada hasta necesidad concreta
  - [x] B47.1 Reducir preguntas rutinarias → pruebas y sesión real sin herramientas
  - [x] B47.2 Resumir sesión a pedido o cierre explícito → pruebas textuales; sin sesión real
- [x] B40 Revisar límites de seguridad y confirmación → inspección y pruebas deterministas; sin sesión real ni aislamiento demostrado; riesgos en docs/project.md
- [x] B44 Medir handoffs antes de delegar → pruebas deterministas de bytes; pauta no automática, sin sesión real; contexto actualizado
- [x] B54 Evaluar actualizaciones de contexto → pruebas deterministas; sin sesión real; contexto actualizado en docs/project.md
- [x] B55 Dividir la directiva YOLO preservando protecciones → cada parte bajo 4000 bytes; pruebas deterministas, sin sesión real
