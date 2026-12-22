# Flujo de Flucastr

Mapa de trabajo para mantener la visión general del diseño. Los diagramas son una **representación**, no instrucciones adicionales ni prueba de que el sistema funcione. Las reglas operativas están en `kit/agents/` y `kit/directives/`; el contexto del proyecto, en [`project.md`](project.md); las prioridades y estados, en [`BACKLOG.md`](../BACKLOG.md).

**Dirección acordada:** un protocolo común de roles, pasos y resultados, independiente del arnés y del lenguaje de programación del proyecto. Pi, Claude Code y Codex pueden necesitar mecanismos diferentes para conectarse a él. Pi es el primer entorno propuesto para comprobar el recorrido, no una garantía de compatibilidad de los demás.

## 1. Mapa general

Este diagrama muestra las responsabilidades y conexiones previstas. Los adaptadores son una **separación conceptual**: no afirma que exista un módulo único o una implementación equivalente por herramienta.

```mermaid
flowchart TB
    Person["Persona"] --> Launch["Lanzador y herramienta elegida"]
    Launch --> Pi["Pi"]
    Launch --> Claude["Claude Code"]
    Launch --> Codex["Codex"]

    Pi --> Planner["Planner"]
    Claude --> Planner
    Codex --> Planner

    Kit["Kit común: roles, directivas, plantillas y skills"] -. "instrucciones" .-> Planner
    Kit -. "directiva y contexto autorizado" .-> Builder["Builder"]
    Planner -->|"handoff autorizado"| Handoff["Handoff: objetivo, áreas y escenarios"]
    Handoff --> Builder
    Builder -->|"informe, si puede producirlo"| Report["Informe y evidencia"]
    Report --> Planner

    Planner --> Control["Control del proyecto: backlog y documentos"]
    Builder --> Project["Proyecto: cambios dentro de las áreas autorizadas"]
    Person <--> Planner
```

- El planner comprende, acuerda, prepara el encargo y valida; el builder ejecuta lo autorizado e informa. El builder recibe el handoff y los archivos que este nombra, no toda la conversación ni el backlog.
- Cada herramienta puede requerir distintos argumentos, extensiones, hooks o forma de iniciar el builder. El diagrama **no** afirma que ya tengan la misma cobertura o comportamiento.
- Los guardrails y las instrucciones reducen ciertos errores; **no constituyen un sandbox**. El proyecto puede usar distintos lenguajes, pero eso no elimina las dependencias ni las condiciones de compatibilidad del propio kit.

## 2. Ciclo de una tarea

```mermaid
flowchart TD
    Need["Necesidad de la persona"] --> Plan["Planner: entender, consultar contexto y backlog"]
    Plan --> Agree{"¿Están acordados alcance y decisiones necesarias?"}
    Agree -->|"No"| Person["Consultar a la persona"]
    Person --> Plan
    Agree -->|"Sí"| Prepare["Confirmar repositorio y base; preparar rama y handoff"]
    Prepare --> Build["Builder: ejecutar solo las áreas autorizadas"]
    Build --> Outcome{"¿Qué ocurrió?"}
    Outcome -->|"Completado con informe"| Validate["Planner: contrastar escenarios, evidencia y límites"]
    Outcome -->|"Bloqueado o interrumpido"| Block["Preservar estado y consultar el procedimiento de bloqueo"]
    Validate -->|"No validado o falta una decisión"| Block
    Block --> Person
    Validate -->|"Validado y con las aprobaciones necesarias"| Close["Actualizar backlog y conservar el contexto útil"]
    Close --> Next["Siguiente tarea"]
```

- El alcance y la comprensión se confirman **antes de escribir el handoff**. Antes del primer builder se confirman también repositorio y base; no se delega sin las aprobaciones exigidas.
- Un informe `completed` es lo declarado por el builder, no una validación independiente. Si no hay informe tras una interrupción, el planner sigue el procedimiento correspondiente; no presupone que el builder pudo escribirlo.
- Los reintentos, cambios de alcance y decisiones protegidas siguen sus reglas y aprobaciones. Un bloqueo no autoriza a continuar automáticamente ni a borrar evidencia.
- La directiva dispone preservar la información duradera al cerrar y retirar los archivos de handoff e informe tras la validación. El destino de los artefactos **interrumpidos** no está expresamente definido: sigue pendiente en B68 y no se supone su eliminación automática.

