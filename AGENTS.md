# Flucastr.AI

Kit de agentes y skills para trabajar con IA en Claude Code, Pi y Codex. Un solo repo (remoto: `francolmc/Flucastr.AI`). **Versión 2 en `main`** (en uso real; pendientes en `TODO.md`).

## Cómo funciona (v2)

- Puerta 0: comprensión, riesgo y capacidad de retomar (`planner.md`); `core/references/planner/atascos.md` acota el parche del planner tras dos rechazos del mismo defecto.

El detalle por tema está en `docs/como-funciona.md`: lee solo la entrada del tema que tocas.

- Aceptación: `node --test tests/acceptance/*.test.mjs` corre un archivo por flujo (`builder-contract`, `kit-run`, `uso`, `structure`).
- `verify`: `./verify`; `--cambios`; `--sin-cache` ejecuta todos los pasos sin reutilizarlos. Qué comprueba, en `README.md` («Verificación»). Modo remoto: `VERIFY_TARGET=<url> ./verify`, solo lectura salvo `VERIFY_PERMITIR_ESCRITURA=1`. Con `TMPDIR` bajo Git puede fallar el paso 13; usar `TMPDIR=/tmp`. Regresión 5d aislada: `node --test tests/verify/aislamiento-5d.test.mjs`.
- Salida de `./verify`: solo un resumen (en rojo, la cola del paso que falló); detalle en `pruebas/.temporales/verify.log`: lee su cola o filtra. Pasa en el sandbox de Claude Code y Codex; si rechaza un comando: `fuera_sandbox` y un pendiente en `state.json`.
- Rama base: `main`. Liberar a `main` lo hace la persona usuaria a mano.
- Ritmo: plan ≤ 8 KB y 3 tramos (salvo `Excepción de tamaño:`), corto por defecto (`format: 2`), una revisión final, `./verify` una vez (segundo fallo: pausa) y `kit run` lanza codex, claude y pi; por defecto solo en Codex hasta R06c.
- Si el builder no termina y puerta por A#: `docs/como-funciona.md` («Detalle operativo»).
- Estructura: agentes en `core/agents/` (`planner`, `builder`), skills en `core/skills/`, plantillas en `templates/`, referencias del planner en `core/references/planner/`, contratos en `core/contracts/` (`tests/contracts/`), lo propio de un stack en `core/recipes/`, adaptadores por herramienta en `adapters/`, modelos, esfuerzo y ventanas en `models.json`.
- Ejecución en `runtime/` (`scripts/kit <subcomando>`), memoria en `memory/` (`lessons.md`: solo planner), observabilidad en `observability/` (`kit report`); rutas viejas: envoltorios.
- Reconstrucción aislada: `evals/builder/lib/reconstruir.mjs` copia un commit en un repo independiente; `--limpiar` exige marcador y rechaza enlaces en la ruta.
- Pi: `scripts/kit piso --herramienta pi`; `docs/investigaciones/piso-pi.md`.
- Glosario: `docs/glosario.md`; ADR: `docs/decisions/`.
- Traspaso: `changes/<nombre>/plan.md`; `decisions.md`; `state.json` y `handoff.md` (≤ 15 líneas) del harness; con `tickets/`, el builder lee solo su ticket; cerrados en `changes/done/`. `kit close` con DONE marca solo los pasos `TODO:` del tramo indicado; sin tramos no requiere `--segment`.
- Permisos: lógica en `guardrails/`. El hook de Claude solo bloquea texto si toda la línea es inerte. Sandbox Docker: exclusión opt-in.
- Término, captura de subprocesos y evaluaciones: `docs/como-funciona.md` («Detalle operativo»).

## Invariantes

- `core/agents/` y `core/skills/` no nombran herramientas de un stack: los proyectos declaran sus comandos en su `AGENTS.md`.
- Instrucciones operativas de agentes y skills en inglés; documentación en español; comandos con opciones en español y alias en inglés; los agentes responden en el idioma de la conversación. Protocolo del builder en inglés ASCII (`done`, `blocked`); mensajes de comandos en español.
- Tamaños (piso tras compactar): `planner.md` ≤ 8192 bytes, `plan-change/SKILL.md` ≤ 6144 y su `template.md` ≤ 3072, `builder.md` más `execute-plan/SKILL.md` ≤ 5120 con ≤ 15 reglas, este archivo ≤ 6144 (`tests/context-size/`). El detalle va a referencias o `docs/`.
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
- En Pi los subagentes no heredan skills: toda skill que use un subagente se declara en su frontmatter (`skills:`), y `inheritProjectContext: true` para el contexto del proyecto.
- En un proyecto instalado con `--project`, Claude Code bloquea con reglas deny `git commit`, `git push`, `git merge`, `gh pr create`, `gh pr merge`, `git -C … commit`, `git -c … commit`, `git … push`, `bash -c`, `sh -c`, `zsh -c` y leer `.env`. Codex (experimental) bloquea por prefijo lo mismo, salvo leer `.env` (ver «Límites de las reglas deny»); bloquea también `git -C` y `git -c` aunque no sean commit: ejecuta Git con el repo como directorio de trabajo del comando (workdir), no con esas opciones. Si una de esas acciones se bloquea, es la regla: no la saltes; lo hace la persona usuaria. El agente tampoco puede usar `bash -c` (intencional).

## Límites de las reglas deny

Las deny: barrera, no frontera. Cobertura y límites para Claude Code, Codex y Pi: `docs/reglas-deny.md`.

v1 sigue en `old/v1/` (tag `kit-v1`; no se ejecuta); borrar `old/` requiere uso en 2 o 3 proyectos y decisión de la persona. No leer `old/v1/registro/` ni borrar/mover `pruebas/.temporales/` sin pedido explícito.
