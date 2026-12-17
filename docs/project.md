# Project: Flucastr.AI v3

## Qué es

Un harness que se lanza desde la terminal y abre una herramienta de agentes (Claude Code, Codex o Pi) ya configurada con los agentes del proyecto.

## Repositorio del proyecto

- `Flucastr.AI` (`.`): repositorio del kit y del control del proyecto; confirmado por la persona.

## Espíritu

Lo mínimo que sirva. El **planner** es el Flucastr principal: maneja el proyecto y mantiene el **backlog**, que es la herramienta y el documento vivo central por ahora.

- **Priorización MoSCoW:** cada tarea es `Must`, `Should`, `Could` o `Won't`.
- **Tareas y subtareas**, sin épicas ni jerarquías grandes.
- **Detalle según cercanía:** lo más próximo o importante se descompone en unidades mínimas (que se puedan hacer y comprobar de una vez); lo lejano queda grueso y se descompone cuando se acerca.
- **Documento vivo:** el planner lo actualiza al avanzar; refleja el estado real, no una promesa.

- **Formato del backlog:** `BACKLOG.md` en la raíz, secciones Must / Should / Could / Won't / Done (en ese orden), y el orden dentro de cada sección es la prioridad.
- **Autodesarrollo:** el kit debe ser lo mínimo para usarse a sí mismo y a otros proyectos. Por eso la gestión del backlog vive en el kit como directiva (`kit/directives/backlog.md`); el `AGENTS.md` de cada proyecto solo apunta a ella.
- **Descubrimiento:** el planner busca `BACKLOG.md` en la raíz. Si no existe, lo dice y ofrece crearlo desde una plantilla; solo lo crea si la persona acepta.
- **Reglas aparte del agente:** el agente planner es corto y lee la directiva del backlog.
- **Orden de construcción:** directiva → plantilla → agente → script.
- **Kit vs proyecto:** hay dos clases de archivos que no se mezclan.
  - *Del kit* (lo que hace que funcione: agentes, directivas, plantillas, comandos): todo dentro de `kit/`. Es lo que se instala en otro lugar y se usa en cualquier proyecto.
  - *Del proyecto* (el control de un proyecto concreto): `BACKLOG.md`, `AGENTS.md` y `docs/` en la raíz. En este repo describen el desarrollo del propio kit.
  - Nada en `kit/` puede suponer que `BACKLOG.md` o `docs/` existen en el repo donde está; solo conoce el proyecto donde se lanza.
  - En un workspace con varios repositorios hay un único backlog y una única carpeta `docs/handoffs/`, en la raíz principal. El planner detecta repositorios en la raíz principal y sus directorios hijos inmediatos, al inicio, en consultas de salud y cuando la persona lo pide; en salud contrasta lo encontrado con lo documentado. Muestra lo detectado y, solo tras confirmación, registra en `docs/project.md` cuáles integran el proyecto y su función. La búsqueda no sigue enlaces simbólicos ni explora dependencias o temporales, y no lee secretos (B24).
  - Para trabajo entre repositorios, el builder se lanza desde la raíz principal. El traspaso identifica los repos y las rutas autorizadas relativas a esa raíz; los comandos específicos se ejecutan explícitamente en el repo correspondiente. Las ramas y el paralelismo se tratan aparte (B24.2, B25 y B14).
  - Para B25 se empieza sin worktrees: la persona elige repo y rama base y deja activa esa base; el kit crea la rama nueva solo si el repo no tiene cambios sin confirmar. Antes de crearla, si el repo está sucio o la base no está activa, el planner se detiene y pregunta, sin stash ni cambio automático de base. Se usa una rama por tarea y repositorio, reutilizada en ejecuciones posteriores del builder para esa tarea; su nombre se genera automáticamente con un resumen de la tarea y el prefijo `feature/`, `fix/` o `chore/` según corresponda. Si el tipo no está claro o el nombre ya existe y no se puede identificar como la rama de esa tarea, el planner se detiene y pregunta. Si hay cambios sin confirmar al retomarla, el planner confirma con la persona que pertenecen a la misma tarea. La persona conserva la responsabilidad de commit, merge y limpieza. La necesidad de worktrees se reevaluará si se requiere paralelismo (B14).
