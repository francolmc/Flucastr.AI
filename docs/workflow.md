# Flujo de Flucastr

Mapa del diseño. Los diagramas son una **representación**, no instrucciones ni prueba de que el sistema funcione. Las reglas están en `kit/agents/` y `kit/directives/`; el contexto, en [`project.md`](project.md); las prioridades, en [`BACKLOG.md`](../BACKLOG.md); las fichas y notas de tareas cerradas, en el historial de git.

**Dirección acordada:** un protocolo común de roles, pasos y resultados, independiente del arnés y del lenguaje del proyecto. Pi, Claude Code y Codex pueden necesitar mecanismos distintos para conectarse a él.

## Dónde estamos (leer primero)

*Última actualización: 2027-01-02.* Este proyecto desarrolla el kit **usando** el kit. Lo cerrado, con su comprobación y límites, está en [`backlog-archive.md`](backlog-archive.md).

- **Ahora (2027-01-02): construir la 1.0 según [`definition.md`](definition.md)**, escrita con las notas de la persona. Hechas B171 (instalada) y B172 (auditoría y costos, instalada el 2027-01-02, sin ver aún un intento registrado en uso real): pruebas del kit y una lectura de los registros reales. Referencia antes de B173: US$0,84 por sesión en promedio, US$2,42 las últimas 10 y US$1,01 por tarea aceptada (estimados). Hecha B173 (compactación y relevo, en `main` e instalada el 2027-01-02; sin ver aún en uso real): en Pi se vieron ambos en sesiones reales con datos ficticios y topes bajados; en Claude Code no se vio una compactación ni un relevo completo. Hecha B182 (el reintento ya no da por anteriores las pruebas que rompió el intento previo; sin instalar). Siguen B174 a B178 y, al final, uso real (B165).
- B169 (recorte del kit): todo en `main` e instalado; 76 pruebas, sin modelo real. Solo B169.4 se vio en uso real. Su comprobación, tres tareas pequeñas de Don Financio, es ahora la de B165.
- B165.1–B165.3 (2026-12-31): tres paradas vistas en B40 de Don Financio corregidas, en `main` e instaladas; sin modelo real ([ficha](tasks/B165.md)). El uso real mostró otra: el freno contaba una comparación aceptada como falta de avance (B165.4, corregida e instalada), y el reintento real pasó. En pausa hasta tener B171–B178.
- El kit instalado coincide con `main` (comparado el 2027-01-02, ya con B173). Falta verlo en una revisión de salud real.
- B168 (2026-12-30): lo ajeno a la comprobación se anota; el planner de Pi usa `terra` de nuevo. Su freno de 3 encargos se quitó en B169.1.
- Con modelo real (B151, planner de Claude, datos ficticios): cierre y retomar 3 de 3; fallo ajeno 3 de 3 en lo principal; consultar antes de cambiar 2 de 3; tras ajustar la regla, 3 de 3 (B154).
- Sin modelo real: subtareas antes del encargo (B120), doctor (B140).
- B157 (2026-12-29) quitó el bloqueo por tareas con ficha; ya instalado, falta verlo en uso real.
- B158.1–B158.5 y B160 (2026-12-29): menos paradas (notas viejas, mutaciones que solo informan, filtro «qué protege», cambios pequeños hasta 100 líneas). Instalados (comparado el 2026-12-30), sin ver en uso real; B158 cerrada.
- B166 (2026-12-30): modo directo, «toma <ID> en modo directo». Instalado; sin ver sus límites con modelo real.
- En observación en Don Financio (Pi): cierre claro y una aprobación por tarea (B104), triage (B110), devolución única del cierre (B111) y consumo por encargo (B113).
- Costo: B124 no demostró ahorro (B137); en sesiones largas siguen ~110k por llamada. B148 quitó ~5k del arranque de Claude y las relecturas enteras; su efecto en uso real no está medido.
- El guard de escritura del builder (desde B171.2 solo niega fuera del proyecto, `.git`, secretos y registros del planner) ya actúa cuando el planner lo crea como subagente, en Claude y Pi (B139); no cubre la terminal. En Codex actúa desde B149, probado en sesión real con los hooks aprobados; no cubre el builder lanzado a mano.
- GitHub corre las pruebas del kit en cada PR (B128), pero nada impide mergear sin esperarlas: es una decisión (B152, descartada), no un pendiente.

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
| 3 Handoff | `prepare` avisa desde 3.000 bytes, con más de 3 escenarios o con Areas en dos repositorios (B171.3); no juzga cuánto trabajo cabe. Sin `## Check` válido lo rechaza. |
| 4 Builder ejecuta | Lee el repo salvo secretos, backlog y otros handoffs, y declara qué miró, reutilizó y preservó (B72, B73). Tras un fallo comprobado, el reintento usa un modelo más capaz (B125). Cerca del tope de contexto pasa el relevo a uno limpio, en Pi y Claude Code (B173). |
| 5 Informe | Sección Existing obligatoria y menos de 2.500 bytes. Nadie comprueba que Existing sea veraz. |
| 6 Validación del planner | `flucastr-scope` compara por git los cambios con Areas (también en repos hijos); lo de fuera se acepta con motivo, salvo secretos y encargos (B171.1). Al aceptar corre `## Check` y `Tests:`, congelados antes de construir (B122; un reintento conserva el verde del intento sin aceptar, B182), y avisa de una entrega grande. Las anotaciones en registros no rechazan. No juzga el contenido. |
| 7 Cierre y contexto | `flucastr-handoff close` borra encargos, informes, capturas y la ficha ya guardada en git (B121, B169.7, B169.12). El informe final anota los tropiezos (B130; solo instrucción). |
| 8 Bloqueo e interrupción | `builder-blockers.md`: encargo e informe se quedan mientras la tarea siga abierta y el reintento usa ID nuevo (B68). Tres intentos: builder, reintento y planner; `prepare` rechaza el tercer encargo de una subtarea (B171.4). El intento del planner es una instrucción: el kit no lo cuenta. Un relevo (`handover`) no cuenta como intento (B173). |
| 9 Instalación y lanzadores | Fallos reproducidos y corregidos con destinos ficticios (B62–B67, B70, B74). |
| 10 Comprobar el flujo | `flow-walkthrough` recorre el lanzador real con herramientas falsas en los tres arneses (B75). Sesiones reales: B69, B81 (18 de 18 reutilizan), B84 (16 de 16 en cadena) B126 (24 de 24; casos fáciles) y B151 (planner, 12 corridas). |
| Guard técnico del builder | Guard de escritura de archivos en Claude y Pi, como subagente del planner y con `flucastr <herramienta> builder <ID>` (B139). Como subagente juzga por el último encargo que preparó `prepare`. En Codex, solo como subagente del planner y con los hooks aprobados (B149). La terminal no está cubierta: evaluado en B129. |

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

Decidido (B71): el planner selecciona y transmite el contexto pertinente, sin asumir recuerdos entre builders. Una memoria persistente propia del builder queda como opción futura, ni autorizada ni descartada. Coordinar builders en paralelo está en `Won't` (B14).
