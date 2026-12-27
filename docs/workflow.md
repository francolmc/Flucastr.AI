# Flujo de Flucastr

Mapa de trabajo para mantener la visión general del diseño. Los diagramas son una **representación**, no instrucciones adicionales ni prueba de que el sistema funcione. Las reglas operativas están en `kit/agents/` y `kit/directives/`; el contexto del proyecto, en [`project.md`](project.md); las prioridades y estados, en [`BACKLOG.md`](../BACKLOG.md).

**Dirección acordada:** un protocolo común de roles, pasos y resultados, independiente del arnés y del lenguaje de programación del proyecto. Pi, Claude Code y Codex pueden necesitar mecanismos diferentes para conectarse a él. Pi es el primer entorno propuesto para comprobar el recorrido, no una garantía de compatibilidad de los demás.

## Dónde estamos (leer primero)

*Última actualización: 2026-12-27.* Este proyecto desarrolla el kit **usando** el kit. Las prioridades vigentes están en `BACKLOG.md`; el historial hasta B105, en [`archive/workflow-history.md`](archive/workflow-history.md).

- El kit instalado incluye los cambios hasta B125 (comparado con el repo el 2026-12-27); B117–B121 faltan verlas con un modelo real.
- B122 cerrada e instalada: el kit ejecuta las comprobaciones antes de aceptar un encargo.
- B131 cerrada e instalada (límites de alcance).
- B132 cerrada e instalada (la revisión de mutaciones avisa si no corre y admite suites lentas).
- B133 cerrada e instalada (la revisión de mutaciones corta todos los procesos de la suite).
- B123 cerrada (costo por tarea aceptada, estimado; sin contrastar con facturas).
- B135 cerrada e instalada (la revisión de mutaciones prueba primero el `## Check`).
- B134 cerrada e instalada (el consumo va a la tarea en la que se trabaja).
- B124 cerrada (tope de aviso por modelo y lecturas juntas) e instalada; ahorro no demostrado (B137).
- B136 cerrada (Claude arranca sin lista de skills ni conectores; `FLUCASTR_FULL=1` los recupera) e instalada.
- B125 cerrada (tras un fallo comprobado el reintento usa un builder más capaz) e instalada.
- B126 cerrada (banco de 4 casos con modelo real: 24/24 en `medium` y `high`; casos fáciles; el builder sigue en `high`).
- B138 cerrada (el planner dice si conviene repriorizar tras cada cambio del backlog) e instalada.
- B128 cerrada (GitHub corre las pruebas del kit en cada PR; en verde en la #341). No bloquea el merge.
- B137 cerrada (medido el efecto de B124: sin ahorro demostrado; en sesiones largas siguen ~110k por llamada).
- En observación en Don Financio (Pi): cierre claro y una aprobación por tarea (B104), triage (B110), devolución única del cierre (B111) y consumo por encargo (B113).

### El kit se desarrolla con el kit

```mermaid
flowchart LR
    Repo["kit/ en el repo<br/>(lo que editamos)"] -->|"kit/install.sh"| Inst["~/.flucastr/kit<br/>(lo instalado)"]
    Inst -->|"reglas que siguen"| Agents["Planner y builder<br/>de esta sesión"]
    Agents -->|"handoffs y cambios"| Repo
```

- Las reglas que obedecen el planner y el builder **de hoy** son las del kit **instalado**, no las que estamos escribiendo. Un cambio en `kit/` no rige para nosotros hasta reinstalar.

### Estado de cada etapa del flujo

```mermaid
flowchart TD
    A["1 Entender y acordar"] --> B["2 Repo, base y rama"]
    B --> C["3 Handoff"]
    C --> D["4 Builder ejecuta"]
    D --> E["5 Informe"]
    E --> F["6 Validación del planner"]
    F --> G["7 Cierre y contexto"]
    D -.->|"bloqueo"| H["8 Bloqueo e interrupción"]
    H --> F
    K["Guard técnico del builder<br/>(B78)"] -.-> D
    I["9 Instalación y lanzadores"] -.-> A
    J["10 Comprobar el flujo completo"] -.-> G

    classDef existe fill:#d8f0d8,stroke:#3a7d3a,color:#000
    classDef mejora fill:#fff2c2,stroke:#b38600,color:#000
    classDef nuevo fill:#cfe3ff,stroke:#2a5db0,color:#000
    classDef hueco fill:#f5d0d0,stroke:#b03a3a,stroke-dasharray:4 3,color:#000
    class A,B,G existe
    class C,D,E,F,H,I mejora
    class J,K nuevo
```

Verde: existe y se mantiene. Amarillo: existe y lo estamos mejorando. Azul: nuevo. Rojo discontinuo (hoy ninguno): hueco sin tarea.

| Etapa | Estado | Tareas | Evidencia y límite |
| --- | --- | --- | --- |
| 1 Entender y acordar | existe | — | Instrucciones y pruebas textuales; no demuestran que un modelo las cumpla. |
| 2 Repo, base y rama | existe | B119 (cerrada) | Pruebas con Git ficticio. `prepare` rechaza otra tarea con código sin commit; los cambios pequeños no pasan por ese freno; sin modelo real. |
| 3 Handoff | mejora | B72 (cerrada) | Areas = lo único que se escribe; lo existente a respetar va en Notes. Tope del handoff 3 KB; la directiva, 4 KB (sin margen). |
| 4 Builder ejecuta | mejora | B72 y B73 (cerradas) | Lee el repo salvo secretos, backlog y otros handoffs, y declara en el informe qué miró, reutilizó y preservó. |
| 5 Informe | mejora | B73 (cerrada; B76 cerrada) | La plantilla define los campos, incluida la sección Existing obligatoria; límite de 2.500 bytes medido por builder y planner. El planner no valida sin Existing, pero no comprueba que sea veraz. |
| 6 Validación del planner | mejora | B77 (cerrada), B83 (cerrada), B89 (cerrada) | `flucastr-scope` comprueba por git que los cambios caen en Areas; el planner debe ejecutarlo antes y después del builder. No revisa vecinos ni el contenido dentro de Areas. En workspaces lee la raíz y cada repo hijo directo (B89). |
| 7 Cierre y contexto | existe | — | El destino de lo interrumpido está en la etapa 8. |
| 8 Bloqueo e interrupción | mejora | B68 (cerrada) | `builder-blockers.md` define que handoff e informe interrumpidos se quedan mientras la tarea siga abierta, que un reintento usa ID nuevo, que se borran con `flucastr-handoff close` al pasar a `Done` o `Won't` (B121) y que tras 2 handoffs sin validar se replantea antes del tercero. Es texto, no una barrera técnica; sin sesión real. |
| 9 Instalación y lanzadores | mejora | B70, B66, B65 y B67 (cerradas); B64 y B74 (cerradas) | Fallos reproducidos con destinos ficticios (B62; revisados el 23-12-2026; B66 y B65 corregidos el 24-12-2026, B67 corregido el 24-12-2026, B74 ya se cumple); no tocan la causa del problema del flujo. |
| 10 Comprobar el flujo | nuevo | B75 (cerrada), B69 (cerrada), B81 | `flow-walkthrough` recorre el lanzador real con herramientas falsas en los tres arneses y el caso del header. B69 tiene proyecto ficticio, T1, verificador y autoprueba en `docs/tasks/B69/`; 10 sesiones reales con T1 v2 (Claude+haiku 2/3, Codex+luna 3/4, Pi+luna 3/3 aceptadas); los rechazos vinieron del kit y de un permiso, no del modelo. Un posible T2 sería una tarea nueva, solo con tu aprobación. |
| Guard técnico del builder | nuevo | B78 (cerrada) | «Escribir solo en Areas» es hoy una instrucción en los tres arneses; B77 lo detecta al validar y B78 lo evitaría. Estudio y guard de archivos hechos (`docs/archive/tasks/B78.md`): registrado para el builder de Claude y Pi (B78.1–B78.4, probado sin modelo); Codex incierto; el shell no se cierra por texto en ninguno. Comprobado en sesión real con una petición directa (E1 Claude, E2 Pi); falta decidir Codex. |

### Cierre de la evolución (24-12-2026)

La segunda evolución del kit (reinicio v3, etapas 3 a 10) se da por cerrada con Must y Should vacíos, todo mergeado y el kit instalado coincidiendo con el repo. Entonces quedaban en `Could` B67 y B41; después se cerraron B89–B93, B95, B88 y B67, y el estado vigente está en `BACKLOG.md`.

**Lo que sigue sin demostrarse:**
- Que un modelo real cumpla las instrucciones (`doctor.md`, reglas de reutilización y de bloqueo): hay pruebas textuales y deterministas, y sesiones reales solo donde se declaró (B69, B81, B84).
- La equivalencia entre arneses: el guard del planner de Codex no se verificó con una sesión real; Codex no tiene guard de archivos para el builder y el shell no está cubierto.
- El doctor se probó en dos proyectos propios con la v2 detrás: no hay proyectos ajenos, sin Git ni Windows. Aplicar sus arreglos sobre un proyecto real no se ha hecho.

**Abierto sin tarea:** nada; `docs/project.md` se compactó (B88).

Fuera del flujo: el flujo de bugs (B41) quedó cubierto por B96; en `Won't`, paralelismo (B14), consumo (B56–B59) y verificación integral (B10). Esas líneas se archivaron el 26-12-2026 en [`backlog-archive.md`](backlog-archive.md).

**Mantenimiento:** «Dónde estamos» se reescribe, no se acumula (lo cerrado queda en `BACKLOG.md` y las fichas). Al cambiar el estado de una tarea que aparece aquí, o al validar/cerrar una, el planner actualiza la tabla, los colores y la fecha, y avisa que el archivo quedó sin commit. El mapa describe el estado real: si algo no se verificó, se dice.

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
- La directiva dispone preservar la información duradera al cerrar y retirar los archivos de handoff e informe tras la validación. El destino de los artefactos **interrumpidos** lo define `builder-blockers.md` (B68): se quedan mientras la tarea siga abierta; al pasar a `Done` o `Won't` los borra `flucastr-handoff close` (B121).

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

Las instrucciones actuales también restringen la lectura del backlog, documentos de proyecto y otros handoffs por el builder: nombrar un archivo no elimina esas restricciones. Si un contexto no cabe en el handoff o hay dudas sobre una referencia, hay que resolverlo sin ampliar permisos por suposición. El contrato aprobado y validado como diseño está en [`docs/archive/tasks/B71.md`](archive/tasks/B71.md); esa validación no demuestra que el flujo ya esté implementado.

**Ejemplo ficticio:** una aplicación ya tiene un botón compartido y un formulario. Se pide agregar un paso al formulario. El planner identifica los archivos y decisiones pertinentes y los traslada dentro de los límites autorizados. El builder los revisa antes de proponer otro botón o formulario; reutiliza cuando corresponda o explica la diferencia. El planner comprueba el resultado contra el encargo y lo existente.

### Cómo sabremos si mejora

Diseñar comprobaciones diferenciadas: proyecto ficticio con componentes existentes; encargo genuinamente nuevo; referencia faltante o decisión contradictoria; y recuperación del contexto tras una sesión nueva. Los casos deterministas pueden comprobar lógica y conexión, pero no demuestran por sí solos que un agente real lea, entienda o aplique el contexto. Cualquier sesión real requiere su plan y aprobación específicos.

**Estado actual:** el builder ya tiene una frontera de lectura y un informe por archivos, pero el requisito general de revisar lo existente y explicar la reutilización se trabajó en B61 y quedó en el WIP no integrado. En el ejercicio B61.3, el primer builder no reutilizó unas funciones compartidas que el planner había nombrado; un seguimiento autorizado sí las reutilizó. Ese caso muestra que transmitir una referencia no garantiza aplicarla, pero no identifica una causa general. No presentamos el objetivo como implementado.

**Actualización tras la auditoría B77:** la causa principal es la frontera de información: el builder solo ve el handoff y no tiene instrucción de revisar lo existente, mientras que el planner valida por tarea y sin revisar el diff. La dirección acordada (B72, B73, B77) cambia la frontera en vez de añadir contexto al handoff; sigue sin implementarse.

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

El intercambio por archivos y la frontera de lectura del builder están en la directiva actual. La selección completa del contexto y la revisión de lo reutilizable representan el objetivo de continuidad que motivó B61; las instrucciones experimentales de B61 no se incorporaron al kit de `main`. En el ejercicio se observó un relevo con un planner Pi reanudado y builders nuevos, con los límites de [`docs/archive/tasks/B61.md`](archive/tasks/B61.md). No demuestra continuidad general ni con un planner de sesión nueva; B69 se cerró después ([`docs/tasks/B69.md`](tasks/B69.md)).
