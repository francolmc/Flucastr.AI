# Flucastr.AI

Flucastr es un harness que se lanza desde la terminal y abre Claude Code, Codex o Pi ya configurado con los agentes del proyecto. Un **planner** lleva el backlog, entiende lo que pides y propone tareas; un **builder** ejecuta cada encargo dentro de sus áreas autorizadas y devuelve un informe; lo que salga de ellas se detiene al validar. El objetivo es trabajo comprobado, con límites explícitos.

Este repositorio es el kit y también el control de su propio desarrollo. Detalle y decisiones: [docs/project.md](docs/project.md). Mapa del diseño: [docs/workflow.md](docs/workflow.md).

## Piezas

- **Planner:** la conversación principal. Mantiene el backlog, escribe los encargos y valida los resultados.
- **Builder:** agente que ejecuta un solo encargo y escribe su informe.
- **Backlog:** `BACKLOG.md` en la raíz de tu proyecto, con secciones `Must`, `Should`, `Could`, `Won't` y `Done` ([reglas](kit/directives/backlog.md)).
- **Encargos e informes:** `docs/handoffs/<ID>.md` y `docs/handoffs/<ID>.report.md`. Son temporales y no se versionan.
- **Fichas de tarea:** `docs/tasks/<ID>.md`, solo cuando una tarea necesita contexto propio.

Las reglas de cada rol están en [kit/agents/](kit/agents/) y [kit/directives/](kit/directives/).

## Requisitos

- bash, git y Node.js. El CI usa Node.js 24; la versión mínima no está comprobada.
- Claude Code, Codex o Pi. Con Pi hace falta pi-subagents para que el planner lance el builder.
- Linux o WSL. macOS y Windows no están verificados: los scripts usan `sed` de GNU.

## Instalación

```bash
git clone https://github.com/francolmc/Flucastr.AI.git
cd Flucastr.AI
kit/install.sh
```

El instalador copia el kit a `~/.flucastr/kit` y enlaza `claude-flucastr`, `codex-flucastr` y `pi-flucastr` en `~/.local/bin`. Asegúrate de que `~/.local/bin` esté en tu `PATH`.

- `FLUCASTR_HOME` cambia la carpeta donde se copia el kit (por defecto `~/.flucastr`).
- `FLUCASTR_BIN` cambia la carpeta de los enlaces (por defecto `~/.local/bin`).
- Con Pi, el instalador deja el agente `flucastr-builder` en `$PI_CODING_AGENT_DIR/agents` (por defecto `~/.pi/agent/agents`).
- Reinstalar reemplaza el kit completo, incluido [kit/models.conf](kit/models.conf). Edita en el repositorio y vuelve a instalar.

## Uso diario

1. Entra en la carpeta de tu proyecto: un repositorio Git o una carpeta que contiene varios.
2. Lanza el planner con `claude-flucastr`, `codex-flucastr` o `pi-flucastr`, sin más argumentos. `planner` no es un argumento válido.
3. Describe lo que quieres. Si falta `BACKLOG.md`, el planner lo dice y ofrece crearlo desde la plantilla.
4. El planner propone tareas. Apruébalas una vez: alcance, comprobación, repositorio y rama base. Después sigue hasta validar, sin preguntar en cada etapa.
5. Haz el commit, el push, el PR y el merge tú. Los agentes no hacen ninguno de los cuatro, ni despliegan.

Otras formas de uso:

- `claude-flucastr builder <ID>` (o `codex-flucastr`, `pi-flucastr`) abre el builder de un encargo a mano.
- **Modo directo:** «toma <ID> en modo directo» es tu aprobación de esa tarea. El planner decide las elecciones técnicas y de redacción sin preguntarte, pero sigue parando en lo arriesgado. Queda anotado con la línea `Direct mode: on` en `docs/tasks/<ID>.md` hasta que pidas «desactiva el modo directo» o se cierre la tarea.
- Claude Code arranca sin la lista de skills, artifacts ni conectores (tampoco los MCP del proyecto). Escribir `/…` a mano funciona; `FLUCASTR_FULL=1` lo recupera todo.
- Modelo y esfuerzo por herramienta y rol están en [kit/models.conf](kit/models.conf); `-` usa el valor por defecto de la herramienta.