## 3. Contexto del planner y «memoria» del builder

**Problema señalado por la persona:** el builder puede tratar un encargo como algo nuevo aunque el proyecto ya tenga componentes, decisiones o comportamiento que debería considerar. Todavía no se ha identificado en qué punto se pierde o se deja de aplicar el contexto: selección, transmisión, lectura o ejecución.

El siguiente es el **objetivo de diseño**, no una garantía del kit actual. Antes de implementar, el builder debería poder distinguir lo que ya existe, lo que realmente se pide crear o cambiar y lo que no se sabe. No debe asumir que todo es nuevo ni inventar que algo existe.

```mermaid
sequenceDiagram
    participant O as Persona
    participant P as Planner
    participant F as Fuentes autorizadas
    participant H as Handoff
    participant B as Builder
    participant I as Informe

    O->>P: Describe la necesidad y las decisiones aprobadas
    P->>F: Revisa contexto, comportamiento y elementos existentes pertinentes
    P->>O: Consulta si faltan decisiones o permisos
    P->>H: Explica qué existe, qué se pide y qué no debe cambiar
    P->>H: Nombra referencias permitidas, áreas y comprobaciones
    P->>B: Delega el encargo con contexto nuevo
    B->>H: Lee el encargo y sus límites
    B->>F: Examina solo las referencias permitidas y nombradas
    alt Falta contexto o hay conflicto que no puede resolver
        B->>I: Informa el bloqueo, si puede
        I-->>P: Estado y evidencia disponibles
    else Contexto suficiente
        B->>F: Trabaja dentro de las áreas autorizadas
        B->>I: Informa cambios, comprobaciones y resultado
        I-->>P: Estado y evidencia
        P->>F: Contrasta el resultado con lo existente y lo acordado
    end
```

### Qué información necesita el builder

- **Situación inicial:** si modifica algo existente, añade una parte nueva o todavía no se sabe; comportamiento y contratos que deben conservarse.
- **Referencias concretas y permitidas:** archivos, componentes, patrones, interfaces, pruebas o diseños aprobados relevantes, con su versión cuando importe. El planner selecciona lo pertinente, no entrega indiscriminadamente todo el proyecto.
- **Decisión esperada:** qué se puede cambiar, qué debe mantenerse y qué reutilización se debe considerar. Si reutilizar no corresponde, el objetivo es explicar por qué, sin forzarlo ni inventar componentes.
- **Comprobación:** escenarios para verificar el resultado y su continuidad con lo existente; qué se revisó, qué se reutilizó o creó, evidencia y límites. Una explicación del builder no reemplaza la validación independiente del planner.

### Qué significa «memoria» aquí

El builder tiene el contexto de su ejecución, sujeto a sus límites; **no hay que asumir que lo recordará en otra ejecución**. El contexto durable se encuentra en los archivos y registros pertinentes del proyecto. El planner recupera las decisiones relevantes y las transmite mediante el handoff y las referencias permitidas; no se plantea cargar toda la conversación.

La memoria de proyecto es opcional y corresponde al planner; el builder no lee `docs/memory.md` independientemente. Como punto de partida para B71, la persona confirmó que el planner seleccione y transmita el contexto pertinente por handoff y referencias permitidas, sin asumir recuerdos entre builders. Una memoria persistente propia del builder queda como opción futura, no autorizada ni descartada.

Las instrucciones actuales también restringen la lectura del backlog, documentos de proyecto y otros handoffs por el builder: nombrar un archivo no elimina esas restricciones. Si un contexto no cabe en el handoff o hay dudas sobre una referencia, hay que resolverlo sin ampliar permisos por suposición. El contrato aprobado y validado como diseño está en [`docs/tasks/B71.md`](tasks/B71.md); esa validación no demuestra que el flujo ya esté implementado.

