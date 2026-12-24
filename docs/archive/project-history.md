# Historia de docs/project.md

Copia íntegra de `docs/project.md` antes de compactarlo (B88, 24-12-2026). Conserva la evidencia, la investigación y el detalle retirado; no es la referencia vigente.

---

# Project: Flucastr.AI v3

## Qué es

Un harness que se lanza desde la terminal y abre una herramienta de agentes (Claude Code, Codex o Pi) ya configurada con los agentes del proyecto.

## Repositorio del proyecto

- `Flucastr.AI` (`.`): repositorio del kit y del control del proyecto; rama base predeterminada `main`, confirmada por la persona.

## Espíritu

Lo mínimo que sirva, sin perder el foco de **fábrica de calidad**: trabajo validado, límites explícitos y mejoras que preserven lo conseguido. El **planner** es el Flucastr principal: maneja el proyecto y mantiene el **backlog**, que es la herramienta y el documento vivo central por ahora.

- **Priorización MoSCoW:** cada tarea es `Must`, `Should`, `Could` o `Won't`.
- **Tareas y subtareas**, sin épicas ni jerarquías grandes.
- **Detalle según cercanía:** lo más próximo o importante se descompone en unidades mínimas (que se puedan hacer y comprobar de una vez); lo lejano queda grueso y se descompone cuando se acerca.
- **Documento vivo:** el planner lo actualiza al avanzar; refleja el estado real, no una promesa.

- **Autodesarrollo:** el kit mínimo sirve a este y otros proyectos. El backlog se rige por `kit/directives/backlog.md`, desde el `AGENTS.md` de cada proyecto. Orden: directiva → plantilla → agente → script.
- **Kit vs proyecto:** hay dos clases de archivos que no se mezclan.
  - *Del kit* (lo que hace que funcione: agentes, directivas, plantillas, comandos): todo dentro de `kit/`. Es lo que se instala en otro lugar y se usa en cualquier proyecto.
  - *Del proyecto* (el control de un proyecto concreto): `BACKLOG.md`, `AGENTS.md` y `docs/` en la raíz. En este repo describen el desarrollo del propio kit.
  - Nada en `kit/` puede suponer que `BACKLOG.md` o `docs/` existen en el repo donde está; solo conoce el proyecto donde se lanza.
  - En un workspace hay un único backlog y `docs/handoffs/` en la raíz principal. El descubrimiento acotado muestra candidatos y registra miembros y funciones solo tras confirmación; en salud contrasta la estructura documentada (B24). El builder se lanza desde la raíz principal, con repositorios y rutas autorizadas identificados en el traspaso.
  - Se usa una rama por tarea y repositorio, sin worktrees por ahora. La persona elige repo y base, mantiene activa la base y realiza commit y merge. El protocolo de creación y reutilización segura está en `kit/directives/planner.md` (B25); el paralelismo queda para B14.
- **Idioma:** nombres de archivos y lógica del kit en inglés; contenido para la persona en su idioma. Este repo usa español.

## Agentes del kit

Dos agentes, cada uno con un rol muy acotado; se apoyan en skills (por definir).

