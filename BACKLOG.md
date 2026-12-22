# Backlog

Reglas: `kit/directives/backlog.md`; mapa: `docs/workflow.md`.

## Must

- [ ] B76 Alinear plantilla y medición de informes
- [ ] B77 Validación con git, independiente del modelo: diff dentro de Areas, preservados intactos
- [ ] B78 Guard técnico del builder: bloquear escrituras fuera de Areas
- [ ] B72 Frontera de lectura del builder: lee el repo, escribe solo en Areas; handoff = intención y aceptación
- [ ] B73 Revisar lo existente antes de escribir: el informe declara qué miró, reutilizó o preservó
- [ ] B75 Comprobar conexiones del flujo con datos ficticios por arnés; caso del header
- [ ] B68 Cierre y evidencia de handoffs interrumpidos; tras 2 sin validar, replantear
- [ ] B69 Comparar el mismo umbral de aceptación entre arneses y modelos
- [ ] B66 Preservar el kit previo si falla la reinstalación
- [ ] B65 Corregir rutas especiales en instalador y lanzadores
- [ ] B67 Definir e implementar el manejo de comandos preexistentes al instalar
- [ ] B74 Gestionar el agente Pi sin sobrescribir ajenos
- [ ] B70 Compatibilizar instalación nueva y consumo sin perder privacidad

## Should
- [ ] B56 Registrar consumo/costo de sesiones y builders de Claude: datos reales, estimados y ausentes
- [ ] B57 Evaluar consumo y costo disponibles en Codex e incorporar registro equivalente si es posible
- [ ] B58 Atribuir consumo con precisión a tareas y calcular diferencias entre referencias (antes B51.3)

## Could

- [ ] B41 Evaluar con un caso real si el diagnóstico y corrección de bugs necesita una adaptación mínima
- [ ] B14 Planner: builders en paralelo; pospuesto hasta identificar una necesidad concreta
- [ ] B59 Evaluar la utilidad de un resumen diario de consumo (antes B51.4)

## Won't

- [ ] B61 Continuidad planner–builders — interrumpida sin validar; evidencia y pendientes en docs/tasks/B61.md
  - [x] B61.1 Flujo y evidencia parcial de Don Financio → ficha
  - [x] B61.2 Controles de contexto → 27 pruebas; real: B61.3
  - [x] B61.6 Prueba autorizada 3.800 B → 27 pruebas; equivalencia corregida
  - [x] B61.5 Validación por escenario y equivalencia → regla restaurada; 27 pruebas
  - [x] B61.4 Regresiones B61.3 → reintentos y límite <2.000 B comprobados
  - [ ] B61.9 Interpretación de evidencia → revisión fallida
  - [ ] B61.8 Validador → bloqueada por B61.9
  - [ ] B61.7 Validador local de handoffs e informes → bloqueada por B61.8
  - [ ] B61.3 Continuidad real → falta planner nuevo

- [ ] B64.2–B64.5 Regresión por trazas y mutaciones — sobredimensionada; ver docs/tasks/B64.md
- [ ] B9 Reintentos automáticos del builder — contradice builder-blockers
- [ ] B10 Verificación integral y observabilidad: fuera del mínimo por ahora (validación por tarea B18; memoria B19)
- [ ] B31 Resolver el aviso de Codex — cancelada por la persona
  - [x] B31.1 Roles y guard en servidor temporal compartido → comprobado con proveedor y Git simulados
  - [ ] B31.2 Conectar interfaz al servidor compartido → cancelada por la persona
- [ ] B32 Delegación del builder como subagente en Codex — cancelada por la persona
- [ ] B33 Investigar la baja productividad de Codex — cancelada por la persona

## Done

- [x] B64 Aislar pruebas de instalación (incl. B64.1) → 6 tests pasan con destinos ficticios; solo este entorno; docs/tasks/B64.md
- [x] B71 Contrato común → diseño validado; brechas y límites: docs/tasks/B71.md
- [x] B63 Preservar B61 → WIP 469530b; docs/tasks/B63.md
- [x] B62 Auditar el proceso → diagnóstico y límites en docs/tasks/B62.md; sistema sin validar
- [x] B60 Transferir verificaciones de diseños aprobados al builder → 26 pruebas deterministas; sin sesión real ni fidelidad visual demostrada; docs/project.md
- [x] B52 Guías de diseño de producto y visual bajo demanda → fuentes fijadas y 40 pruebas deterministas; sin sesión real ni mejora demostrada, CLI y escritorio nativo no verificados; contexto en docs/project.md
  - [x] B52.1 Fuentes y seguridad → comparación documental con casos ficticios; revisión parcial, sin auditoría completa
  - [x] B52.2 Referencias y licencias → instalación y lanzamientos ficticios de Claude, Codex y Pi verificados
- [x] B51 Uso Pi y builders identificables en JSON local → 18 pruebas ficticias y sesión RPC real controlada tras refactor; cobertura incompleta, instalación e interacción no verificadas; docs/tasks/B51.md
  - [x] B51.1 Formato JSON y diferencias → datos ficticios; sin integración Pi
  - [x] B51.2 Instantáneas privadas por proyecto: guardar/consultar → datos ficticios; sin integración Pi
  - [x] B51.7 Algoritmos Pi/ccusage → fuentes y fixtures aislados v20.1.3; builders sin validación real
  - [x] B51.5 Métricas Pi a pedido → 14 pruebas ficticias; integración real: B51.6 y B51.8
  - [x] B51.6 Builders directos sin duplicar; JSON v2 compatible con v1 → 17 pruebas ficticias y sesión real controlada; cobertura incompleta
  - [x] B51.8 Costos estimados con evidencia suficiente → 17 pruebas ficticias y save/list real controlado
  - [x] B51.9 Compartir cálculo sin alterar conducta → 18 pruebas ficticias y save/list real controlado previo
- [x] B47 Autonomía supervisada y resumen a pedido → pruebas deterministas; sesión real sin herramientas solo B47.1. YOLO existente sin nueva sesión; configuración por proyecto postergada hasta necesitarla
  - [x] B47.1 Reducir preguntas rutinarias → pruebas y sesión real sin herramientas
  - [x] B47.2 Resumir sesión a pedido o cierre explícito → pruebas textuales; sin sesión real
- [x] B40 Límites de seguridad y confirmación → inspección y pruebas deterministas; sin sesión real ni aislamiento demostrado; riesgos en docs/project.md
- [x] B44 Medir handoffs antes de delegar → pruebas deterministas de bytes; pauta no automática, sin sesión real; contexto actualizado
- [x] B54 Evaluar actualizaciones de contexto → pruebas deterministas; sin sesión real; contexto actualizado en docs/project.md
- [x] B55 Dividir la directiva YOLO preservando protecciones → cada parte bajo 4000 bytes; pruebas deterministas, sin sesión real
