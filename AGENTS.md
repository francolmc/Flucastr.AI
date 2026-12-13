# Flucastr.AI

Kit de agentes/skills para Claude Code, Pi y Codex. **Versión 2 en `main`**; backlog en `TODO.md`.

## Cómo funciona (v2)

- Puerta 0 (`planner.md`). Tras Gate 1 el planner resuelve bloqueos y pregunta solo por daño (`core/references/planner/atascos.md`). Solo la persona decide descartar solicitudes; el planner registra su pedido y motivo explícitos en Coverage.
- Backlog: el planner concilia cada parte con evidencia y conserva pendientes; la limpieza conjunta requiere verificación y autorización (`core/references/planner/planning.md`).

Detalle: `docs/como-funciona.md` (pertinente; builder, A#, término, subprocesos y evaluaciones: «Detalle operativo»).

- Aceptación: `node --test tests/acceptance/*.test.mjs`, un archivo por flujo (`builder-contract`, `kit-run`, `uso`, `structure`).
- `verify`: `./verify`; `--cambios`; `--sin-cache` no reutiliza pasos. Detalle: `README.md` («Verificación»). Remoto: `VERIFY_TARGET=<url> ./verify`, solo lectura salvo `VERIFY_PERMITIR_ESCRITURA=1`. `TMPDIR` bajo Git puede fallar paso 13; usar `TMPDIR=/tmp`. Paso 13: `tests/kit-run/`. 5d aislada: `node --test tests/verify/aislamiento-5d.test.mjs`.
- `./verify` resume; en rojo, la cola del paso fallido. Detalle: `pruebas/.temporales/verify.log` (leer cola o filtrar). Pasa en sandbox Claude Code y Codex; si rechaza un comando: `fuera_sandbox` y pendiente en `state.json`.
- Rama base: `main`; la persona usuaria la libera a mano.
- Ritmo: plan ≤ 8 KB, 3 tramos (salvo `Excepción de tamaño:`), corto (`format: 2`), una revisión final y `./verify` una vez (segundo fallo: pausa). `kit run` lanza codex, claude y pi; solo Codex por defecto hasta R06c.
- Relevo: `kit run` deja `relevo.md`; `encadenar: si` (a pedido) encadena tramos (`docs/kit-run.md`).
- Estructura: agentes en `core/agents/` (`planner`, `builder`), skills en `core/skills/`, plantillas en `templates/`, referencias del planner en `core/references/planner/`, contratos en `core/contracts/` (`tests/contracts/`), lo propio de un stack en `core/recipes/`, adaptadores por herramienta en `adapters/`, modelos, esfuerzo y ventanas en `models.json`.
- Ejecución en `runtime/` (`scripts/kit <subcomando>`), memoria en `memory/` (`lessons.md`: solo planner) y `docs/memoria.md` por proyecto (`kit memoria`), observabilidad en `observability/` (`kit report`); rutas viejas: envoltorios.
- Reconstrucción aislada: `evals/builder/lib/reconstruir.mjs` copia un commit a otro repo; `--limpiar` exige marcador y rechaza enlaces.
- Pi: `scripts/kit piso --herramienta pi`; `docs/investigaciones/piso-pi.md`. Evaluación del planner: `docs/evaluaciones/planner.md` (sin resultados reales).
- Glosario: `docs/glosario.md`; ADR: `docs/decisions/`.
- Traspaso: `changes/<nombre>/plan.md`; `decisions.md`; `state.json` y `handoff.md` (≤ 15 líneas) del harness; con `tickets/`, el builder lee solo su ticket y `kit run` pone `done` solo tras APPROVED; cerrados en `changes/done/`. `kit close` con DONE marca solo los pasos `TODO:` del tramo indicado; sin tramos no requiere `--segment`.
- Permisos: en `guardrails/`; ver `docs/guide.md`. El hook de Claude solo bloquea texto si toda la línea es inerte. Sandbox Docker: exclusión opt-in.

## Invariantes

- `core/agents/` y `core/skills/` no nombran herramientas de un stack: los proyectos declaran sus comandos en su `AGENTS.md`.
- Instrucciones operativas de agentes/skills en inglés; documentación en español; opciones nuevas en inglés, sin alias; agentes responden en idioma de conversación. Protocolo del builder en inglés ASCII (`done`, `blocked`); mensajes de comandos en español.
- Tamaños (piso tras compactar): `planner.md` ≤ 8192 bytes; `plan-change/SKILL.md` ≤ 6144 y `template.md` ≤ 3072; `builder.md` + `execute-plan/SKILL.md` ≤ 5120 y ≤ 15 reglas; este archivo ≤ 6144 (`tests/context-size/`). Detalle en referencias o `docs/`.
- Contrato del builder: límites y retorno en `builder.md` (`kit run` lo antepone al prompt); procedimiento en `execute-plan`. No repitas una regla en el otro archivo.
- Hay pruebas que exigen frases literales (`tools/verify/`, `tests/builder-contract.mjs`, `tests/continuity/`): al mover una frase, mueve su comprobación sin debilitarla.
- `spawnSync`, `execFileSync` y `execSync` no usan stdin como pipe: usa `tools/spawn/sync-seguro.mjs` o `stdio` `ignore`/`inherit` (paso 19 de `./verify`).
- Un script nuevo que cree temporales los limpia también al fallar (`tests/temporales/estatico.test.mjs`, paso 24).
- Antes de pedir aprobación de un plan: `node scripts/review-plan.mjs <plan>`. Con `prueba-primero: 1`, los A# con `node --test` exigen evidencia declarada de fallo previo; excepción: «suite general sin pruebas nuevas o modificadas».
- Skills: `core/skills/*/SKILL.md`, `name` igual a carpeta; auxiliares en `scripts/` o `references/`.

## Reglas

- Los agentes no hacen commit, push, PR, merge ni despliegue: lo hace la persona usuaria.
- No se leen `.env`, llaves ni credenciales (`.env.example` sí).
- Git permitido a los agentes: crear la rama del cambio con `git switch -c <prefijo>/<nombre>` (`feature/`, `fix/`, `chore/`, `docs/`).
- En Pi los subagentes no heredan skills: declarar cada skill usada en su frontmatter (`skills:`) y `inheritProjectContext: true` para el contexto del proyecto.
- En un proyecto instalado con `--project`, Claude Code bloquea con reglas deny `git commit`, `git push`, `git merge`, `gh pr create`, `gh pr merge`, `git -C … commit`, `git -c … commit`, `git … push`, `bash -c`, `sh -c`, `zsh -c` y leer `.env`. Codex (experimental) bloquea por prefijo lo mismo, salvo leer `.env` (ver «Límites de las reglas deny»); bloquea también `git -C` y `git -c` aunque no sean commit: ejecuta Git con el repo como directorio de trabajo del comando (workdir), no con esas opciones. Si se bloquea una de esas acciones, no la saltes: lo hace la persona usuaria. El agente tampoco puede usar `bash -c` (intencional).

## Límites de las reglas deny

Las deny: barrera, no frontera. Cobertura y límites para Claude Code, Codex y Pi: `docs/reglas-deny.md`.

v1 sigue en `old/v1/` (tag `kit-v1`; no se ejecuta); borrar `old/` requiere uso en 2 o 3 proyectos y decisión de la persona. No leer `old/v1/registro/` ni borrar/mover `pruebas/.temporales/` sin pedido explícito.