**Ejemplo ficticio:** una aplicación ya tiene un botón compartido y un formulario. Se pide agregar un paso al formulario. El planner identifica los archivos y decisiones pertinentes y los traslada dentro de los límites autorizados. El builder los revisa antes de proponer otro botón o formulario; reutiliza cuando corresponda o explica la diferencia. El planner comprueba el resultado contra el encargo y lo existente.

### Cómo sabremos si mejora

Diseñar comprobaciones diferenciadas: proyecto ficticio con componentes existentes; encargo genuinamente nuevo; referencia faltante o decisión contradictoria; y recuperación del contexto tras una sesión nueva. Los casos deterministas pueden comprobar lógica y conexión, pero no demuestran por sí solos que un agente real lea, entienda o aplique el contexto. Cualquier sesión real requiere su plan y aprobación específicos.

**Estado actual:** el builder ya tiene una frontera de lectura y un informe por archivos, pero el requisito general de revisar lo existente y explicar la reutilización se trabajó en B61 y quedó en el WIP no integrado. En el ejercicio B61.3, el primer builder no reutilizó unas funciones compartidas que el planner había nombrado; un seguimiento autorizado sí las reutilizó. Ese caso muestra que transmitir una referencia no garantiza aplicarla, pero no identifica una causa general. No presentamos el objetivo como implementado.

## 4. Relevo entre planner y builders

Cada builder parte de un **contexto nuevo**: no recuerda la conversación ni el trabajo de un builder anterior. El relevo entre builders se representa aquí **a través del planner y de archivos autorizados**, no como una conversación directa o una memoria compartida automática.

```mermaid
sequenceDiagram
    participant O as Persona
    participant P as Planner
    participant H1 as Handoff 1
    participant B1 as Builder 1
    participant A as Archivos autorizados
    participant I1 as Informe 1
    participant H2 as Handoff 2
    participant B2 as Builder 2

    P->>O: Confirma alcance y decisiones necesarias
    O-->>P: Aprueba el encargo
    P->>H1: Escribe objetivo, áreas, escenarios y contexto
    P->>B1: Delega el ID del encargo
    B1->>H1: Lee el handoff
    B1->>A: Lee y modifica solo lo autorizado
    B1->>I1: Informa estado, cambios y evidencia, si puede
    P->>I1: Revisa el informe, si existe
    P->>A: Contrasta los cambios y escenarios
    alt Resultado validado
        P->>P: Registra el resultado y selecciona contexto útil
    else Bloqueo, interrupción o falta de evidencia
        P->>P: Conserva el estado y consulta el procedimiento de bloqueo
        P->>O: Solicita las decisiones necesarias
    end
    P->>O: Confirma las aprobaciones del siguiente encargo
    O-->>P: Aprueba cuando corresponda
    P->>H2: Explicita objetivo, estado y archivos pertinentes
    P->>B2: Delega con contexto nuevo
    B2->>H2: Lee el nuevo handoff
    B2->>A: Consulta los archivos nombrados y autorizados
```

### Qué cruza cada frontera

| Relevo | Información y límites |
| --- | --- |
| **Persona → planner** | Necesidad, decisiones, alcance y aprobaciones. El planner consulta los registros pertinentes y aclara lo que falte. |
| **Planner → builder 1** | Handoff con objetivo, áreas, escenarios y restricciones; nombra los archivos y referencias que el builder debe consultar. No transfiere toda la conversación. |
| **Builder 1 → planner** | Cambios autorizados e informe con estado, archivos, intentos, evidencia y desviaciones. Si no puede informar, no se inventa un resultado. |
| **Planner → builder 2** | Un nuevo handoff con la decisión aprobada, el estado comprobado y las rutas concretas que importan: código existente, referencias, contratos, pruebas o evidencia disponible. Lo no validado se identifica como tal. |