Comandos de apoyo, en `~/.flucastr/kit/bin/` y sin enlazar en el `PATH`. El planner los usa; tú puedes ejecutarlos:

- `flucastr-state`: estado de Git. El planner lo lee al arrancar.
- `flucastr-doctor [--docs] [carpeta]`: diagnóstico de solo lectura de los archivos de control.
- `flucastr-usage [--since fecha] [carpeta]`: tokens y costo estimado por tarea y por sesión, aceptadas al primer intento y causas de rechazo.
- `flucastr-handoff close <TASK>`: borra encargos e informes de una tarea cerrada y su ficha, si ya está guardada en git.

## Cómo funciona

Cada tarea aprobada pasa por estas etapas:

1. **Entender y acordar.** El planner confirma alcance y decisiones necesarias ([planner](kit/directives/planner.md)).
2. **Repositorio, base y rama.** Antes del primer cambio, confirma el repositorio y la base, y crea una rama `feature/`, `fix/` o `chore/` con `git switch -c`.
3. **Encargo.** Escribe `docs/handoffs/<ID>.md`, de menos de 3 KB (`prepare` avisa desde 3.000 bytes): objetivo, áreas que se pueden tocar, escenarios Given/When/Then, comprobaciones y notas ([formato](kit/directives/handoff.md)). Si falta información, investígala antes en `docs/research/<ID>.md`, con la [plantilla](kit/templates/research.md).
4. **Builder.** Lee el encargo, cambia sus áreas, ejecuta los escenarios y escribe `docs/handoffs/<ID>.report.md` con una sección `Existing` obligatoria.
5. **Validación.** El planner usa `flucastr-handoff prepare`, `collect` y `accept`. `flucastr-scope` comprueba por Git que los cambios caen en las áreas; la comprobación queda congelada antes de construir. Un cambio fuera de las áreas no se impide al escribirse: `accept` se detiene hasta que el planner lo conserve con un motivo o el builder lo deshaga. Un informe `completed` es lo que declara el builder, no una validación.
6. **Cierre.** La tarea pasa a `Done` con `[x]`, su resultado y sus límites. Después, `flucastr-handoff close <TASK>` borra sus encargos e informes.

Si algo falla, el planner sigue mientras cada intento tenga una causa nueva. Si la misma causa vuelve a fallar tras un arreglo real, marca la tarea como bloqueada, termina lo independiente y dice qué falta ([autonomía](kit/directives/autonomy.md)). Una subtarea tiene tres intentos: el builder, un builder de reintento y el propio planner, que termina lo que falta o la divide. Si eso también falla, se detiene, explica qué pasó y propone qué hacer.

Con una tarea ya aprobada, el planner se detiene a preguntarte ante algo destructivo o irreversible, secretos, seguridad o dinero, efectos fuera del proyecto, un cambio de lo que pediste, un problema sin más hipótesis que probar o una subtarea que agotó sus tres intentos. También consulta lo que solo tú puedes aprobar (diferencias visuales, redacción o comportamiento; en modo directo decide las dos últimas) y te pide hacer commit si hay cambios de otra tarea sin guardar.

## Cómo toma las decisiones

Estos diagramas resumen lo que dicen las reglas de [kit/directives/](kit/directives/); no demuestran que un modelo las cumpla siempre.

### El recorrido de una tarea

```mermaid
flowchart TD
    pides["Pides algo"] --> entender["El planner lee el backlog y el contexto"]
    entender --> propone["Propone: resultado, cuándo está terminada,<br/>qué puede bloquearla y primera entrega"]
    propone --> aprueba{"¿La apruebas?"}
    aprueba -->|"con cambios"| propone
    aprueba -->|"sí"| rama["Crea la rama sobre la base confirmada"]
    rama --> pequeno{"¿Es un cambio pequeño?"}
    pequeno -->|"sí"| planner["Lo hace el planner"]
    pequeno -->|"no"| builder["Escribe el encargo y lo construye el builder"]
    planner --> pasa{"¿Pasa la comprobación?"}
    builder --> pasa
    pasa -->|"no"| falla["Cuando algo falla (ver abajo)"]
    pasa -->|"sí"| quedan{"¿Quedan subtareas?"}
    quedan -->|"sí"| pequeno
    quedan -->|"no"| done["Done e informe final"]
    done --> commit["Tú haces commit, push y PR"]
```

