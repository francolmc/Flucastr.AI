# Backlog

Documento vivo mantenido por el planner, según `kit/directives/backlog.md`. Orden de construcción acordado: directiva → plantilla → agentes → traspaso → comando → instalación. El objetivo inmediato es el mínimo instalable para seguir trabajando con el propio kit: todo `Must` es ese mínimo, en ese orden.

## Must

- [ ] B64 Aislar las pruebas de instalación del entorno real
- [ ] B65 Corregir rutas especiales en instalador y lanzadores
- [ ] B66 Preservar el kit previo si falla la reinstalación
- [ ] B70 Compatibilizar instalación nueva y consumo sin perder privacidad
- [ ] B67 Definir e implementar el manejo de comandos preexistentes al instalar
- [ ] B68 Definir el cierre y la evidencia de handoffs interrumpidos
- [ ] B69 Evaluar continuidad entre sesiones nuevas de planner y builders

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

- [ ] B61 Continuidad de contexto entre planner y builders — interrumpida sin validar; evidencia y pendientes en docs/tasks/B61.md
  - [x] B61.1 Flujo y evidencia parcial de Don Financio → ficha
  - [x] B61.2 Controles de contexto → 27 pruebas deterministas; ejercicio real B61.3
  - [x] B61.6 Prueba autorizada: 3.800 bytes → 27 pruebas; planner corrigió equivalencia
  - [x] B61.5 Validación por escenario y equivalencia → regla restaurada; 27 pruebas deterministas
  - [x] B61.4 Regresiones B61.3 → reintentos y límite de informes <2.000 bytes comprobados
  - [ ] B61.9 Interpretación de evidencia → revisión fallida
  - [ ] B61.8 Validador → bloqueada por B61.9
  - [ ] B61.7 Validador local de handoffs e informes → bloqueada por B61.8
  - [ ] B61.3 Continuidad real → falta planner nuevo

- [ ] B10 Verificación del sistema completo y observabilidad: fuera del mínimo por ahora (la validación por tarea está en B18 y la memoria en B19)
- [ ] B31 Resolver el aviso de Codex — cancelada por decisión de la persona
  - [x] B31.1 Evaluar roles y guard en servidor temporal compartido → comprobado con proveedor y Git simulados
  - [ ] B31.2 Conectar la interfaz al servidor compartido conservando instrucciones, configuración y guard → cancelada por decisión de la persona
- [ ] B32 Delegación del builder como subagente en Codex — cancelada por decisión de la persona
- [ ] B33 Investigar la baja productividad de Codex — cancelada por decisión de la persona

## Done

- [x] B63 Preservar B61 → WIP 469530b; detalle en docs/tasks/B63.md
- [x] B62 Auditar el proceso → diagnóstico y límites en docs/tasks/B62.md; sistema sin validar
- [x] B60 Asegurar la transferencia al builder de verificaciones para diseños aprobados → 26 pruebas deterministas; sin sesión real ni fidelidad visual demostrada; contexto en docs/project.md
- [x] B52 Incorporar guías de diseño de producto y visual bajo demanda → fuentes fijadas y 40 pruebas deterministas; sin sesión real ni mejora demostrada, CLI y escritorio nativo no verificados; contexto en docs/project.md
  - [x] B52.1 Evaluar fuentes y seguridad → comparación documental con casos ficticios; revisión parcial, sin auditoría completa
  - [x] B52.2 Integrar referencias y licencias → instalación y lanzamientos ficticios de Claude, Codex y Pi verificados
- [x] B51 Registrar uso Pi y builders identificables en JSON local → 18 pruebas ficticias y sesión real controlada con lanzador RPC tras el refactor; cobertura incompleta, instalación e interacción no verificadas; contexto en docs/tasks/B51.md
  - [x] B51.1 Formato JSON y diferencias → datos ficticios; sin integración Pi
  - [x] B51.2 Instantáneas privadas por proyecto: guardar/consultar → datos ficticios; sin integración Pi
  - [x] B51.7 Algoritmos Pi/ccusage → fuentes y fixtures aislados v20.1.3; builders sin validación real en esta evaluación
  - [x] B51.5 Métricas Pi a pedido → 14 pruebas ficticias; integración real: B51.6 y B51.8
  - [x] B51.6 Builders directos sin duplicar; JSON v2 compatible con v1 → 17 pruebas ficticias y sesión real controlada; cobertura incompleta
  - [x] B51.8 Costos estimados con evidencia suficiente → 17 pruebas ficticias y save/list real controlado
  - [x] B51.9 Compartir cálculo sin alterar comportamiento → 18 pruebas ficticias y save/list real controlado previo
- [x] B47 Autonomía supervisada y resumen a pedido → pruebas deterministas; sesión real sin herramientas solo para B47.1. YOLO existente sin nueva sesión; configuración por proyecto postergada hasta necesidad concreta
  - [x] B47.1 Reducir preguntas rutinarias → pruebas y sesión real sin herramientas
  - [x] B47.2 Resumir sesión a pedido o cierre explícito → pruebas textuales; sin sesión real
- [x] B40 Revisar límites de seguridad y confirmación → inspección y pruebas deterministas; sin sesión real ni aislamiento demostrado; riesgos en docs/project.md
- [x] B44 Medir handoffs antes de delegar → pruebas deterministas de bytes; pauta no automática, sin sesión real; contexto actualizado
- [x] B54 Evaluar actualizaciones de contexto → pruebas deterministas; sin sesión real; contexto actualizado en docs/project.md
- [x] B55 Dividir la directiva YOLO preservando protecciones → cada parte bajo 4000 bytes; pruebas deterministas, sin sesión real
