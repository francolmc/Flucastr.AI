# Decisions — auditoría del planner

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | Trabajar en este repositorio y auditar el ciclo antes de priorizar. | Alcance y orden confirmados por la persona. | 2026-12-10 | active |
| D-02 | Usar línea base selectiva por riesgo y huella vigente, sin ejecutar siempre el verify completo. | La persona aceptó el enfoque proporcional. | 2026-12-10 | active |
| D-03 | Ante un fallo previo ajeno al cambio, registrarlo y pausar para decidir si se corrige primero; no atribuirlo al cambio ni cerrar con verify rojo. | La persona aprobó esta reserva. | 2026-12-10 | active |
| D-04 | Usar memoria, proyecto, AGENTS y backlog existente como antecedentes de exploración, contrastados con la realidad. | Evitar repetir análisis y perder solicitudes previas. | 2026-12-10 | active |
| D-05 | Mantener todos los puntos de la conversación en cobertura y dejar pendientes los no realizados. | La persona pidió explícitamente no perder nada. | 2026-12-10 | active |
| D-06 | En carpeta vacía sin Git ni AGENTS definir primero y después ofrecer diagnóstico e inicialización del kit. | La persona eligió la opción A sin cambiar el contrato de doctor. | 2026-12-10 | active |
| D-07 | Enumerar en Scope los dos archivos acumulados del tramo 1 ya declarados en Exploration. | autónoma: kit scope no interpreta la referencia genérica al alcance acumulado; no cambia el resultado aprobado. | 2026-12-10 | active |
| D-08 | Conservar las seis condiciones del cambio pequeño y añadir ejemplos y pruebas sin relajar seguridad. | La persona aceptó el enfoque tras comparar alternativas. | 2026-12-10 | active |
| D-09 | Aclarar workspace declarado con o sin hijos y distinguirlo de Git en su raíz, preservando decisiones explícitas. | La persona aprobó el enfoque recomendado de workspace.md. | 2026-12-10 | active |
| D-10 | Investigar y resolver primero el fallo D4 y después el caso de worktree. | La persona autorizó ese orden; el detalle de implementación requiere aprobación del plan. | 2026-12-10 | active |
| D-11 | Declarar los archivos acumulados de tramos anteriores y normalizar la sintaxis de A7 para los verificadores. | autónoma: se conserva exactamente el alcance y criterio aprobados; scope compara contra la base y check requiere `check with` en minúsculas. | 2026-12-10 | active |
| D-12 | Reutilizar fuentes de propósito suficientes; proponer un documento nuevo solo si falta contexto material y pedir autorización antes de crearlo. | La persona indicó seguir tras evaluar las opciones en proposito-proyecto.md. | 2026-12-10 | active |
| D-13 | Backlog opcional, reutilizar fuente existente y proponer cambios sin crear ni migrar sin autorización. | La persona confirmó seguir la opción conservadora de backlog.md. | 2026-12-10 | active |
| D-14 | Preservar solicitud y evidencia ante cambios de alcance y distinguir archivos necesarios para el mismo A# de cambios de resultado. | La solicitud original y sus límites de aprobación quedan registrados en cobertura-solicitud.md. | 2026-12-10 | active |
| D-15 | Orientar planificación multirrepo y evidencia sin alterar runtime ni inicializar repos. | La persona aprobó el tramo conservador de multirrepo.md. | 2026-12-10 | active |
| D-16 | Orientar selección de comprobaciones por riesgo y dependientes sin cambiar los contratos de verificación. | La persona aprobó el tramo conservador descrito en verificacion.md. | 2026-12-10 | active |
| D-17 | Permitir reutilización de pasos aprobados con huella válida y dependencias cubiertas solo cuando el proyecto lo declare. | La persona eligió B en niveles-verificacion.md; distinguir reutilización de pasos de construcción limpia. | 2026-12-10 | active |
| D-18 | Contrastar el retorno declarado con evidencia y no repetir sin cambios una verificación ya fallida. | La persona aprobó el tramo descrito en retorno-evidencia.md. | 2026-12-10 | active |
| D-19 | Unificar revisión DONE y mantener comprobación proporcional en bajo riesgo sin perder evidencia. | La persona aprobó el tramo descrito en revision-coherencia.md. | 2026-12-10 | active |
| D-20 | Aclarar en plan-change los tres modos de traspaso sin alterar runtime ni contratos. | La persona aprobó el tramo descrito en documentos-builder.md. | 2026-12-10 | active |
| D-21 | Incluir regresiones del planner en verify y cubrir sus lecturas en selección y caché. | La persona aprobó el tramo descrito en cobertura-verify.md. | 2026-12-10 | active |
| D-22 | Distinguir pasos declarados, señales de actividad y estado revisado del tramo. | La persona aprobó el tramo descrito en fuentes-progreso.md. | 2026-12-10 | active |