- **Idioma:**
  - Nombres de archivos y carpetas: siempre en inglés (`backlog`, `project`, `directives`).
  - Lógica del kit (agentes, directivas, scripts, código): en inglés.
  - Contenido pensado para que lo lea la persona (backlog, `docs/`): en el idioma de la persona usuaria, sea español, inglés u otro. Este repo usa español.

## Agentes del kit

Dos agentes, cada uno con un rol muy acotado; se apoyan en skills (por definir).

- **Planner:** es dueño del backlog y lo mantiene ordenado, actualizado, limpio y en unidades mínimas. Explora y entiende el problema a fondo antes de pasarlo a nadie. Prepara el traspaso para el builder y gestiona al builder.
- **Builder:** recibe un traspaso del planner y construye exactamente eso, sin ampliar el alcance. Devuelve el resultado al planner.
- **Traspaso:** el documento que el planner entrega al builder se basa en OpenSpec: escenarios Given/When/Then, lista de áreas afectadas y observaciones. El formato está definido en `kit/directives/handoff.md` (B11) y se probó en un ciclo real con Pi (B12 y B18).
- **Invocación del builder:** el planner lanzó al builder como subagente desde Pi con `pi-subagents` (B12). El instalador registra `flucastr-builder` sin sobrescribir un agente ajeno; el planner comunica el modelo configurado y usa contexto nuevo y traspasos del kit. El mecanismo puede variar entre herramientas; los comandos separados (`<herramienta>-flucastr builder <ID>`) ya existen.
- **Cuántos builders:** se empieza con uno; el planner podría gestionar dos o más (B14).
- **Traspasos como archivos:** el planner y el builder se pasan trabajo mediante documentos, no conversación. El builder corre como especialista aparte y devuelve un informe corto; así el contexto del planner no se ensucia (B11).
- **Validación por tarea (Polya):** entender → ejecutar → validar esa solución concreta, no el sistema completo. Los escenarios del traspaso son la comprobación; el builder entrega evidencia y el planner confirma solo esa tarea (B18). Para todas las integraciones se priorizan pruebas deterministas sin modelo ni credenciales de la lógica y su conexión con la herramienta; las pruebas reales se reservan para una razón concreta y se explicitan los límites. Los problemas que aparezcan en el uso diario se corrigen. Se avanza de a una: no se empieza la siguiente tarea hasta validar la anterior.
- **Consulta de salud (B23):** a pedido, el planner revisa estructura y documentos relevantes, distingue hallazgos de sospechas y declara límites. Antes de mover o eliminar pide confirmación; no crea una carpeta de respaldo por defecto.
- **Protecciones (B16):** los planners de Pi, Claude y Codex tienen protecciones para casos directos, comprobadas con pruebas deterministas, sin validar el despacho real de los hooks. Son defensas contra errores accidentales, no una barrera completa de seguridad; no se modifica la configuración global. Claude y Codex requieren Node.js; Codex puede omitir el hook hasta que la persona lo revise y confíe en él. La protección de Codex cubre Bash directo, no otras herramientas de lectura.
- **Memoria (B19):** `docs/memory.md` por proyecto, creado solo cuando haga falta, con entradas breves y fechadas de decisión o aprendizaje etiquetadas por tema; límite de 6.000 bytes. El planner busca por tema y lee solo lo relevante, sin registrar consultas. Al alcanzar el límite deja de añadir entradas y propone para revisión de la persona fusionar o retirar aprendizajes antiguos o redundantes; no descarta decisiones vigentes. Si las decisiones vigentes ocupan el límite, pide a la persona cómo proceder. Antes de añadir una entrada, comprueba el tamaño resultante y no la escribe si superaría el límite; propone entonces la consolidación. El contexto y las decisiones centrales permanecen en `docs/project.md`; la memoria guarda aprendizajes y decisiones útiles para trabajo futuro que no estén ya allí ni en el backlog, evitando duplicados. Solo el planner mantiene la memoria; el builder recibe únicamente el contexto relevante en su traspaso. La directiva se consulta cuando se necesita memoria, no al arrancar; no se implementan estadísticas de consulta ni búsqueda automática.
- **Regla de arranque:** mientras el builder (B12) no estaba validado, el planner podía escribir archivos del kit a pedido explícito de la persona. Ahora, los cambios del kit se encargan al builder mediante un traspaso, salvo pedido explícito de edición por el planner.
- **Autodesarrollo:** el proyecto ya usa el kit instalado para gestionar su backlog y ejecutar trabajo mediante el builder (B5, B12 y B18).

