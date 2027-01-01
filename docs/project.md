# Project: Flucastr.AI v3

El detalle y la evidencia retirados al compactar (B88) están en el historial de git.

## Qué es

Un harness que se lanza desde la terminal y abre una herramienta de agentes (Claude Code, Codex o Pi) ya configurada con los agentes del proyecto.

## Repositorio del proyecto

- `Flucastr.AI` (`.`): repositorio del kit y del control del proyecto; rama base predeterminada `main`, confirmada por la persona.

## Espíritu

Lo mínimo que sirva, sin perder el foco de **fábrica de calidad**: trabajo validado, límites explícitos y mejoras que preserven lo conseguido. El **planner** es el Flucastr principal: maneja el proyecto y mantiene el **backlog**, que es la herramienta y el documento vivo central por ahora.

- **Priorización MoSCoW:** cada tarea es `Must`, `Should`, `Could` o `Won't`.
- **Tareas y subtareas**, sin épicas ni jerarquías grandes.
- **Detalle según cercanía:** lo más próximo o importante se descompone en unidades mínimas; lo lejano queda grueso hasta que se acerca.
- **Documento vivo:** el planner lo actualiza al avanzar; refleja el estado real, no una promesa.
- **Autodesarrollo:** el kit sirve a este y otros proyectos. Orden: directiva → plantilla → agente → script.
- **Kit vs proyecto:** dos clases de archivos que no se mezclan.
  - *Del kit* (agentes, directivas, plantillas, comandos): todo dentro de `kit/`; es lo que se instala y usa en cualquier proyecto.
  - *Del proyecto*: `BACKLOG.md`, `AGENTS.md` y `docs/` en la raíz. En este repo describen el desarrollo del propio kit.
  - Nada en `kit/` puede suponer que `BACKLOG.md` o `docs/` existen donde se lanza.
  - En un workspace hay un único backlog y `docs/handoffs/` en la raíz principal; los miembros y sus funciones se registran solo tras confirmación. El builder se lanza desde la raíz principal y las Areas son rutas relativas a ella.
  - Una rama por tarea y repositorio, creada antes del primer cambio (B142), sin worktrees por ahora. La persona elige repo y base y hace commit y merge. Protocolo en `kit/directives/planner.md`; el paralelismo queda para B14.
- **Idioma:** nombres de archivos y lógica del kit en inglés; contenido para la persona en su idioma (aquí, español).

## Agentes del kit

Dos agentes con rol acotado, con skills de apoyo (`kit/skills/`, hoy la referencia de diseño).

