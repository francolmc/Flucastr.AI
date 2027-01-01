# Flujo de Flucastr

Mapa del diseño. Los diagramas son una **representación**, no instrucciones ni prueba de que el sistema funcione. Las reglas están en `kit/agents/` y `kit/directives/`; el contexto, en [`project.md`](project.md); las prioridades, en [`BACKLOG.md`](../BACKLOG.md); el detalle anterior, en [`archive/workflow-history.md`](archive/workflow-history.md).

**Dirección acordada:** un protocolo común de roles, pasos y resultados, independiente del arnés y del lenguaje del proyecto. Pi, Claude Code y Codex pueden necesitar mecanismos distintos para conectarse a él.

## Dónde estamos (leer primero)

*Última actualización: 2026-12-31.* Este proyecto desarrolla el kit **usando** el kit. Lo cerrado, con su comprobación y límites, está en `Done` de `BACKLOG.md` y en [`backlog-archive.md`](backlog-archive.md).

- B165.1–B165.3 (2026-12-31): tres paradas vistas en B40 de Don Financio corregidas, en `main` e instaladas; sin modelo real ([ficha](tasks/B165.md)). El uso real mostró otra: el freno contaba una comparación aceptada como falta de avance (B165.4, corregida e instalada, sin commit), y el reintento real pasó. Falta más uso y congelar la 1.0.
- El kit instalado coincide con el repo (comparado el 2026-12-31); falta verlo en una revisión de salud real.
- B168 (2026-12-30): tras 3 encargos sin cambio de producto aceptado, el kit obliga a recortar; lo ajeno a la comprobación se anota; el planner de Pi usa `gpt-6.1-sol` ([ficha](archive/tasks/B168.md)). Sin ver en uso real.
- Con modelo real (B151, planner de Claude, datos ficticios): cierre y retomar 3 de 3; fallo ajeno 3 de 3 en lo principal; consultar antes de cambiar 2 de 3 ([ficha](tasks/B151.md)); tras ajustar la regla, 3 de 3 ([B154](archive/tasks/B154.md)).
- Sin modelo real: tope de encargos (B117; 16 desde B158.1, con cambio de enfoque desde 8), subtareas antes del encargo (B120), doctor (B140).
- B157 (2026-12-29) quitó el bloqueo por tareas con ficha; ya instalado, falta verlo en uso real.
- B158.1–B158.5 y B160 (2026-12-29): menos paradas (tope 16, notas viejas, mutaciones que solo informan, filtro «qué protege», cambios pequeños hasta 100 líneas). Instalados (comparado el 2026-12-30), sin ver en uso real; B158 cerrada ([ficha](archive/tasks/B158.md)).
- B166 (2026-12-30): modo directo, «toma <ID> en modo directo» ([ficha](archive/tasks/B166.md)). Instalado; sin ver sus límites con modelo real.
- B164 (2026-12-29): al arrancar, `flucastr-state` avisa las tareas en el tope con el comando ([ficha](archive/tasks/B164.md)). Visto reinstalado en Don Financio (Pi, «sigamos»): avisó el tope de B43, dio el comando y las tres opciones; una corrida, por el mensaje pegado.
- En observación en Don Financio (Pi): cierre claro y una aprobación por tarea (B104), triage (B110), devolución única del cierre (B111) y consumo por encargo (B113).
- Costo: B124 no demostró ahorro (B137); en sesiones largas siguen ~110k por llamada. B148 quitó ~5k del arranque de Claude y las relecturas enteras; su efecto en uso real no está medido.
- El guard de escritura del builder ya actúa cuando el planner lo crea como subagente, en Claude y Pi ([B139](archive/tasks/B139.md)); no cubre la terminal. En Codex actúa desde B149 ([ficha](archive/tasks/B149.md)), probado en sesión real con los hooks aprobados; no cubre el builder lanzado a mano.
- GitHub corre las pruebas del kit en cada PR (B128), pero nada impide mergear sin esperarlas: es una decisión (B152, en `Won't`), no un pendiente.

### El kit se desarrolla con el kit

```mermaid
flowchart LR
    Repo["kit/ en el repo<br/>(lo que editamos)"] -->|"kit/install.sh"| Inst["~/.flucastr/kit<br/>(lo instalado)"]
    Inst -->|"reglas que siguen"| Agents["Planner y builder<br/>de esta sesión"]
    Agents -->|"handoffs y cambios"| Repo
```

### Estado de cada etapa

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
    class A,B,G existe
    class C,D,E,F,H,I mejora
    class J,K nuevo