## Costos y contexto

Restricción de diseño desde el inicio: el kit no debe disparar el consumo de tokens ni llenar las ventanas de contexto.

- **Modelo por rol:** el planner usa un modelo grande porque explora y decide; el builder usa uno más pequeño y barato porque ejecuta un traspaso ya acotado. Los modelos se configuran en `kit/models.conf`: Claude usa `sonnet high` y `haiku high`; Pi usa `gpt-6.1-terra high` y `gpt-6-luna high`; Codex usa `gpt-6.1-terra high` para el planner y `gpt-6-luna high` para el builder en el kit fuente; los argumentos se comprobaron en aislamiento, pero aún falta reinstalar y validar en uso real. Las configuraciones se evaluarán documentando evidencia del uso real del kit para desarrollar el propio kit, sin crear pruebas artificiales solo para B21. Se registrarán los casos observados, resultados, problemas y límites de lo comprobado para cada herramienta y rol; el uso de Pi no demuestra por sí solo el de Claude (B21).
- **Evidencia de uso real (B21):** en B23, el planner de Pi encargó al builder `gpt-6-luna high` una regla acotada; el builder entregó el cambio y evidencia que el planner validó por inspección. Es una observación de una tarea, no una evaluación de rendimiento sostenido ni de Claude.
- **El contexto es un presupuesto:** cada archivo que un agente lee al empezar cuesta tokens en cada sesión. Lo que se carga siempre debe ser corto; lo demás se lee solo cuando hace falta.
- **El traspaso es la frontera:** el builder recibe solo su traspaso (y los archivos que este nombre), no el backlog ni la conversación del planner. Por eso el traspaso debe ser pequeño y completo.
- **El backlog no debe crecer sin control:** *Done* se archiva cuando crece, porque el backlog se lee en cada sesión.
- **Medir antes de optimizar:** saber cuánto consume cada sesión, sin construir observabilidad compleja (B10 sigue fuera).

Los topes de tamaño, el archivado de *Done* y la declaración de modelos están definidos en `kit/directives/budget.md` y `kit/models.conf` (B17).

## Herramientas (investigado)