El planner contrasta el informe con los escenarios y preserva la información útil antes de retirar archivos según la directiva. No presupone que un informe anterior siga disponible: selecciona los hechos pertinentes para el nuevo handoff o una referencia permitida, sin eludir las restricciones de lectura vigentes. El builder no recibe por defecto otros handoffs, el backlog, la memoria del planner ni historiales completos.

**Ejemplo ficticio:** el builder 1 modifica un componente compartido y el planner lo valida. Para una pantalla posterior, el planner puede nombrar ese componente y la referencia de diseño en el handoff del builder 2, junto con las decisiones y comprobaciones pertinentes. El segundo builder no conoce esos datos solo porque el primero los haya usado. Si falta contexto necesario, debe detenerse e informar.

Si el primer trabajo está bloqueado, el planner conserva su estado y sigue el procedimiento correspondiente. Un seguimiento de ese mismo trabajo requiere las autorizaciones aplicables; **no se inicia la siguiente tarea como si la anterior estuviera validada**. La coordinación paralela de builders sigue pospuesta en B14.

### Estado de esta idea

El intercambio por archivos y la frontera de lectura del builder están en la directiva actual. La selección completa del contexto y la revisión de lo reutilizable representan el objetivo de continuidad que motivó B61; las instrucciones experimentales de B61 no se incorporaron al kit de `main`. En el ejercicio se observó un relevo con un planner Pi reanudado y builders nuevos, con los límites de [`docs/tasks/B61.md`](tasks/B61.md). No demuestra continuidad general ni con un planner de sesión nueva; B69 sigue pendiente.

## 5. Trabajo acordado y relación con los diagramas

Orden confirmado por la persona; los estados y prioridades vigentes se mantienen en `BACKLOG.md`. Esta tabla aclara el alcance, no autoriza implementaciones o sesiones reales adicionales. Las tareas nuevas siguen abiertas y se dividirán en unidades mínimas al prepararlas; no se reactiva B61 ni se integra automáticamente su WIP.

| Orden | Tarea | Punto del mapa y alcance acordado |
| --- | --- | --- |
| — | **B71 — Contrato común** | Mapas 1–4: diseño aprobado y validado documentalmente; responsabilidades, etapas, aprobaciones, contexto y cierre independientes del arnés y del lenguaje. La selección por el planner está confirmada; las brechas de lectura e implementación siguen pendientes. No se presume un almacén nuevo. |
| 1 | **B64 — Aislamiento de pruebas** | Preparación segura del recorrido: impedir que las pruebas de instalación afecten al entorno real, incluidos los destinos Pi heredados por las pruebas de Claude/Codex. Sin ejecutar modelos reales. |
| 2 | **B76 — Plantilla y medición de informes** | Mapa 2: alinear la plantilla con estado, intentos y resultados `pass`/`fail`/`not run`; explicitar la medición del informe antes de validar y el límite confirmado de menos de 2.000 bytes. Preservar bloqueos, reintentos, áreas y demás protecciones; si no cabe sin pérdida, detenerse y consultar. Revisar las regresiones de B61 sin incorporar su WIP automáticamente. |
| 3 | **B72 — Planner → builder** | Mapa 3: transmitir situación inicial, decisiones, contratos y referencias permitidas; distinguir modificación, creación e información desconocida. Mantener presupuestos y restricciones de lectura, sin cargar toda la historia. Abordar las referencias de diseño sin ampliar permisos ni eludir restricciones; si el acceso es dudoso o imposible, detenerse y consultar. Comprobar que el contexto pertinente cruza el relevo. |
| 4 | **B73 — Uso del contexto por el builder** | Mapa 3: revisión previa de lo existente, consideración de reutilización y justificación de decisiones, sin forzarla. Evidencia de lo revisado, cambios y continuidad; detenerse ante carencias que impidan actuar. Comprobar casos existentes, nuevos y con contexto faltante. No confundir instrucciones o fixtures con conducta real. |
| 5 | **B68 — Interrupción y evidencia** | Mapas 2 y 4: definir el destino de handoffs e informes interrumpidos y preservar resultados, fallos y pendientes. Acordar movimientos o eliminaciones concretos; no borrar evidencia automáticamente. |
| 6 | **B65 — Rutas especiales** | Conexión de instalación y lanzadores con los agentes: corregir las sustituciones de rutas y comprobar las referencias resultantes en destinos ficticios. |
| 7 | **B66 — Reinstalación fallida** | Preparación del entorno: conservar el kit anterior ante fallo, sin suponer backups ni reemplazos adicionales no acordados. |
| 8 | **B67 — Comandos existentes** | Entrada al mapa 1: definir e implementar el manejo de conflictos de comandos al instalar, sin reemplazar silenciosamente comandos ajenos. |
| 9 | **B74 — Agente Pi registrado** | Adaptación específica del mapa 1: definir actualización y conflictos del agente registrado sin sobrescribir agentes ajenos. Resolver la diferencia observada mediante una política explícita, no asumir que todo archivo diferente es propio. |
| 10 | **B75 — Recorrido determinista conectado** | Mapas 1–4: comprobar con datos y herramientas ficticios las conexiones de lanzamiento, handoff, ejecución simulada, informe, revisión y cierre. Separar cobertura común y particularidades de cada arnés; declarar qué pasos son simulados o textuales. No implica validar comportamiento real de modelos. |
| 11 | **B69 — Continuidad real** | Mapas 3 y 4: preparar una evaluación de recuperación con planner de sesión nueva y builders nuevos. Pi como primer entorno de comprobación; no extrapolar a los demás. Toda sesión real necesita plan y aprobación específicos, con preparación, aislamiento y limpieza definidos. |
| 12 | **B70 — Instalación y consumo** | Compatibilidad de la instalación con el almacenamiento privado de consumo: corregir el cruce reproducido sin debilitar privacidad ni cambiar permisos existentes por sorpresa. |

