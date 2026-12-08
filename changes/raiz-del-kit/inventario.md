# Inventario y reproducción (2026-12-08, `main` en 7515b33)

## Inventario

### Ruta relativa sin raíz (falla fuera del kit)

| Archivo (líneas) | Invoca |
|---|---|
| `core/skills/execute-plan/SKILL.md` (20, 25, 29) | kit-nota, kit-verificado |
| `core/skills/execute-plan/references/detalle.md` (5, 64) | kit-nota |
| `core/skills/doctor/SKILL.md` (12, 16) | `scripts/kit doctor` |
| `core/skills/plan-change/references/cobertura.md` (42) | review-plan |
| `core/references/planner/planning.md` (20) | kit-await |
| `core/references/planner/codex-waits.md` (3, 6, 7, 17, 21) | kit-run, kit-termino-codex, kit-await |
| `core/references/planner/workflow-detail.md` (9) | kit-verificado |
| `core/references/planner/review-extras.md` (9) | kit-verificado |
| `core/references/planner/progress-report.md` (8, 10) | kit-status |
| `core/references/planner/doctor.md` (1) | `scripts/kit doctor` |

### Mensajes de programa que un agente sigue

- `tools/run/preflight.mjs` (253, 255): líneas `Siguiente:` con `node scripts/kit-preflight.mjs`.
- `runtime/kit-run.mjs` (283, 457): mismo patrón y `comando_pendiente`.
- `tools/run/prompts.mjs` (28): línea `Kit root:` ordena la ruta sin comillas.

### Otros

- `core/skills/diagnose/SKILL.md` (13): `<this-skill-folder>` sin comillas.
- Nombres sueltos (`kit` no está en el PATH, solo `kit-run`): `atascos.md` (9), `launch.md` (25), `planning.md` (18, 20), `paused-and-interrupted.md` (39), `progress-report.md` (10).
- Descriptivo, a decidir como excepción de la prueba: `core/contracts/return.md` (18-20, frase fijada en `tests/contracts/antes-de-done.test.mjs`), `verification.md` (20, `./verify` del propio kit), `doctor.md`.
- Ya correctos: `planner.md`, `launch.md` (preflight), `paused-and-interrupted.md` (escalera), `workflow-detail.md` (memoria), hooks y lanzadores generados.
- `templates/` y plantillas de skills: sin invocaciones. Instaladores: no generan invocaciones propias malas; los agentes instalados copian `core/agents/`.

### Frases fijadas en pruebas

`tests/builder-contract.mjs` (413-415), `tests/kit-run/ticket.test.mjs` (30), `tests/kit-run/run.mjs` (352), `tests/escalera/reglas.test.mjs` (68, 72), `tests/contracts/antes-de-done.test.mjs` (12-14, 33).

## Reproducción

Proyecto temporal fuera del kit; copia del kit en una ruta con espacios; `HOME`, `CODEX_HOME` y `PI_CODING_AGENT_DIR` temporales. Control con copia sin espacios para `doctor` y `kit-verificado`.

| Caso | Resultado |
|---|---|
| Comandos literales (`node scripts/…`, `scripts/kit doctor`) | `Cannot find module` / 127; no se escribe `progress.jsonl` |
| `kit-verificado.mjs` (estado, huella, argumento inventado), kit con espacios | exit 0 sin salida (falso «ya verificado»); control: exit 1 |
| `kit-verificado`, `kit-termino-codex`, `kit-doctor` vía enlace simbólico | exit 0 sin salida |
| `kit-run.mjs` y lanzador `kit-run` desde el proyecto, sin `--root` | «no existe el plan» |
| `kit-escalera.mjs` sin `--raiz` | «no existe el plan» (la instrucción sí pasa `--raiz`) |
| `kit doctor` tras instalar desde ruta con espacios | 5 ROTO falsos; control: 0 |
| Línea `Kit root:` seguida sin comillas | `Cannot find module '…/kit'` |
| `kit-nota`, `kit-await`, `kit-status`, `kit-preflight`, `review-plan`, `kit memoria` con ruta completa y comillas | funcionan |

Causas vistas: `scripts/kit-verificado.mjs` (166) compara con `new URL(import.meta.url).pathname` (codifica espacios); las otras guardas comparan `resolve(argv[1])` sin `realpath`; `kit-run.mjs` (116) y `kit-escalera.mjs` (42) usan la raíz del kit como raíz del proyecto. La causa de los ROTO de `doctor` no está diagnosticada.

## Permisos

- Hook de Claude Code (instalado desde ruta con espacios): decisión `normal` para ruta relativa, completa con comillas, `kit` por nombre y `$(cat …/raiz)`. Sin decisión nueva de allow ni deny.
- Deny de Claude y reglas de Codex: son prefijos `git`, `gh`, `bash|sh|zsh -c` y lecturas de secretos; ninguna nombra scripts del kit.
- Falta: control negativo con ruta completa (el hook de la sesión bloqueó el comando que los llevaba como datos; van en un archivo de prueba).

## No comprobado

- Ningún agente real en Claude Code, Codex ni Pi (requiere llamadas a modelos): no se observó qué hace un modelo ante la instrucción.
- El emparejador de permisos propio de Claude Code y el sandbox de Codex con la ruta completa.
- `kit-run` completo desde el proyecto: solo con un `codex` falso y `--root`.