- `claude`, `pi` y `codex` están instalados.
- Claude Code: `--agent`, `--agents`, `--append-system-prompt`, `--model`.
- Pi: `--append-system-prompt` (texto o archivo), `--system-prompt`, `--model`, `--skill`, `--tools`, `--thinking`; sin flag de agente; los subagentes van por extensiones (ya está `pi-agent-mode`).
- Codex: sin flag de agente ni de prompt; se configura con `-c clave=valor`, perfiles y `AGENTS.md`.
- **Aviso de Codex (B30):** en Codex CLI 0.178.0, los `-c` de Flucastr para instrucciones, razonamiento y hook requieren servidor integrado; el aviso indica que no se usa el servidor compartido. El código de Codex admite solo ciertos ajustes `-c` para este último y también excluye `--profile`. `--no-daemon` mantiene el servidor integrado y es incompatible con `--remote` y `codex agents`; no se comprobó que elimine el aviso. Mover ajustes a archivos podría permitir el servidor compartido, pero no se ha demostrado que preserve la configuración por rol, la configuración existente y el hook. Investigación por lectura del lanzador y del código de Codex, sin prueba de sesión real. Fuentes: https://github.com/openai/codex/blob/rust-v0.178.0/codex-rs/tui/src/daemon_startup.rs y https://learn.chatgpt.com/docs/cli/reference.
- **Evaluación de servidor compartido (B31):** con Codex 0.178.0 se probó un app-server WebSocket temporal y un proveedor simulado: hilos en el mismo servidor aceptaron modelos y niveles de razonamiento distintos. En otra prueba, un hook configurado solo para el planner y aprobado mediante el mecanismo normal ejecutó el guard real y bloqueó un `git commit` simulado; el builder sin hook ejecutó el mismo Git falso. Sin credenciales reales ni repositorio real. Esto demuestra esas piezas del protocolo, no que la TUI del lanzador pueda usarlas con el daemon habitual sin `-c`, ni que las instrucciones lleguen efectivamente al modelo. No hay cambio implementado ni solución integral validada.
- **TUI y reanudación (B31.2):** en pruebas aisladas con Codex 0.178.0, `--remote` inició la TUI sin el aviso, pero no conservó los ajustes de razonamiento, instrucciones y hook enviados por el lanzador. Un hilo preconfigurado con un turno previo simulado sí conservó instrucciones y guard al reanudarlo; en uso real ese turno consumiría modelo y añadiría historial. Archivar y restaurar un hilo sin turno permitió reanudar, pero perdió los ajustes observados y el guard no bloqueó el Git falso. No se modificó el lanzador.
- **Prioridad de Codex:** por decisión de la persona se cancelan las tareas pendientes específicas de Codex y se retira Codex del alcance pendiente de B21 y B28; el soporte ya existente permanece en el kit.
- El mínimo lanza la herramienta con el texto del planner añadido al prompt y un modelo elegido. El builder como subagente está integrado y probado en Pi; el mecanismo puede variar entre herramientas.

## Instalación y uso

- El kit soporta Claude Code, Codex y Pi. Cada uno recibe el agente por su vía: Claude y Pi con `--append-system-prompt`; Codex con `-c developer_instructions` (no tiene flag de prompt). Modelo y razonamiento: `--model`/`--effort` (Claude), `--model`/`--thinking` (Pi), `--model` y `-c model_reasoning_effort` (Codex).
- `models.conf` lleva `<herramienta> <rol> <modelo> <razonamiento>`; `-` o línea ausente = el valor por defecto de la herramienta. El lanzador le dice a cada agente con qué modelo corre, y al planner con cuál corre el builder.
- `kit/install.sh` copia el kit a `~/.flucastr/kit` y enlaza `claude-flucastr`, `codex-flucastr` y `pi-flucastr` en `~/.local/bin` (`FLUCASTR_HOME` y `FLUCASTR_BIN` cambian los destinos). Reinstalar reemplaza el kit completo, `models.conf` incluido: se edita en `kit/models.conf` del repo y se reinstala.
- `claude-flucastr` o `pi-flucastr` abre el planner en el proyecto actual. `claude-flucastr builder <ID>` abre el builder para el traspaso `<ID>`.
- El lanzador sustituye `{{KIT}}` en el agente por la ruta del kit. Para Claude añade además `--add-dir` con el kit, para que pueda leer las directivas fuera del proyecto.
- Si `models.conf` no tiene línea para una herramienta y rol, o declara `-`, se usa el valor por defecto de la herramienta para ese campo.

## Decisiones

- **Comandos:** `claude-flucastr`, `codex-flucastr`, `pi-flucastr`. Cada uno es un envoltorio delgado sobre un núcleo compartido.
- **Alcance inicial:** solo el planner (explora y planifica). Builder, verificación y memoria se añaden después, uno a uno, cuando hagan falta.
- **Lenguaje:** shell mínimo (bash), sin dependencias ni paso de instalación. Los agentes son archivos Markdown. Pasar a otro lenguaje solo si un script crece demasiado.
- **Reinicio:** se borró todo el repo v2; el historial lo conserva.

## Pendiente

- Continuar con las tareas pendientes de `Should`, según el orden del backlog.
