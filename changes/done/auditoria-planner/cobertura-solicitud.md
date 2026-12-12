# Cobertura de la solicitud: mejoras del planner

Registro de exploración, no es todavía un plan ni aprueba implementación. Todas las filas provienen de la conversación; ninguna se descarta. El orden es orientativo y no constituye historias ni compromete una solución aún no investigada. La ejecución se organizará en un plan con cobertura y segmentos sucesivos; los puntos fuera del primer segmento seguirán `pending` en ese plan hasta implementarse o descartarse expresamente por la persona.

| # | Solicitud de la persona | Dónde se investigará o abordará | Estado |
|---|---|---|---|
| 1 | Evaluar si el proyecto está vacío y preparar la estructura del kit. | Ciclo y preparación | Pendiente |
| 2 | Crear y definir un proyecto de un repo o varios. | Ciclo y preparación | Pendiente |
| 3 | Contar con `AGENTS.md` y `docs/proyecto.md` que expliquen el proyecto y su espíritu. | Ciclo y preparación; conocimiento y cierre | Pendiente |
| 4 | Tener un posible backlog para memoria y priorización de requisitos. | Conocimiento y backlog | Pendiente |
| 5 | En un proyecto existente, validar o verificar su estado antes de trabajar. | Ciclo y verificación: línea base selectiva por riesgo y huella vigente, aceptada en conversación | Pendiente |
| 6 | Explorar, entender la solicitud e identificar alcance. | Ciclo y exploración | Pendiente |
| 7 | Usar memoria, proyecto, `AGENTS.md` y backlog para agilizar análisis y exploración; identificar solicitudes ya planteadas, evaluadas o implementadas. | Ciclo y exploración; conocimiento y backlog | Pendiente |
| 8 | Que el planner haga directamente lo básico y rápido. | Clasificación y ejecución directa | Pendiente |
| 9 | Que lo complejo genere documentos para builder y lo lance. | Traspaso y ejecución | Pendiente |
| 10 | Que planner y builder resuelvan entre sí hasta resolver el problema, con las reservas y límites acordados. | Traspaso, bloqueos, reintentos y recuperación | Pendiente |
| 11 | Verificar módulo afectado o aplicación completa según complejidad. | Verificación proporcional y dependientes | Pendiente |
| 12 | Revisar lint, pruebas unitarias y demás comprobaciones. | Verificación proporcional | Pendiente |
| 13 | Actualizar `project`, `AGENTS`, memoria y `changes` con lo importante. | Conocimiento y cierre | Pendiente |
| 14 | Gestionar backlog liviano, trasladando lo implementado y relevante a `project`. | Conocimiento y backlog | Pendiente |
| 15 | Revisar, mejorar y optimizar las skills actuales del planner. | Inventariar propósito, activación, uso real, solapamientos, coste y evidencia; proponer mejoras por bloque sin asumir que más reglas ayudan | Pendiente |
| 16 | Inventariar y optimizar las tools actuales y evaluar cuáles son válidas. | Identificar disponibilidad y permisos efectivos por plataforma, utilidad, coste, solapamientos y riesgos antes de añadir o retirar herramientas | Pendiente |
| 17 | Visualizar lo logrado mediante todo o avance que se vaya marcando. | Progreso y evidencia; diferenciar declarado de verificado | Pendiente |
| 18 | Hacer los documentos del builder más fáciles de entender y revisar. | Traspaso y evidencia | Pendiente |
| 19 | Revisar los contratos de traspaso entre agentes. | Traspaso, retorno y recuperación | Pendiente |
| 20 | Mostrar estadísticas y consumo cuando se pregunte cómo va la sesión. | Progreso y consumo, con origen y límites | Pendiente |
| 21 | Investigar y comparar el kit con otros. | Investigación existente y contraste externo; completar según el bloque | Pendiente |
| 22 | Revisar evidencias y medir si las mejoras funcionan. | Evaluación transversal y pruebas reales con autorización de presupuesto | Pendiente |
| 23 | Gestionar cambios de alcance durante el desarrollo. | Detectar y evaluar impacto; distinguir ajustes compatibles de cambios del pedido; acordar autorización, registrar decisiones y cobertura, preservar evidencia y reanudar de forma segura | Pendiente |

## Decisiones confirmadas

- Repositorio: este repositorio del kit, no un workspace multirrepo.
- Primero auditar el ciclo completo y luego priorizar.
- Iniciar por ciclo y preparación, incluyendo uso de memoria, proyecto, instrucciones y backlog durante la exploración.
- Usar línea base selectiva por riesgo y huella vigente, no ejecutar siempre `verify` completo antes de cada cambio. Ante fallo previo ajeno, registrarlo y pausar para acordar si se corrige primero.
- No perder requisitos de la conversación; el trabajo no incluido inmediatamente debe conservarse explícitamente pendiente.
- Para una carpeta vacía sin Git ni `AGENTS.md`, definir primero y volver después al diagnóstico e inicialización con aprobación (opción A).

## Pendientes de decisión

- Contrato del backlog y comportamiento detallado, al llegar a ese bloque; no suponer un archivo que no existe ni migrar datos sin acuerdo.
- Cambios de alcance: investigar reglas existentes y definir cuándo el planner puede ampliar archivos para cumplir la misma aceptación y cuándo debe pedir aprobación por cambiar el resultado solicitado; conservar solicitud original, decisiones, cobertura y evidencia.
- Casos, límites económicos, proveedor y privacidad antes de inferencias reales.