- **Planner:** es dueño del backlog y lo mantiene ordenado, actualizado, limpio y en unidades mínimas. Explora y entiende el problema antes de pasarlo al builder. Resuelve decisiones rutinarias, reversibles y sin riesgo especial dentro del alcance; recomienda cuando hace falta aprobación, sin omitirla. Puede resumir la sesión a pedido o al cierre explícito (B47). Se conserva YOLO por tarea; la configuración por proyecto queda postergada hasta una necesidad concreta. Pruebas deterministas; la reducción de preguntas tuvo una sesión real sin herramientas, el resumen no.
- **Builder y traspaso:** el builder construye solo lo encargado y devuelve un informe corto. Se comunican mediante archivos; el traspaso basado en OpenSpec tiene escenarios Given/When/Then, áreas y observaciones según `kit/directives/handoff.md` (B11), probado en un ciclo real con Pi (B12, B18). Medir antes de delegar y detenerse desde 3.000 bytes: pauta no automática (B44).
- **Invocación:** Pi lanzó el builder como subagente con `pi-subagents` (B12); el instalador registra `flucastr-builder` sin sobrescribir un agente ajeno. El planner comunica el modelo configurado y usa contexto nuevo y traspasos del kit. También existen comandos separados `<herramienta>-flucastr builder <ID>`; el mecanismo puede variar por herramienta. Se empieza con un builder; el paralelismo queda para B14.
- **Validación por tarea (Polya):** entender → ejecutar → validar esa solución concreta, no el sistema completo. Los escenarios del traspaso son la comprobación; el builder entrega evidencia y el planner confirma solo esa tarea (B18). Para todas las integraciones se priorizan pruebas deterministas sin modelo ni credenciales de la lógica y su conexión con la herramienta; las pruebas reales se reservan para una razón concreta y se explicitan los límites. Los problemas que aparezcan en el uso diario se corrigen. Se avanza de a una: no se empieza la siguiente tarea hasta validar la anterior.
- **Calidad de cambios grandes (B29):** el planner revisa recorrido, entorno, riesgos y validaciones proporcionales antes del cierre, según `kit/directives/planner.md`. La cobertura es una señal, sin porcentaje universal; Playwright y las evaluaciones de agentes se usan cuando corresponden. El traspaso define preparación, ejecución, limpieza y límites.
- **Consulta de salud (B23, B43):** a pedido, revisa instrucciones y documentos relevantes de repositorios confirmados, identifica conflictos y pendientes y propone una migración que conserve información útil. Antes de editar instrucciones, mover o eliminar pide confirmación; no crea respaldos por defecto. Procedimiento bajo demanda: `kit/directives/health.md`; validado por inspección y pruebas textuales, sin sesión real.
- **Protecciones (B16, B40):** los planners de Pi, Claude y Codex tienen guards para casos directos, comprobados con pruebas deterministas, sin validar el despacho real de los hooks. Son defensas contra errores accidentales, no un sandbox; no cubren todas las formas de acceder a secretos o ejecutar acciones. El alcance del builder, las confirmaciones y el presupuesto YOLO dependen de instrucciones, no de aislamiento técnico demostrado. En proyectos sensibles se requieren permisos y aislamiento externos adecuados. Claude y Codex requieren Node.js; Codex puede omitir el hook hasta que la persona lo revise y confíe en él, y su guard cubre Bash directo, no otras herramientas de lectura.
- **Contexto y memoria (B19, B42, B54):** al confirmar decisiones relevantes y validar tareas, el planner evalúa conservar contexto central en `docs/project.md`, proponer reglas para `AGENTS.md` o registrar aprendizajes, sin lecturas ni ediciones rutinarias; los cambios de reglas requieren confirmación. `docs/memory.md` se crea solo cuando hace falta y no duplica el contexto central o backlog; el builder recibe solo lo relevante. Para B71 se acordó que el planner seleccione y transmita el contexto mediante el handoff y referencias permitidas; una memoria persistente propia del builder no está aprobada. El contrato quedó validado como diseño en B71, sin acreditar implementación completa. `kit/directives/memory.md` se consulta bajo demanda y establece entradas breves, fechadas y por tema, límite de 6.000 bytes y consolidación revisada por la persona.
- **Regla de arranque:** mientras el builder (B12) no estaba validado, el planner podía escribir archivos del kit a pedido explícito de la persona. Ahora, los cambios del kit se encargan al builder mediante un traspaso, salvo pedido explícito de edición por el planner.
- **Diseño bajo demanda (B52, B60):** el planner consulta referencias de producto y diseño y comunica al builder lo relevante. Para diseños aprobados debe fijar criterios, exigir comparación con evidencia y revisar diferencias antes del cierre; los cambios requieren aprobación. B60 exige transferir explícitamente al builder las comprobaciones visuales y su evidencia. Integración y pautas comprobadas con pruebas deterministas, sin validar conducta en sesión real ni fidelidad visual efectiva. CLI y escritorio nativo no verificados.
- **Uso propio:** este proyecto ya usa el kit instalado para el backlog y el builder (B5, B12 y B18).

## Costos y contexto

Restricción de diseño desde el inicio: el kit no debe disparar el consumo de tokens ni llenar las ventanas de contexto.

- **Modelos y evidencia (B21):** `kit/models.conf` define modelo y esfuerzo por herramienta y rol; el planner decide y el builder ejecuta con un modelo más barato. En Codex los argumentos se comprobaron en aislamiento; falta reinstalar y validar en uso real. En B23, el planner Pi encargó una regla acotada al builder `gpt-6-luna high` y validó su evidencia por inspección: una tarea no demuestra rendimiento sostenido ni comportamiento de Claude.
- **Presupuesto:** cargar poco al inicio y leer lo demás bajo demanda. El builder recibe solo el traspaso y los archivos nombrados, no backlog ni conversación; *Done* se archiva para mantener pequeño el backlog.
- **Compactación (B27):** probar primero los mecanismos existentes de Pi y Claude: registrar decisiones durante el trabajo, enfocar la compactación manual y recuperar solo lo necesario. Comparar costo y pérdida antes de añadir automatización; aún sin validar ahorro.
- **Medir antes de optimizar:** saber cuánto consume cada sesión, sin construir observabilidad compleja (B10 sigue fuera).

Los topes de tamaño, el archivado de *Done* y la declaración de modelos están definidos en `kit/directives/budget.md` y `kit/models.conf` (B17).

## Herramientas (investigado)

