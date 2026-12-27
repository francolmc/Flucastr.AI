# Historial del mapa de flujo

Copia íntegra de `docs/workflow.md` antes de compactarlo (B106, 25-12-2026). Es un antecedente, no el estado vigente; sus enlaces relativos son los de `docs/`.

---

# Flujo de Flucastr

Mapa de trabajo para mantener la visión general del diseño. Los diagramas son una **representación**, no instrucciones adicionales ni prueba de que el sistema funcione. Las reglas operativas están en `kit/agents/` y `kit/directives/`; el contexto del proyecto, en [`project.md`](project.md); las prioridades y estados, en [`BACKLOG.md`](../BACKLOG.md).

**Dirección acordada:** un protocolo común de roles, pasos y resultados, independiente del arnés y del lenguaje de programación del proyecto. Pi, Claude Code y Codex pueden necesitar mecanismos diferentes para conectarse a él. Pi es el primer entorno propuesto para comprobar el recorrido, no una garantía de compatibilidad de los demás.

## Dónde estamos (leer primero)

*Última actualización: 2026-12-25, tras cerrar B105 (el freno de handoffs cuenta solo lo no validado; **falta reinstalar el kit**) y, antes, B104 (cierre claro, una aprobación por tarea y bloqueos precisos; reinstalado) y, antes, B103 (comprobación a mano con las herramientas reales) y B102 (entrega de turno comprobada en las tres; reinstalado) y, antes, B100 (el instalador actualiza su builder de Pi; reinstalado) y B101 (Claude lee el kit sin pedir confianza, comprobado por la persona) y, antes, B99 (plantillas para todos los documentos) y B96–B98 (método para bugs, freno a los handoffs, modo YOLO retirado) y, antes, B95, B88 y B67 (autonomía de lectura obligatoria; `docs/project.md` compactado; comandos ajenos) y, antes, B91–B93 (informe con fallo no pasa; mutación al validar; cambios pequeños sin builder; **falta reinstalar el kit**) y, antes, B90 (una aprobación por tarea, `autonomy.md`; **falta reinstalar el kit**; B91–B94 salen de la comparación con otros kits) y, antes, cerrar B89 (`flucastr-scope` daba aprobado falso en workspaces; corregido junto con `flucastr-quality`; **falta reinstalar el kit**) y, antes, **cerrar la segunda evolución del kit** (ver «Cierre de la evolución»; Must y Should vacíos) y, antes, cerrar B65 (rutas con `&`, `|` y `\`; mergeada y reinstalada) y B87 (mejoras del doctor; reinstalada) y, antes, correr el doctor sobre Don Financio y DASH en solo lectura (B86.5: árbol sin cambios; tres mejoras pasan a B87 en Should) y, antes, cerrar B86 (`flucastr-doctor`, `doctor.md` y puntero en `health.md`; 9 escenarios ficticios; **falta reinstalar el kit**; B86.5 en Should valida con proyectos reales) y, antes, cerrar B85 (`docs/handoffs/` ya no se versiona; sin rama `chore/` por tarea; **falta reinstalar el kit**; Must queda vacío) y, antes, cerrar B70 (el instalador deja `~/.flucastr` en 700; B56–B58 a `Won't`; reinstalado) y, antes, cerrar B66 (el instalador conserva el kit previo si falla; reinstalado) y B68 (guía de bloqueos: destino de handoffs interrumpidos y tope de 2 reintentos; regla escrita, reinstalada; `B61.*` borrados) y, antes, cerrar B84 y B82 (16 de 16 sesiones en cadena reutilizan; triage y búsqueda previa a `Won't`) y, antes, cerrar B81 (18 de 18 sesiones con modelos reutilizan, con un turno), investigar la literatura (el fallo aparece en cadenas de turnos) y abrir B84 (diseño por aprobar) y, antes, la fase 0 de T5 (B81.10 a B81.12) y, antes, cerrar B83 (`flucastr-quality` en `main` e instalado) y, antes, revisar el backlog (B74 cerrada, B65/B67 bajadas, B14/B59 a `Won't`) y reformular B81 con B82 y B83; fase 0 de B81 hecha, sesiones de Claude con T2 (sin fallo) y fase 0 de T3 y de T4 hechas, 10 sesiones con modelos (todas reutilizan) y B82.1 y, antes, cerrar B78 (guard de archivos para Claude y Pi, comprobado en sesión real; Codex fuera) y, antes, el estudio de B78 (sin cambios en `kit/`) y cerrar B69 (10 sesiones reales con T1 v2; conclusión en `docs/tasks/B69.md`) y, antes, B80 (commit `09a90fc`: ruta absoluta de la plantilla del informe en el prompt del builder; handoffs eliminados, siguen en el historial; **falta reinstalar el kit** para que llegue al instalado) y, antes, tras cerrar B79 (commit `9c94d70`, kit reinstalado; `flucastr-scope` no sobrescribe su instantánea; handoffs eliminados, siguen en el historial) y, antes, corregir T1 y el verificador de B69 (PR #262; Fase 1 hecha: Claude, Codex y Pi con T1 v2 pasaron; Fase 2 sin aprobar; handoffs eliminados, siguen en el historial). B75 cerró en `f79d513`; su test llega al kit instalado solo al reinstalar, sin efecto funcional.* Este proyecto desarrolla el kit **usando** el kit, así que conviene saber en cada sesión qué parte del flujo estamos tocando y si es algo que existe, que mejoramos o que es nuevo. Es un mapa de estado, no instrucciones; las prioridades vigentes están en `BACKLOG.md`.

### El kit se desarrolla con el kit

```mermaid
flowchart LR
    Repo["kit/ en el repo<br/>(lo que editamos)"] -->|"kit/install.sh"| Inst["~/.flucastr/kit<br/>(lo instalado)"]
    Inst -->|"reglas que siguen"| Agents["Planner y builder<br/>de esta sesión"]
    Agents -->|"handoffs y cambios"| Repo
```

- Las reglas que obedecen el planner y el builder **de hoy** son las del kit **instalado**, no las que estamos escribiendo. Un cambio en `kit/` no rige para nosotros hasta reinstalar. Tras fusionar el PR #255, cerrar B76 y B77 y reinstalar (22-12-2026) coinciden agentes y directivas del repo y del kit instalado, salvo la sustitución de `{{KIT}}`; no se comprobó nada posterior.
- Por eso el builder que implemente B72, B73 o B77 trabajará con las reglas anteriores. B66 (conservar el kit previo si falla la reinstalación) protege justo ese paso.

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
| 2 Repo, base y rama | existe | — | Pruebas con Git ficticio. |
| 3 Handoff | mejora | B72 (cerrada) | Areas = lo único que se escribe; lo existente a respetar va en Notes. Tope del handoff 3 KB; la directiva, 4 KB (sin margen). |
| 4 Builder ejecuta | mejora | B72 y B73 (cerradas) | Lee el repo salvo secretos, backlog y otros handoffs, y declara en el informe qué miró, reutilizó y preservó. |
| 5 Informe | mejora | B73 (cerrada; B76 cerrada) | La plantilla define los campos, incluida la sección Existing obligatoria; límite de 2.500 bytes medido por builder y planner. El planner no valida sin Existing, pero no comprueba que sea veraz. |
| 6 Validación del planner | mejora | B77 (cerrada), B83 (cerrada), B89 (cerrada) | `flucastr-scope` comprueba por git que los cambios caen en Areas; el planner debe ejecutarlo antes y después del builder. No revisa vecinos ni el contenido dentro de Areas. En workspaces lee la raíz y cada repo hijo directo (B89). |
| 7 Cierre y contexto | existe | — | El destino de lo interrumpido está en la etapa 8. |
| 8 Bloqueo e interrupción | mejora | B68 (cerrada) | `builder-blockers.md` define que handoff e informe interrumpidos se quedan mientras la tarea siga abierta, que un reintento usa ID nuevo, que se borran al pasar a `Done` o `Won't` (nunca en automático) y que tras 2 handoffs sin validar se replantea antes del tercero. Es texto, no una barrera técnica; sin sesión real. |
| 9 Instalación y lanzadores | mejora | B70, B66, B65 y B67 (cerradas); B64 y B74 (cerradas) | Fallos reproducidos con destinos ficticios (B62; revisados el 23-12-2026; B66 y B65 corregidos el 24-12-2026, B67 corregido el 24-12-2026, B74 ya se cumple); no tocan la causa del problema del flujo. |
| 10 Comprobar el flujo | nuevo | B75 (cerrada), B69 (cerrada), B81 | `flow-walkthrough` recorre el lanzador real con herramientas falsas en los tres arneses y el caso del header. B69 tiene proyecto ficticio, T1, verificador y autoprueba en `docs/tasks/B69/`; 10 sesiones reales con T1 v2 (Claude+haiku 2/3, Codex+luna 3/4, Pi+luna 3/3 aceptadas); los rechazos vinieron del kit y de un permiso, no del modelo. Un posible T2 sería una tarea nueva, solo con tu aprobación. |
| Guard técnico del builder | nuevo | B78 (cerrada) | «Escribir solo en Areas» es hoy una instrucción en los tres arneses; B77 lo detecta al validar y B78 lo evitaría. Estudio y guard de archivos hechos (`docs/tasks/B78.md`): registrado para el builder de Claude y Pi (B78.1–B78.4, probado sin modelo); Codex incierto; el shell no se cierra por texto en ninguno. Comprobado en sesión real con una petición directa (E1 Claude, E2 Pi); falta decidir Codex. |

### Cierre de la evolución (24-12-2026)

La segunda evolución del kit (reinicio v3, etapas 3 a 10) se da por cerrada con Must y Should vacíos, todo mergeado y el kit instalado coincidiendo con el repo. Entonces quedaban en `Could` B67 y B41; después se cerraron B89–B93, B95, B88 y B67, y el estado vigente está en `BACKLOG.md`.

**Lo que sigue sin demostrarse:**
- Que un modelo real cumpla las instrucciones (`doctor.md`, reglas de reutilización y de bloqueo): hay pruebas textuales y deterministas, y sesiones reales solo donde se declaró (B69, B81, B84).
- La equivalencia entre arneses: el guard del planner de Codex no se verificó con una sesión real; Codex no tiene guard de archivos para el builder y el shell no está cubierto.
- El doctor se probó en dos proyectos propios con la v2 detrás: no hay proyectos ajenos, sin Git ni Windows. Aplicar sus arreglos sobre un proyecto real no se ha hecho.

**Abierto sin tarea:** el agente `~/.claude/agents/builder.md` viejo de la v2; el enlace roto `~/.local/bin/flucastr-check`. `docs/project.md` se compactó (B88).

Fuera del flujo: el flujo de bugs (B41) quedó cubierto por B96; en `Won't`, paralelismo (B14), consumo (B56–B59) y verificación integral (B10).

**Mantenimiento:** al cambiar el estado de una tarea que aparece aquí, o al validar/cerrar una, el planner actualiza la tabla, los colores y la fecha, y avisa que el archivo quedó sin commit. El mapa describe el estado real: si algo no se verificó, se dice.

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
- La directiva dispone preservar la información duradera al cerrar y retirar los archivos de handoff e informe tras la validación. El destino de los artefactos **interrumpidos** lo define `builder-blockers.md` (B68): se quedan mientras la tarea siga abierta y se borran al pasar a `Done` o `Won't`, nunca en automático.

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

El intercambio por archivos y la frontera de lectura del builder están en la directiva actual. La selección completa del contexto y la revisión de lo reutilizable representan el objetivo de continuidad que motivó B61; las instrucciones experimentales de B61 no se incorporaron al kit de `main`. En el ejercicio se observó un relevo con un planner Pi reanudado y builders nuevos, con los límites de [`docs/tasks/B61.md`](tasks/B61.md). No demuestra continuidad general ni con un planner de sesión nueva; B69 sigue pendiente.

## 5. Trabajo acordado y relación con los diagramas

Orden confirmado por la persona tras la auditoría B77; los estados vigentes están en `BACKLOG.md` y en «Dónde estamos». Esta tabla aclara el alcance, no autoriza implementaciones ni sesiones reales adicionales. No se reactiva B61 ni se integra automáticamente su WIP.

**Criterio de éxito:** mismo umbral de aceptación con Pi, Claude Code y Codex y con los modelos configurados (`terra`, `luna`, Sonnet, Haiku). No se espera el mismo comportamiento: la aceptación debe apoyarse en barreras que no dependan de la obediencia del modelo (git, escenarios ejecutables, campos obligatorios). Detalle y límites: [`docs/tasks/B77.md`](tasks/B77.md).

| Orden | Tarea | Punto del mapa y alcance acordado |
| --- | --- | --- |
| — | **B71 — Contrato común** | Mapas 1–4: diseño validado documentalmente. No acredita implementación. |
| 1 | **B64 — Aislamiento de pruebas** | Etapa 9. **Cerrada y fusionada** (PR #255, 22-12-2026): los tests de instalación usan variables Pi y `TMPDIR` propias; validada en este entorno con destinos ficticios. B64.2–B64.5 en `Won't`; evidencia y límites en `docs/tasks/B64.md`. |
| 2 | **B76 — Plantilla y medición de informes** | **Cerrada** el 22-12-2026 (commit `b7d8024`, reinstalada; handoff e informe eliminados, siguen en el historial). Etapa 5: estado, intentos y `pass`/`fail`/`not run`; medir el informe antes de validar (menos de 2.000 bytes). Preservar protecciones; si no cabe sin pérdida, detenerse y consultar. |
| 3 | **B77 — Validación con git** | **Cerrada** el 22-12-2026 (commit `6f1396a`, reinstalada; handoff e informe eliminados, siguen en el historial). Etapa 6: archivos cambiados dentro de Areas, archivos a preservar intactos y comprobación de vecinos. Independiente del modelo y del arnés; no es un sandbox. |
| 4 | **B78 — Guard técnico del builder** | **Cerrada** el 23-12-2026 (Claude y Pi con guard de archivos; Codex fuera; sin cubrir el shell). Etapa 4: bloquear escrituras del builder fuera de Areas con un mecanismo por arnés. **Estudio hecho** el 22-12-2026 (documentación, sin sesiones): ver `docs/tasks/B78.md`. E3a/E3b (22 y 23-12-2026): un hook pasado por `-c` **no se ejecuta en `codex exec` sin confianza de hooks y se omite en silencio**; con `--dangerously-bypass-hook-trust` sí corre y deniega. El guard del planner de Codex usa ese registro sin el flag: actúa solo si la persona lo confió en `/hooks` (sin verificar). No es un sandbox. **Guard de archivos hecho** (23-12-2026): `builder-write-guard` para Claude y Pi, registrado en el lanzador solo para el builder; confirmado en sesión real con petición directa (E1/E2, 23-12-2026); falta decidir Codex. No es un sandbox. |
| 5 | **B72 — Frontera de lectura del builder** | **Cerrada** el 22-12-2026 (commit `7c392fe`, reinstalada; handoff e informe eliminados, siguen en el historial). Etapas 3–4: el builder lee el repo (sin secretos) y escribe solo en Areas; el handoff lleva intención, decisiones y aceptación. Incluye dónde viven los diseños del planner. Sin debilitar protecciones. |
| 6 | **B73 — Revisar lo existente** | **Cerrada** el 22-12-2026 (commit `51d9418`, reinstalada; handoff e informe eliminados, siguen en el historial). Etapas 4–5: el informe declara qué miró, reutilizó o preservó y por qué; el planner no valida sin ese campo. No forzar la reutilización. |
| 7 | **B75 — Recorrido determinista** | **Cerrada** el 22-12-2026 (commit `f79d513`; handoff e informe eliminados, siguen en el historial). Etapa 10: conexiones con datos y herramientas ficticios, por arnés (arranque del builder, modelo, guard), con el caso del header existente preservado. Declarar qué es simulado. |
| 8 | **B68 — Interrupción y evidencia** | **Cerrada** el 24-12-2026. Etapa 8: destino de handoffs e informes interrumpidos; tras 2 handoffs sin validar de una tarea, replantear antes del tercero. No borrar evidencia automáticamente. |
| 9 | **B69 — Comparación entre arneses y modelos** | Etapa 10: comparación mínima y controlada con el mismo proyecto ficticio, handoff y verificador, por cada builder configurado. **Fase 0 cerrada** el 22-12-2026 (commit `3304856`). **Fases 1 y 2 hechas** el mismo día: 10 sesiones con T1 v2; hallazgos corregidos con B69.3, B79 y B80. **Cerrada.** Toda sesión real necesita plan y aprobación específicos. |
| 10 | **B66 — Reinstalación fallida** | **Cerrada** el 24-12-2026. Etapa 9 (Must; reproducido el 23-12-2026: una copia que falla deja un kit parcial): conservar el kit anterior ante fallo; importa porque reinstalamos tras cada cambio del flujo. |
| 11 | **B65 — Rutas especiales** | **Cerrada** el 24-12-2026. Etapa 9: `install.sh` escapa `\`, `&` y `|` y `flucastr` cita el reemplazo de `{{KIT}}`; prueba con 6 rutas. Sin salto de línea ni Windows. |
| 12 | **B67 — Comandos existentes** | **Cerrada** el 24-12-2026. Etapa 9: el instalador no reemplaza un comando ajeno; avisa y sigue. |
| 13 | **B74 — Agente Pi registrado** | **Cerrada** el 23-12-2026 (ya cumplida por el instalador: deja intacto el agente ajeno y avisa; cubierta por `install-tmpdir`). |
| 14 | **B70 — Instalación privada** | **Cerrada** el 24-12-2026. Etapa 9: el instalador deja `~/.flucastr` en 700 (por defecto o recién creada; una personalizada preexistente solo avisa). El consumo no importa por ahora: B56–B58 pasaron a `Won't`. |
| 15 | **B81 — Reutilizar lo existente (medición)** | Etapa 10 (Must, primero desde el 23-12-2026): el builder no solo no sigue el diseño, tampoco revisa el código y puede duplicar (caso real: una cabecera nueva en vez de la existente). T2 con el conflicto diseño↔código y dos handoffs (mudo y con triage hecho) para saber dónde está la palanca. Ficha: `docs/tasks/B81.md`. **Fase 0 hecha** (fixture, verificador y autoprueba, sin modelos). Claude+haiku con T2: reutilizó en las dos variantes (tarea demasiado fácil, sin poder de detección). T3 (cabecera inyectada por `build.mjs`, hay que descubrirla): fase 0 hecha, autoprueba de 81 casos; Claude+haiku con T3: reutilizó en las dos variantes (leyó todo el repo pequeño); T4 (repo de 47 archivos, cabecera `masthead` con señuelos): fase 0 hecha, autoprueba de 138 casos; Claude+haiku con T4: reutilizó en las dos variantes (6 de 6 entre T2–T4; la cabecera estaba en el camino del build). Pi+luna y Codex+luna con T4: también reutilizan (10 de 10 con modelos), pero con handoff mudo no declaran el conflicto con el diseño (Claude sí). **T5** (script nuevo que debería importar `usd` de `src/lib/currency/fmt.mjs`, fuera del camino de la tarea; señuelo `money-old.mjs`): aprobado y fase 0 hecha, autoprueba de 242 casos; sesiones hechas: Claude+haiku (T5a ×3 y T5b ×1), Pi+luna ×2 y Codex+luna ×2 con T5a; las 8 reutilizan (18 de 18 entre todas las pruebas con modelos), porque el builder mira el hermano `invoice.mjs`. Sin evidencia para el triage del planner ni la búsqueda previa del builder; **cerrada el 23-12-2026**: mide un solo turno; la literatura ve el fallo en cadenas de turnos, que se miden en B84. |
| 16 | **B82 — Reglas de reutilización** | Etapas 2–4 (**cerrada** el 24-12-2026 solo con B82.1; triage y búsqueda previa en `Won't` como B82.2): triage del planner y búsqueda previa del builder, «el código es memoria». Detalle bajo demanda, sin subir topes. Ficha: `docs/tasks/B82.md`. **B82.1 hecha** (el builder declara en `Deviations` los conflictos diseño↔código: plantilla del informe y `builder.md`, sin subir topes); reinstalada. Medida con T4a: Claude y Codex declaran el conflicto (Codex antes callaba 2 de 2); Pi con luna declara en 2 de 3 (antes 0 de 2). Sin más cambios al kit. Triage del planner y búsqueda previa, sin evidencia todavía: se deciden con B84 (depende de B84). |
| 17 | **B83 — Chequeo de calidad sin herramientas del stack** | Etapa 6 (Must): duplicación textual y mutación simple sobre lo cambiado con el comando de pruebas declarado por el proyecto; sin depender de lenguaje ni de herramientas instaladas. **Cerrada** el 23-12-2026 (PR #284, kit reinstalado; handoffs eliminados, siguen en el historial): `kit/bin/flucastr-quality` con `duplicates` y `mutate`, enganchado como aviso en `flucastr-scope after`, con `Tests:` en la plantilla y en `AGENTS.md`; validada con mutaciones y sobre un cambio pasado (B79). Falta medir su efecto sobre el builder (T5). Ficha: `docs/tasks/B83.md`. |
| 18 | **B84 — Reutilización en cadenas de handoffs** | Etapa 10 (**cerrada** el 24-12-2026): 4 handoffs en sesiones nuevas, cada uno sobre el código del anterior, con handoff mudo frente a resumen de interfaces. Fase 0 hecha (fixture, handoffs, `chain.mjs`, verificador con sonda, `check-run` y autoprueba de 84 casos). Fase 1 con Claude+haiku (4 cadenas, 16 sesiones): las 16 reutilizan, mudo y con interfaces, así que B82 se cerró solo con B82.1. Sin medir: Pi y Codex en cadena, repos grandes y más de 4 turnos. La literatura (arXiv 2609.35357, v1) sí ve la duplicación; el builder del kit ya lee lo existente y declara `## Existing`. Ficha: `docs/tasks/B84.md`. |
| 19 | **B85 — Cierre en una sola rama** | **Cerrada** el 24-12-2026. Etapa 7: `docs/handoffs/` no se versiona; el planner borra handoffs e informes al cerrar, sin rama `chore/`. |
| 20 | **B86 — Doctor general** | **Cerrada** el 24-12-2026 (B86.1 a B86.5). Etapa 1 y adopción de proyectos: `flucastr-doctor` (solo lectura, determinista), `doctor.md` y puntero en `health.md`; 9 escenarios ficticios; probado en solo lectura en Don Financio y DASH. |
| 21 | **B87 — Mejoras del doctor** | **Cerrada** el 24-12-2026. `proyecto.md` existente da `mover`, `legacy-dir` lista sus `.md` (tope 8, «+N more») y se revisa `.codex/hooks.json` (formato no verificado con Codex real).

La lógica común debe servir a Pi, Claude Code y Codex. El consumo de Claude/Codex (B56–B58) pasó a `Won't` el 24-12-2026; el paralelismo, en B14. B9 (reintentos automáticos) pasó a `Won't` porque contradice las reglas de bloqueo.

## 6. Evidencia y límites actuales

Referencias de esta primera versión: `main` en `84897e6`, `kit/agents/planner.md`, `kit/agents/builder.md`, `kit/directives/handoff.md`, [`docs/tasks/B61.md`](tasks/B61.md), [`docs/tasks/B62.md`](tasks/B62.md) y [`BACKLOG.md`](../BACKLOG.md).

| Aspecto | Qué sabemos | Límite |
| --- | --- | --- |
| Roles, handoff y cierre | Están descritos en agentes y directivas. | Una instrucción o prueba textual no demuestra que un modelo la cumpla. |
| Recorrido en Pi | B61 ejercitó un planner reanudado y builders; hubo comprobaciones y también incumplimientos. | No se comprobó un planner de sesión nueva; B61 quedó interrumpida y sin validar como conjunto. B69 corrió 3 sesiones de Pi con T1 v2 (aceptadas); sigue sin comprobarse un planner de sesión nueva. |
| Integraciones | Hay lanzadores, mecanismos de protección y pruebas con herramientas ficticias. | B62 no observó un flujo real equivalente al de Pi en Claude/Codex ni el despacho real del guard de Pi o de los hooks de Claude/Codex. |
| Seguridad y compatibilidad | Hay instrucciones y defensas técnicas acotadas; el diseño busca ser independiente del lenguaje del proyecto. | No son aislamiento técnico completo ni prueba de compatibilidad universal. |
| Instalación y cierre interrumpido | B62 documenta fallos reproducidos; el backlog conserva las tareas acordadas. | Las correcciones siguen pendientes; este mapa no las implementa ni las valida. |
| Equivalencia entre arneses y modelos | El diseño apunta a un mismo umbral de aceptación apoyado en barreras independientes del modelo (B77). | No demostrada: el arranque del builder, sus guards y sus modelos difieren; solo Pi tuvo un ejercicio real. B69 la comprobaría. |

La persona revisará el mapa antes de tratarlo como diseño acordado en detalle. Mantenerlo coherente con los registros y corregirlo cuando cambie el flujo; no cambiar reglas o prioridades únicamente por editar un diagrama.


---

## Copia antes de B127 (2026-12-27)

Copia íntegra de `docs/workflow.md` antes de compactarlo de nuevo. Es un antecedente, no el estado vigente; sus enlaces relativos son los de `docs/`.

---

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