```

Verde: existe y se mantiene. Amarillo: existe y lo estamos mejorando. Azul: nuevo.

| Etapa | Evidencia y límite |
| --- | --- |
| 1 Entender y acordar | Instrucciones y pruebas textuales (incluido el triage, B110); no demuestran que un modelo las cumpla. |
| 2 Repo, base y rama | Pruebas con Git ficticio. `prepare` rechaza otra tarea con código sin commit (B119); una ficha o tarea empezada ya no rechaza ramas ni encargos: solo el código sin commit (B157). Los cambios pequeños no pasan por ese freno. El planner recibe al arrancar el estado de Git si no está en orden (B142); no reconoce integraciones por squash. |
| 3 Handoff | Menos de 3 KB (pauta, no barrera). Areas es lo único que se escribe. |
| 4 Builder ejecuta | Lee el repo salvo secretos, backlog y otros handoffs, y declara qué miró, reutilizó y preservó (B72, B73). Tras un fallo comprobado, el reintento usa un modelo más capaz (B125). |
| 5 Informe | Sección Existing obligatoria y menos de 2.500 bytes. Nadie comprueba que Existing sea veraz. |
| 6 Validación del planner | `flucastr-scope` comprueba por git que los cambios caen en Areas (también en repos hijos); al aceptar corre `## Check` y `Tests:`, congelados antes de construir (B122), y limita tamaño y número de encargos (B117, B120, B131). `flucastr-quality` avisa de duplicados y mutaciones que sobreviven, y `accept` exige haber corrido la de mutaciones (B146). No juzga el contenido dentro de Areas. |
| 7 Cierre y contexto | `flucastr-handoff close` borra encargos e informes y archiva fichas sin código (B121). El informe final anota los tropiezos (B130; solo instrucción). |
| 8 Bloqueo e interrupción | `builder-blockers.md`: handoff e informe se quedan mientras la tarea siga abierta y el reintento usa ID nuevo (B68). Máximo 3 encargos por subtarea y 16 no aceptados por tarea (B145, B158.1); en el tope, el aviso sale al arrancar (B164). Tras 3 seguidos sin cambio de producto aceptado, `prepare` rechaza (B168). |
| 9 Instalación y lanzadores | Fallos reproducidos y corregidos con destinos ficticios (B62–B67, B70, B74). |
| 10 Comprobar el flujo | `flow-walkthrough` recorre el lanzador real con herramientas falsas en los tres arneses (B75). Sesiones reales: B69, B81 (18 de 18 reutilizan), B84 (16 de 16 en cadena) B126 (24 de 24; casos fáciles) y B151 (planner, 12 corridas). |
| Guard técnico del builder | Guard de escritura de archivos en Claude y Pi ([ficha](archive/tasks/B78.md)), como subagente del planner y con `flucastr <herramienta> builder <ID>` ([B139](archive/tasks/B139.md)). Como subagente juzga por el último encargo que preparó `prepare`. En Codex, solo como subagente del planner y con los hooks aprobados ([B149](archive/tasks/B149.md)). La terminal no está cubierta: evaluado en [B129](archive/tasks/B129.md). |

### Lo que sigue sin demostrarse

- Que un modelo real cumpla las instrucciones: hay pruebas textuales y deterministas, y sesiones reales solo donde se declaró.
- La equivalencia entre arneses: los guards de Codex se probaron en una sesión cada uno (B149).
- El doctor se probó en dos proyectos propios con la v2 detrás: ninguno ajeno, sin Git ni en Windows, y sus arreglos no se han aplicado sobre un proyecto real.

**Mantenimiento:** «Dónde estamos» se reescribe, no se acumula. Al cambiar o cerrar una tarea que figure aquí, el planner actualiza la sección, la tabla y la fecha, y avisa que el archivo quedó sin commit. Si algo no se verificó, se dice.

## 1. Mapa general

Responsabilidades y conexiones; los adaptadores son una separación conceptual.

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

Los guardrails y las instrucciones reducen errores; **no son un sandbox**.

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

Un informe `completed` es lo que declara el builder, no una validación.

## 3. Contexto y relevo entre builders

Cada builder parte de un **contexto nuevo**: no recuerda la conversación ni el trabajo de otro builder. El relevo pasa por el planner y por archivos.

| Relevo | Qué cruza |
| --- | --- |
| Persona → planner | Necesidad, decisiones, alcance y aprobaciones. |
| Planner → builder | Handoff con objetivo, áreas, escenarios, restricciones y lo existente que respetar. No la conversación. |
| Builder → planner | Cambios e informe. Sin informe no se inventa un resultado. |
| Planner → builder siguiente | Un handoff nuevo con lo decidido y lo comprobado; lo no validado se identifica como tal. |

Decidido (B71, [contrato](archive/tasks/B71.md)): el planner selecciona y transmite el contexto pertinente, sin asumir recuerdos entre builders. Una memoria persistente propia del builder queda como opción futura, ni autorizada ni descartada. Coordinar builders en paralelo está en `Won't` (B14).