- `claude`, `pi` y `codex` están instalados.
- Claude Code: `--agent`, `--agents`, `--append-system-prompt`, `--model`.
- Pi: `--append-system-prompt` (texto o archivo), `--system-prompt`, `--model`, `--skill`, `--tools`, `--thinking`; sin flag de agente; los subagentes van por extensiones (ya está `pi-agent-mode`).
- Codex: sin flag de agente ni de prompt; se configura con `-c clave=valor`, perfiles y `AGENTS.md`.
- **Codex y servidor compartido (B30–B31):** en Codex 0.178.0, los ajustes `-c` del lanzador requieren servidor integrado y producen un aviso. Pruebas aisladas con proveedor y Git simulados demostraron modelos por hilo y guard selectivo, pero no una integración completa con la TUI. `--remote` perdió ajustes; reanudar un hilo con turno previo simulado conservó instrucciones y guard, a costa de un turno real adicional. Sin sesión real ni solución implementada. Fuentes: [código de Codex](https://github.com/openai/codex/blob/rust-v0.178.0/codex-rs/tui/src/daemon_startup.rs) y [referencia CLI](https://learn.chatgpt.com/docs/cli/reference).
- **Prioridad de Codex:** por decisión de la persona se cancelan las tareas pendientes específicas de Codex y se retira Codex del alcance pendiente de B21 y B28; el soporte ya existente permanece en el kit.
- El mínimo lanza la herramienta con el texto del planner añadido al prompt y un modelo elegido. El builder como subagente está integrado y probado en Pi; el mecanismo puede variar entre herramientas.

## Instalación y uso

- Claude y Pi reciben el agente por `--append-system-prompt`; Codex por `-c developer_instructions`. Modelo y razonamiento: `--model`/`--effort` (Claude), `--model`/`--thinking` (Pi), `--model` y `-c model_reasoning_effort` (Codex).
- `models.conf` lleva `<herramienta> <rol> <modelo> <razonamiento>`; `-` o línea ausente usa el valor por defecto de la herramienta para ese campo. El lanzador le dice a cada agente con qué modelo corre, y al planner con cuál corre el builder.
- `kit/install.sh` copia el kit a `~/.flucastr/kit` y enlaza `claude-flucastr`, `codex-flucastr` y `pi-flucastr` en `~/.local/bin` (`FLUCASTR_HOME` y `FLUCASTR_BIN` cambian los destinos). Reinstalar reemplaza el kit completo, `models.conf` incluido: se edita en `kit/models.conf` del repo y se reinstala.
- `claude-flucastr` o `pi-flucastr` abre el planner en el proyecto actual. `claude-flucastr builder <ID>` abre el builder para el traspaso `<ID>`.
- El lanzador sustituye `{{KIT}}` en el agente por la ruta del kit. Para Claude añade además `--add-dir` con el kit, para que pueda leer las directivas fuera del proyecto.

## Decisiones

- **Comandos:** `claude-flucastr`, `codex-flucastr`, `pi-flucastr`. Cada uno es un envoltorio delgado sobre un núcleo compartido.
- **Alcance inicial histórico:** empezar solo con el planner y añadir builder, verificación y memoria cuando hicieran falta. El kit actual incluye builder, validación por tarea y memoria opcional.
- **Lenguaje:** shell mínimo (bash), sin dependencias ni paso de instalación. Los agentes son archivos Markdown. Pasar a otro lenguaje solo si un script crece demasiado.
- **Reinicio histórico:** se borró el contenido del repo v2; el historial lo conserva.

## Pendiente

- La segunda evolución del kit se cerró el 24-12-2026 (Must y Should vacíos; detalle y límites en «Cierre de la evolución» de `docs/workflow.md`). Siguen `Could` (B67, B41) y lo abierto sin tarea que lista ese mapa.
- **Experimento local de eventos (B50):** solo Pi y este equipo; código experimental en `kit/`, desactivado por defecto. Activación explícita; eventos en `~/.flucastr/dev-events/`, privados, máximo 1 MB y 14 días, con limpieza al usar el registro. Categorías predefinidas sin texto libre, conversaciones, prompts, respuestas, rutas ni nombres de archivos; sin envío externo. Pi puede ofrecer señales técnicas de sesión y finalización de herramientas; el planner puede proponer anotaciones interpretativas, sin garantía de detección. No asumir que el planner observa eventos internos de un builder separado. Validado con datos ficticios y pruebas deterministas, sin sesión Pi real ni activación; se habilita para el planner Pi con `FLUCASTR_DEV_EVENTS=1`. La anotación de confirmación repetida requiere aceptación explícita; los errores técnicos no identifican causa ni reintento. Límite aceptado para este experimento local: comprobar permisos y symlinks detectables, pero no se garantiza protección ante sustitución concurrente de rutas ni frente a procesos con los mismos permisos del usuario. No borrar bloqueos obsoletos automáticamente; detener e informar.
