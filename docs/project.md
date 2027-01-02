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
- **Autonomía (`kit/directives/autonomy.md`):** la persona aprueba la tarea una vez y el planner sigue hasta validarla, sin debilitar comprobaciones; solo se detiene ante lo que protege algo: la comprobación, datos, dinero, secretos, algo irreversible o fuera del proyecto, o cambiar lo pedido. Anota sus decisiones como `Ruling` y puede hacer cambios pequeños sin builder (hasta 100 líneas en 4 archivos). En modo directo («toma <ID> en modo directo», `Direct mode: on` en la ficha) la frase es la aprobación. Un fallo ajeno se anota y no se persigue.
- **Reglas con identificador (B143):** cada línea de regla lleva `§letra+número`, listado en `kit/tests/rules.json`; las pruebas detectan líneas borradas, no frases literales. El archivo del agente es un índice y el arranque del planner tiene un solo tope (19.700 bytes, `budget.md`).
- **Builder y traspaso:** construye lo encargado y devuelve un informe corto, por archivos (`kit/directives/handoff.md`). El encargo apunta a menos de 3.000 bytes y hasta 3 escenarios de un resultado; pasarse, o tocar dos repositorios, solo avisa (B171.3). El reintento lee el informe anterior. No puede decir `completed` con un escenario fallido.
- **Invocación:** Pi lanza el builder como subagente (`flucastr-builder`, el instalador actualiza el suyo si nadie lo editó y no sobrescribe uno ajeno); también existen `<herramienta>-flucastr builder <ID>`. El planner comunica el modelo configurado. Un builder a la vez.
- **Validación por tarea:** `flucastr-scope` compara por git lo cambiado con Areas y corre al aceptar el `## Check` y `Tests:`, congelados antes de construir; un reintento conserva el verde de `Tests:` del intento sin aceptar (B182). Un cambio ordinario fuera de Areas se acepta con `accept <ID> '<motivo>'` (B171.1); secretos y encargos no. Tres intentos: builder, reintento y planner; `prepare` rechaza el tercer encargo de una subtarea (B171.4). También rechaza otra tarea con código sin commit, un ID no abierto, un encargo sin `## Check` válido y Areas cambiadas tras prepararlo: los corrige el planner. Primero, pruebas sin modelo.
- **Calidad de cambios grandes:** el planner revisa recorrido, entorno, riesgos y validaciones proporcionales antes del cierre; la cobertura es una señal, sin porcentaje universal.
- **Consulta de salud:** a pedido (`kit/directives/health.md`). `flucastr-doctor` (solo lectura) imprime qué hacer con cada hallazgo, leído de `kit/directives/doctor.md` (B140): el planner contrasta documentos y código, pide una sola aprobación y aplica. No crea respaldos por defecto.
- **Documentos al día (`kit/directives/documents.md`):** al cerrar cada tarea, `flucastr-doctor --docs` señala problemas y el planner juzga el contenido. Backlog, fichas y hechos de este archivo se actualizan solos; `README.md`, `AGENTS.md` y los declarados con `Docs:` se proponen. Fichas y contexto se reescriben sin acumular; `flucastr-state` avisa si una ficha pasa de 6.000 bytes o este archivo de 12.000 (B169.5). `close` borra encargos, informes y la ficha guardada en git.
- **Triage (B110, `kit/directives/triage.md`):** antes de pedir la aprobación de una tarea, o de su primer encargo, el planner dice qué se podrá probar, cuándo está terminada (datos de prueba o uso real), qué puede impedir cerrarla y la primera entrega; lo que bloquee solo una parte va en tarea aparte. Es una instrucción: no hay control que la obligue.
- **Entrega de turno (B102, B111, B141):** cada respuesta del planner termina en `✅`, `❓` o `⏳`; el kit insiste una vez, también ante builder sin revisar, `⏳` en falso (salvo Codex) o `✅` con tarea empezada. `harness-check.mjs` lo verifica con modelo simulado. Lo que deba valer con cualquier modelo se comprueba con código.
- **Frenos entre tareas (B157):** rama y encargo se rechazan solo por código sin commit, nunca por fichas. Empezada = subtarea `[x]` sin `Parked:`, y solo frena el `✅` (B141). Los registros no necesitan rama.
- **Protecciones:** guards del planner y del builder (Pi, Claude, Codex; el del builder solo archivos: permite escribir en el proyecto y niega fuera de él, `.git`, secretos y registros del planner, B171.2) contra errores accidentales, con pruebas deterministas y sesiones reales (B139, B149). En Codex el del builder actúa solo como subagente del planner, lanzado con `agent_type` `flucastr-builder` (B149). **No son un sandbox**: no cubren el shell ni todas las formas de acceder a secretos. Codex omite sin aviso los hooks hasta que la persona los aprueba con `/hooks`. En proyectos sensibles se requieren permisos y aislamiento externos.
- **Contexto y memoria:** el contexto central va en `docs/project.md`; las reglas, en `AGENTS.md` con confirmación; `docs/memory.md` solo cuando hace falta (entradas breves y fechadas, máximo 6.000 bytes, `kit/directives/memory.md`). El builder recibe lo relevante por el handoff; no tiene memoria propia aprobada.
- **Decidir antes de delegar (B144):** lo que solo aprueba la persona (p. ej. visual) se compara una vez y se consulta antes de cambiar el producto, también en un cambio pequeño del planner (B154); cada subtarea es un resultado con una comprobación; con diferencias pendientes no hay `pass`.
- **Consumo y auditoría (B113, B172):** `bin/flucastr-usage [--since fecha] [carpeta]` muestra tokens, costo estimado (`kit/prices.conf`), estado por tarea, promedio por sesión y últimas 10, aceptadas al primer intento, rechazos y costo por tarea aceptada. Los intentos salen de `~/.flucastr/audit/` (sin textos ni rutas; solo escribe el kit instalado). `flucastr-handoff prepare|collect|accept <ID>` junta los pasos de un encargo.
- **Modelo del builder (B114–B115):** `bin/flucastr` entrega lo de `kit/models.conf`: en Claude Code con un agente `flucastr-builder` (`--agents`); en Codex con `model` y `reasoning_effort` de `spawn_agent` (sin ellos hereda los del planner); en Pi con `modelo:nivel`. En Codex y Pi depende de que el planner siga la instrucción. Tras un fallo comprobado de una subtarea (comprobación, cambios fuera de Areas o informe `blocked`), `prepare` lo avisa y el planner usa la fila `retry` de `models.conf` (B125).
- **Restos de la v2 (B116):** `kit/install.sh` borra, según `~/.flucastr-ai/manifiesto.txt`, los enlaces, agentes y comandos que la v2 instaló y nadie editó. No toca `~/.flucastr-ai`, la compactación de Pi ni ajustes dentro de proyectos.
- **Cambios del kit:** el planner piensa la solución y la encarga al builder (`kit/directives/delegating.md`), salvo pedido explícito o un cambio pequeño.
- **Diseño bajo demanda:** con una referencia aprobada, el builder no compara; el planner pone una captura de cada pantalla cambiada junto a la referencia y decide la persona (B169.4, 1-1-2027). Sin validar en sesión real; CLI y escritorio nativo sin verificar.

## Costos y contexto

El kit no debe disparar el consumo de tokens ni llenar las ventanas de contexto. Cargar poco al inicio y leer lo demás bajo demanda; el builder recibe solo el traspaso y los archivos nombrados. Modelos y esfuerzo por herramienta y rol en `kit/models.conf` (el planner decide con un modelo mayor, el builder ejecuta con uno más barato); topes y archivado de *Done* en `kit/directives/budget.md`. El costo importa (26-12-2026): se mide por tarea aceptada (B123).

**Compactación y relevo (B173):** planner, 60 % o el tope de `models.conf`, guardando antes el estado; builder, 70 % o 100.000 tokens, con informe `handover` que no cuenta como fallo. Codex solo avisa.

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

- Qué debe ser la 1.0 y las decisiones tomadas: [`definition.md`](definition.md). Lo que sigue está en `BACKLOG.md`; lo no demostrado, en `docs/workflow.md`.