La lógica común debe servir a Pi, Claude Code y Codex. El trabajo específico posterior de consumo de Claude/Codex sigue en B56–B57 (`Should`); el paralelismo de builders sigue pospuesto en B14. B75 no reactiva el sistema general de observabilidad excluido en B10 ni permite ampliar integraciones sin acordar el alcance.

La introducción anterior del backlog describía el orden histórico de construcción: directiva → plantilla → agentes → traspaso → comando → instalación. Se sustituyó para reflejar la prioridad actual de fiabilidad y continuidad; no se borraron tareas ni se cambió su historia.

## 6. Evidencia y límites actuales

Referencias de esta primera versión: `main` en `84897e6`, `kit/agents/planner.md`, `kit/agents/builder.md`, `kit/directives/handoff.md`, [`docs/tasks/B61.md`](tasks/B61.md), [`docs/tasks/B62.md`](tasks/B62.md) y [`BACKLOG.md`](../BACKLOG.md).

| Aspecto | Qué sabemos | Límite |
| --- | --- | --- |
| Roles, handoff y cierre | Están descritos en agentes y directivas. | Una instrucción o prueba textual no demuestra que un modelo la cumpla. |
| Recorrido en Pi | B61 ejercitó un planner reanudado y builders; hubo comprobaciones y también incumplimientos. | No se comprobó un planner de sesión nueva; B61 quedó interrumpida y sin validar como conjunto. B69 sigue pendiente. |
| Integraciones | Hay lanzadores, mecanismos de protección y pruebas con herramientas ficticias. | B62 no observó un flujo real equivalente al de Pi en Claude/Codex ni el despacho real del guard de Pi o de los hooks de Claude/Codex. |
| Seguridad y compatibilidad | Hay instrucciones y defensas técnicas acotadas; el diseño busca ser independiente del lenguaje del proyecto. | No son aislamiento técnico completo ni prueba de compatibilidad universal. |
| Instalación y cierre interrumpido | B62 documenta fallos reproducidos; el backlog conserva las tareas acordadas. | Las correcciones siguen pendientes; este mapa no las implementa ni las valida. |

La persona revisará el mapa antes de tratarlo como diseño acordado en detalle. Mantenerlo coherente con los registros y corregirlo cuando cambie el flujo; no cambiar reglas o prioridades únicamente por editar un diagrama.