Un cambio es pequeño si tiene un solo propósito, toca como mucho 4 archivos y 100 líneas (sin contar pruebas), no afecta datos, dependencias, seguridad, accesos, dinero ni contratos públicos, y tiene una comprobación ejecutable.

### ¿Pregunta o decide?

Con la tarea ya aprobada:

```mermaid
flowchart TD
    duda["Surge una decisión"] --> riesgo{"¿Es destructivo, toca secretos,<br/>seguridad o dinero, o tiene efecto<br/>fuera del proyecto?"}
    riesgo -->|"sí"| detiene["Se detiene y pregunta"]
    riesgo -->|"no"| pedido{"¿Cambiaría lo que pediste<br/>o solo queda adivinar?"}
    pedido -->|"sí"| detiene
    pedido -->|"no"| tipo{"¿Qué tipo de decisión es?"}
    tipo -->|"diferencia visual"| consulta["Te la muestra y pregunta"]
    tipo -->|"redacción o comportamiento"| directo{"¿Modo directo?"}
    directo -->|"no"| consulta
    directo -->|"sí"| anota["Decide y lo anota como Ruling:<br/>decisión, motivo y costo si se equivoca"]
    tipo -->|"técnica y reversible"| anota
```

### Cuando algo falla

```mermaid
flowchart TD
    falla["Falla algo"] --> propio{"¿Es de esta tarea?"}
    propio -->|"no"| aparte["Lo anota y lo propone como tarea aparte"]
    propio -->|"sí"| mala{"¿Está mal la comprobación?"}
    mala -->|"sí"| corrige["La corrige sin exigir menos"]
    mala -->|"no"| causa["Investiga la causa antes de cambiar código"]
    causa --> hipotesis{"¿Queda una hipótesis nueva?"}
    hipotesis -->|"no"| bloqueada["Marca el bloqueo, termina lo independiente<br/>y te dice qué falta"]
    hipotesis -->|"sí"| cupo{"¿Ya falló dos veces<br/>el builder?"}
    cupo -->|"no"| reintenta["Reintenta atacando esa causa"]
    cupo -->|"sí"| propio2["El planner termina lo que falta<br/>o la divide"]
    propio2 -->|"vuelve a fallar"| para["Se detiene, explica y propone<br/>qué hacer"]
```

Tras tres arreglos fallidos deja de parchear y cambia de enfoque.

¿Ves un punto donde podría decidir mejor? [Abre un issue](https://github.com/francolmc/Flucastr.AI/issues).

## Límites

- **No es un sandbox.** Los guards del planner y del builder evitan errores accidentales. No cubren el shell ni todas las formas de acceder a secretos. En proyectos sensibles, usa permisos y aislamiento externos.
- **Los modelos pueden no seguir las instrucciones.** Las pruebas del kit son deterministas y no usan modelo. El comportamiento con modelo real se probó en pocas sesiones; lo no demostrado está en [docs/workflow.md](docs/workflow.md).
- **Codex** omite sus hooks hasta que los apruebas con `/hooks`. En Codex, el builder lanzado a mano no tiene guard de escritura.
- **Lo que sí frena:** para el builder, secretos, `.git`, registros del planner y rutas fuera del proyecto. Al validar, un check fallido, una tercera entrega de una subtarea y cambios de producto sin guardar de otra tarea. Tamaño, número de escenarios y varios repositorios solo avisan.
- **Verificado solo en Linux y WSL.**
- **Lo instalado no se actualiza solo.** Una sesión abierta antes de reinstalar conserva las reglas anteriores.

## Desarrollo del kit

Edita en `kit/`, no en `~/.flucastr/kit`. Antes de un cambio, ejecuta las pruebas:

```bash
for f in kit/tests/*.test.mjs; do node "$f" || exit 1; done
```

Luego reinstala con `kit/install.sh`. Las reglas viven en `kit/`; lo de la raíz (`BACKLOG.md`, `AGENTS.md`, `docs/`) es el control de este proyecto y no se mezcla con el kit.