- **Planner:** dueño del backlog, en unidades mínimas; explora y entiende antes de delegar.
- **Autonomía (B90–B93, `kit/directives/autonomy.md`):** la persona aprueba la tarea una vez y el planner sigue hasta validarla; corrige una comprobación mal hecha sin debilitarla y sigue mientras cada intento tenga una causa nueva (B158.4; el método para bugs está en `debugging.md`); una regla solo detiene si se puede nombrar qué protege, y la revisión de mutaciones solo informa (B158.3), anota sus decisiones como `Ruling` y solo pregunta ante algo destructivo o irreversible, secretos, seguridad o dinero, efectos fuera del proyecto, o si habría que cambiar lo pedido. Dentro de una tarea aprobada puede hacer cambios pequeños sin builder (hasta 100 líneas en 4 archivos, B160). En modo directo (B166, «toma <ID> en modo directo») la frase es la aprobación; queda como `Direct mode: on` en la ficha y `flucastr-state` lo avisa al arrancar; no pregunta por la rama si la base está documentada. Una subtarea hecha sin aceptar solo se avisa (B169.1), y `restore` devuelve lo que un comando regenera fuera de Areas (B165). Un fallo ajeno a la tarea se anota y no se persigue (B118, `debugging.md`).
- **Reglas con identificador (B143):** cada línea de regla lleva `§letra+número`, listado en `kit/tests/rules.json`; las pruebas detectan líneas borradas, no frases literales. El archivo del agente es un índice y el arranque del planner tiene un solo tope (19.700 bytes, `budget.md`).
- **Builder y traspaso:** construye solo lo encargado y devuelve un informe corto. Se comunican por archivos (`kit/directives/handoff.md`: objetivo, áreas, escenarios Given/When/Then, notas), con menos de 3.000 bytes y como máximo 3 escenarios de un mismo resultado; el reintento puede leer el informe anterior. Un informe no puede decir `completed` con un escenario fallido.
- **Invocación:** Pi lanza el builder como subagente (`flucastr-builder`, el instalador actualiza el suyo si nadie lo editó y no sobrescribe uno ajeno); también existen `<herramienta>-flucastr builder <ID>`. El planner comunica el modelo configurado. Un builder a la vez.
- **Validación por tarea:** entender → ejecutar → validar esa solución concreta. El builder entrega evidencia y el planner confirma. `flucastr-scope` comprueba por git que los cambios caen en Areas (raíz y repos hijos), ejecuta al aceptar el `## Check` del encargo y `Tests:`, congelados antes de construir (B122), rechaza un tercer encargo tras dos sin aceptar de una subtarea (B169.1) y otra tarea con código sin commit (B119). Anotar en `BACKLOG.md`, `AGENTS.md` o `docs/` no rechaza la entrega, y pasar de 8 archivos o 300 líneas solo avisa. `flucastr-quality` avisa de duplicados; la revisión de mutaciones es opcional (B169). Priorizar pruebas deterministas sin modelo ni credenciales; las reales, solo con razón concreta y límites declarados.
- **Calidad de cambios grandes:** el planner revisa recorrido, entorno, riesgos y validaciones proporcionales antes del cierre; la cobertura es una señal, sin porcentaje universal.
- **Consulta de salud:** a pedido (`kit/directives/health.md`). `flucastr-doctor` (solo lectura) imprime qué hacer con cada hallazgo, leído de `kit/directives/doctor.md` (B140): el planner contrasta documentos y código, pide una sola aprobación y aplica. No crea respaldos por defecto.
- **Documentos al día (B107, `kit/directives/documents.md`):** al cerrar cada tarea y a pedido, `flucastr-doctor --docs` señala tamaños, `Done` excedido, fichas abiertas, enlaces y rutas rotos y documentos sin tocar; el planner juzga si el contenido sigue siendo cierto. Backlog, fichas y hechos de `docs/project.md` se actualizan solos; `README.md`, `AGENTS.md` y los declarados con `Docs:` en `AGENTS.md` se proponen. Desde B169.7, `close` borra la ficha cerrada si está guardada en git; ya no se archiva. La ficha es obligatoria, sin pedir aprobación, con subtareas, un segundo handoff o decisiones que conservar (B109). El informe final anota los tropiezos (B130).
- **Triage (B110, `kit/directives/triage.md`):** antes de pedir la aprobación de una tarea, o de su primer encargo, el planner dice qué se podrá probar, cuándo está terminada (datos de prueba o uso real), qué puede impedir cerrarla y la primera entrega; lo que bloquee solo una parte va en tarea aparte. Es una instrucción: no hay control que la obligue.
- **Entrega de turno (B102, B111, B141):** cada respuesta del planner termina en `✅`, `❓` o `⏳`; el kit insiste una vez, también ante builder sin revisar, `⏳` en falso (salvo Codex) o `✅` con tarea empezada. `harness-check.mjs` lo verifica con modelo simulado. Lo que deba valer con cualquier modelo se comprueba con código.
- **Frenos entre tareas (B157):** rama y encargo se rechazan solo por código sin commit, nunca por fichas. Empezada = subtarea `[x]` sin `Parked:`, y solo frena el `✅` (B141). Los registros no necesitan rama.
- **Protecciones:** guards del planner y del builder (Pi, Claude, Codex; el del builder solo archivos) contra errores accidentales, con pruebas deterministas y sesiones reales (B139, B149). En Codex el del builder actúa solo como subagente del planner, lanzado con `agent_type` `flucastr-builder` (B149). **No son un sandbox**: no cubren el shell ni todas las formas de acceder a secretos. Codex omite sin aviso los hooks hasta que la persona los aprueba con `/hooks`. En proyectos sensibles se requieren permisos y aislamiento externos.
- **Contexto y memoria:** el contexto central va en `docs/project.md`; las reglas, en `AGENTS.md` con confirmación; `docs/memory.md` solo cuando hace falta (entradas breves y fechadas, máximo 6.000 bytes, `kit/directives/memory.md`). El builder recibe lo relevante por el handoff; no tiene memoria propia aprobada.
- **Decidir antes de delegar (B144):** lo que solo aprueba la persona (p. ej. visual) se compara una vez y se consulta antes de cambiar el producto, también en un cambio pequeño del planner (B154); cada subtarea es un resultado con una comprobación; con diferencias pendientes no hay `pass`.
- **Partes pequeñas (B120):** un encargo solo usa un ID abierto del backlog y cada subtarea admite 3 (reintentos incluidos); al pasarse, el planner abre lo que falta en subtareas sin preguntar, dentro de lo aprobado. Sustituye el freno de 3 sin validar.
- **Tope por tarea (B117, B158.1):** 16 encargos no aceptados por tarea (subtareas y reintentos; los aceptados no cuentan, B145), guardados en `.git`; borrar encargos o reescribir el enfoque no lo reinicia. Desde 8, el planner cambia de enfoque sin preguntar. En el tope dice qué no se pudo resolver y qué recomienda, sin pedir comandos; `flucastr-handoff extend <tarea>`, en la terminal de la persona, queda por si quiere seguir.
- **Cierre (B121):** los encargos e informes son temporales: `flucastr-handoff close <tarea>` los borra cuando la tarea está en `Done` o `Won't` (nunca se archivan) y archiva las fichas cerradas, sin esperar a que `Done` se desborde; capturas y otros archivos se listan y se quedan.
- **Consumo (B113):** `bin/flucastr-usage [--since fecha] [carpeta]` muestra tokens, costo y estado por tarea (Pi, Claude Code, Codex; estima con `kit/prices.conf`, B123). `bin/flucastr-handoff prepare|collect|accept <ID>` junta los pasos de un encargo; el aviso de sesión larga usa el tope de `models.conf` (`FLUCASTR_CONTEXT_WARN`). Con caché barata no conviene podar ni resumir historial antes.
- **Modelo del builder (B114–B115):** `bin/flucastr` entrega lo de `kit/models.conf`: en Claude Code con un agente `flucastr-builder` (`--agents`); en Codex con `model` y `reasoning_effort` de `spawn_agent` (sin ellos hereda los del planner); en Pi con `modelo:nivel`. En Codex y Pi depende de que el planner siga la instrucción. Tras un fallo comprobado de una subtarea (comprobación, cambios fuera de Areas o informe `blocked`), `prepare` lo avisa y el planner usa la fila `retry` de `models.conf` (B125).
- **Restos de la v2 (B116):** `kit/install.sh` borra, según `~/.flucastr-ai/manifiesto.txt`, los enlaces, agentes y comandos que la v2 instaló y nadie editó. No toca `~/.flucastr-ai`, la compactación de Pi ni ajustes dentro de proyectos.
- **Cambios del kit:** el planner piensa la solución y la encarga al builder (`kit/directives/delegating.md`), salvo pedido explícito o un cambio pequeño.
- **Diseño bajo demanda:** con una referencia aprobada, el builder no compara; el planner pone una captura de cada pantalla cambiada junto a la referencia y decide la persona (B169.4, 1-1-2027). Sin validar en sesión real; CLI y escritorio nativo sin verificar.

## Costos y contexto

El kit no debe disparar el consumo de tokens ni llenar las ventanas de contexto. Cargar poco al inicio y leer lo demás bajo demanda; el builder recibe solo el traspaso y los archivos nombrados. Modelos y esfuerzo por herramienta y rol en `kit/models.conf` (el planner decide con un modelo mayor, el builder ejecuta con uno más barato); topes y archivado de *Done* en `kit/directives/budget.md`. El costo importa (26-12-2026): se mide por tarea aceptada (B123).

## Herramientas

- Claude Code: `--append-system-prompt`, `--model`, `--effort`. Pi: `--append-system-prompt`, `--model`, `--thinking`, subagentes por extensión. Codex: `-c clave=valor` (`developer_instructions`, `model_reasoning_effort`).
- **Codex:** soportado en la lógica común; sus tareas propias se cancelaron (B21, B28). Con modelo real solo lo declarado (B69, B81).

## Instalación y uso

- Al arrancar, el planner recibe el estado de Git cuando no está en orden (`bin/flucastr-state`, B142.2): cambios sin commit, ramas integradas y el paso siguiente. Solo reconoce integraciones con commit de merge y no consulta el remoto.
- `kit/install.sh` copia el kit a `~/.flucastr/kit` y enlaza `claude-flucastr`, `codex-flucastr` y `pi-flucastr` en `~/.local/bin` (`FLUCASTR_HOME` y `FLUCASTR_BIN` cambian los destinos). Reinstalar reemplaza el kit completo: se edita en el repo y se reinstala.
- `claude-flucastr` o `pi-flucastr` abre el planner en el proyecto actual; `… builder <ID>` abre el builder del traspaso. Una sesión abierta antes de reinstalar conserva las reglas viejas.
- En Claude Code arranca sin la lista de skills, sin artifacts ni conectores (tampoco los MCP del proyecto); lo escrito a mano (`/…`) funciona y `FLUCASTR_FULL=1` recupera todo (B136, B148). El planner no lee entera una salida guardada: la busca o lee hasta 200 líneas (B148).
- El lanzador sustituye `{{KIT}}` por la ruta del kit; `-` o línea ausente en `models.conf` usa el valor por defecto de la herramienta.

## Decisiones

- **Comandos:** `claude-flucastr`, `codex-flucastr`, `pi-flucastr`, envoltorios delgados sobre un núcleo compartido.
- **Lenguaje:** shell mínimo (bash) y scripts Node sin dependencias; los agentes son Markdown.
- **Reinicio histórico:** se borró el contenido del repo v2; queda en el tag `kit-v1`.

## Pendiente

- Lo que sigue está en `BACKLOG.md`; lo no demostrado, en `docs/workflow.md`.
- **Experimento local de eventos (B50):** solo Pi y este equipo; desactivado por defecto (`FLUCASTR_DEV_EVENTS=1` para el planner Pi). Eventos en `~/.flucastr/dev-events/`, privados, máximo 1 MB y 14 días, sin texto libre ni envío externo. Límite aceptado: no garantiza protección ante sustitución concurrente de rutas ni frente a procesos con los mismos permisos. No borrar bloqueos obsoletos; detener e informar. Detalle en el archivo.
