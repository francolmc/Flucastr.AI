---
status: done
format: 2
branch: feature/P08a-adapters-claude-code
base: main
repos: [.]
executor: builder
segment: 3
continuity: continuous
type: code
---
# P08a — Adaptador Claude Code

## Goal
Lanzamiento predecible del builder en Claude Code: tope de turnos, hook `SubagentStop` de P01 instalado con `--project` y modos documentados.

## Exploration
- P01 aporta `core/contracts/termination.md`, `scripts/kit-await.mjs`, `adapters/claude-code/subagent-stop-hook.mjs` y su instalador. Su `evidencia-real.md` está vacía: la continuidad real en ambos modos es **no verificada** (D-02).
- Documentación oficial (https://code.claude.com/docs/en/sub-agents, /env-vars): `CLAUDE_CODE_FORK_SUBAGENT=0` apaga el modo fork «to let Claude wait for a subagent»; no dice que fuerce primer plano. Al llegar a `maxTurns` la salida se marca parcial (v2.1.246+; local 2.1.332); no dice si dispara `SubagentStop`.
- `install.sh` no invoca el instalador de `SubagentStop` ni el de progreso.
- Por lectura: `subagent-stop-install.mjs` compara `URL.pathname`; con espacios en la ruta del kit saldría 0 sin hacer nada.
- `tools/verify/workflow-contract.sh` exige `timeoutMs` en la salida de Claude. `./verify` no corre `tests/subagent-stop/`.
- Fuera de alcance: el hook usa `process.cwd()`, no `entrada.cwd` (efecto no verificado).
- Línea base (compaction, subagent-stop, frontmatter): 100 pasan, 32 s, WSL2.

## Evaluation
Sin variables: `kit-await` retiene al planner hasta el registro. Riesgo: si `maxTurns` no dispara el hook, seguiría `EN_CURSO` (A6).

## Decisions already taken
- D-01, D-02, D-03, D-04
- Executor: builder, por solicitud expresa; plan completo, sin credenciales ni despliegue.

## Validation
D-02 y D-03. A4–A6 son nuevos: se aprueban en la Puerta 1.

## Scope
- `adapters/claude-code/` (`agent-header.mjs` e `install-termination-hook.sh` nuevos; `subagent-stop-install.mjs`), `adapters/shared/markdown-agent.mjs`.
- `install.sh`, `tools/uninstall/project.sh`, `tools/uninstall/global.sh`.
- `tools/verify/workflow-contract.sh`: solo el bloque 8e; la exigencia de `timeoutMs` pasa a Pi y se agrega la de `maxTurns` en Claude, sin debilitar lo demás.
- `tests/compaction/claude-max-turns.test.mjs` y `claude-termination-hook.test.mjs` (nuevos; limpian temporales, sin pipe en stdin).
- `docs/kit-run.md`, `docs/guide.md`, `changes/P08a-adapters-claude-code/`.
- Excluido: `core/`, `models.json`, `old/`, `changes/done/`, `pruebas/.temporales/` a mano.

## Verification
`node --test tests/compaction/*.test.mjs tests/subagent-stop/*.test.mjs tests/context-size/*.test.mjs && ./verify` — exit 0.

## Stop conditions
Una prueba existente fuera de *Scope* necesita cambiar.

## Steps
Revisión: fin de historia

### Segment 1 — Story: lanzamiento predecible en Claude Code
Files: `adapters/claude-code/agent-header.mjs`, `adapters/shared/markdown-agent.mjs`, `tools/verify/workflow-contract.sh`
WHEN se genera el builder para Claude Code THEN trae el tope y no `timeoutMs` (A2)
Acceptance:
- A2: Claude `builder` con `maxTurns: 150`, sin `timeoutMs`; `planner` sin `maxTurns`; Pi conserva `timeoutMs: 3600000` sin `maxTurns`; check `node scripts/resolver.mjs agente-claude core/agents/builder.md | rg -n "maxTurns"`; expect `maxTurns: 150`.
TODO:
- [x] Crear `adapters/claude-code/agent-header.mjs`: quita `timeoutMs`; agrega `maxTurns: 150` solo a `builder` (A2). Check: `node --check adapters/claude-code/agent-header.mjs`; expect exit 0.
- [x] Aplicarlo en `adapters/shared/markdown-agent.mjs` solo para `claude-code` (A2). Check: comando de A2; expect una línea.
- [x] Crear `tests/compaction/claude-max-turns.test.mjs` con los cuatro casos de A2 (A2). Check: `node --test tests/compaction/claude-max-turns.test.mjs`; expect exit 0.
- [x] Ajustar 8e en `tools/verify/workflow-contract.sh` según *Scope* (A2). Check: `rg -n "maxTurns|timeoutMs" tools/verify/workflow-contract.sh`; expect `agente-claude` y `agente-pi`.
Segment verification: `node --test tests/compaction/claude-max-turns.test.mjs tests/context-size/frontmatter.test.mjs` — level 1; exit 0; covers A2.

### Segment 2 — Story: lanzamiento predecible en Claude Code
Files: `install.sh`, `adapters/claude-code/install-termination-hook.sh`, `adapters/claude-code/subagent-stop-install.mjs`
WHEN se instala con `--project` THEN queda el hook `SubagentStop` junto a los demás (A1)
Acceptance:
- A1: `--dry-run` lista `SubagentStop` sin escribir; la instalación real conserva hooks de progreso, permisos, compactación, `SubagentStop` ajenos y `env` previo; no agrega `CLAUDE_CODE_FORK_SUBAGENT`; reinstalar no duplica; sirve con espacios en la ruta; check `node --test tests/compaction/*.test.mjs`; expect exit 0.
TODO:
- [x] Usar `fileURLToPath` en la detección CLI de `adapters/claude-code/subagent-stop-install.mjs` (A1). Check: copia en carpeta con espacio, orden `comprobar`; expect `ausente`.
- [x] Crear `install-termination-hook.sh` con `instalar_hook_termino_claude`: simulación nombra `SubagentStop`; fallo avisa y sigue; registra una vez `hook-termino` con extra `claude` (A1). Check: `bash -n adapters/claude-code/install-termination-hook.sh`; expect exit 0.
- [x] En `./install.sh`, cargarlo, llamarlo tras los permisos y conservar líneas `hook-termino` al reinstalar (A1). Check: `rg -c "hook_termino|hook-termino" ./install.sh`; expect ≥ 3.
- [x] Crear `tests/compaction/claude-termination-hook.test.mjs` con HOME y proyecto temporales, casos de A1 (A1). Check: `node --test tests/compaction/claude-termination-hook.test.mjs`; expect exit 0.
Segment verification: `node --test tests/compaction/claude-termination-hook.test.mjs tests/subagent-stop/subagent-stop.test.mjs` — level 1; exit 0; covers A1.

### Segment 3 — Story: lanzamiento predecible en Claude Code
Files: `tools/uninstall/project.sh`, `tools/uninstall/global.sh`, `docs/kit-run.md`, `docs/guide.md`
WHEN se desinstala o se consulta la documentación THEN sale solo lo propio y constan modos y límites (A4, A5)
Acceptance:
- A4: `uninstall.sh` con y sin `--project` quita solo la entrada del kit; la conservan `--dry-run` y, en la global, `--keep-settings`; un proyecto borrado no aborta; check `node --test tests/compaction/claude-termination-hook.test.mjs`; expect exit 0.
- A5: docs describen predeterminado y alternativa `env` en `.claude/settings.local.json`, ambos sin evidencia real («no verificado»), instalación automática, `maxTurns: 150` en Claude y `timeoutMs` solo en Pi; check `rg -n "CLAUDE_CODE_FORK_SUBAGENT|maxTurns" docs/kit-run.md docs/guide.md`; expect ambas claves.
- A3: 5 lanzamientos reales en modo predeterminado, el planner continúa solo en los 5; revisión manual.
- A6: con tope bajo temporal, anotar si `SubagentStop` registra y qué ve el planner; revisión manual.
TODO:
- [x] Retirar `hook-termino` en `tools/uninstall/project.sh` (A4). Check: `bash -n tools/uninstall/project.sh`; expect exit 0.
- [x] Retirarlo en `tools/uninstall/global.sh`, tolerando fallo y respetando `--keep-settings` (A4). Check: `bash -n tools/uninstall/global.sh`; expect exit 0.
- [x] Agregar casos de A4 a `tests/compaction/claude-termination-hook.test.mjs` (A4). Check: comando de A4; expect exit 0.
- [x] Documentar en `docs/kit-run.md` modos, instalación, tope y su límite con enlace oficial (A5). Check: `rg -c CLAUDE_CODE_FORK_SUBAGENT docs/kit-run.md`; expect ≥ 1.
- [x] Corregir la frase de `timeoutMs` en `docs/guide.md` (A5). Check: `rg -c maxTurns docs/guide.md`; expect ≥ 1.
- [x] Crear `changes/P08a-adapters-claude-code/evidencia-real.md`: 5 filas A3, filas opcionales primer plano, fila A6 e instrucciones; celdas vacías (A3, A6). Check: `test -f changes/P08a-adapters-claude-code/evidencia-real.md`; expect exit 0.
- [x] Ejecutar las suites y `./verify` (≈10 min, estimado) (A4, A5). Check: comando de *Verification*; expect exit 0.
Segment verification: `node --test tests/compaction/claude-termination-hook.test.mjs` — level 1; exit 0; covers A4. A5 por su comando; A3 y A6 quedan sin marcar para la persona y no impiden DONE.

## Evidence

### Segmento 1 (A2)
- $ node --check adapters/claude-code/agent-header.mjs → exit 0
- $ node scripts/resolver.mjs agente-claude core/agents/builder.md | rg -n "maxTurns" → `6:maxTurns: 150`, exit 0
- $ node scripts/resolver.mjs agente-claude core/agents/planner.md | rg -n "maxTurns|timeoutMs" → sin líneas, exit 1
- $ node scripts/resolver.mjs agente-pi core/agents/builder.md | rg -n "maxTurns|timeoutMs" → `6:timeoutMs: 3600000`, exit 0
- $ node --test tests/compaction/claude-max-turns.test.mjs → pass 4, fail 0, exit 0
- $ node --test tests/compaction/claude-max-turns.test.mjs tests/context-size/frontmatter.test.mjs → exit 0 (por separado: claude-max-turns pass 4; frontmatter pass 2)
- $ rg -n "maxTurns|timeoutMs" tools/verify/workflow-contract.sh → líneas 14–16 con `agente-pi` y `agente-claude`; `bash -n` exit 0

### Segmento 2 (A1)
- $ node -e (copia del CLI en carpeta «termino con espacio») `subagent-stop-install.mjs comprobar` → `ausente`, exit 0
- $ bash -n adapters/claude-code/install-termination-hook.sh → exit 0
- $ rg -c "hook_termino|hook-termino" install.sh → 3 (exit 0)
- $ node --test tests/compaction/claude-termination-hook.test.mjs → pass 4, fail 0, exit 0
- $ node --test tests/compaction/claude-termination-hook.test.mjs tests/subagent-stop/subagent-stop.test.mjs → tests 9, pass 9, fail 0, exit 0
- $ node --test tests/compaction/*.test.mjs → tests 101, pass 101, fail 0, exit 0

### Segmento 3 (A4, A5)
- $ bash -n tools/uninstall/project.sh → exit 0; $ bash -n tools/uninstall/global.sh → exit 0
- $ node --test tests/compaction/claude-termination-hook.test.mjs → tests 9, pass 9 (A1 4 + A4 5), fail 0, exit 0
- $ rg -c CLAUDE_CODE_FORK_SUBAGENT docs/kit-run.md → 2 (exit 0); $ rg -c maxTurns docs/guide.md → 1 (exit 0)
- $ test -f changes/P08a-adapters-claude-code/evidencia-real.md → exit 0
- $ git diff --check → exit 0
- A3 y A6: pendientes de la persona (evidencia-real.md), no marcados.

### Verificación final (Verification)
- $ node --test tests/compaction/*.test.mjs tests/subagent-stop/*.test.mjs tests/context-size/*.test.mjs && ./verify → tests 121, pass 121, fail 0; `verify: 37 pasos`; `VERIFY OK`; `Fingerprint: 60b4f49ecaae`; exit 0

## Notes
- Verificación final: pasa (Fingerprint 60b4f49ecaae). A3 y A6 siguen sin marcar y quedan para la persona en `evidencia-real.md`.
- Checkpoint segmento 3: `tools/uninstall/project.sh` y `global.sh` (caso `hook-termino`; global omite si el proyecto ya no existe y respeta `--keep-settings`); `docs/kit-run.md` (modos, instalación, tope, enlace oficial, «no verificado») y `docs/guide.md` (timeoutMs solo Pi, maxTurns en Claude); nuevo `evidencia-real.md`. Verificación final: pendiente de ./verify.
- Checkpoint segmento 2: archivos nuevos `adapters/claude-code/install-termination-hook.sh`; cambiados `adapters/claude-code/subagent-stop-install.mjs` (fileURLToPath), `install.sh` (source, llamada tras permisos, carry-over de `hook-termino`) y el test nuevo `tests/compaction/claude-termination-hook.test.mjs`. Verificación de segmento: exit 0.
- Checkpoint segmento 1: archivos nuevos `adapters/claude-code/agent-header.mjs`, `tests/compaction/claude-max-turns.test.mjs`; cambiados `adapters/shared/markdown-agent.mjs` (import y uso solo en claude-code) y `tools/verify/workflow-contract.sh` (8e: Pi timeoutMs, Claude maxTurns 150 y sin timeoutMs). Verificación de segmento: exit 0.
- Rama `feature/P08a-adapters-claude-code` creada desde `main`. Los dotfiles de la raíz sin seguimiento son artefactos del sandbox y no se tocaron.

### Revisión final del planner: APPROVED
- Diff dentro de *Scope*; `git diff --check` exit 0; 8e no debilitada. Huella citada distinta (`kit-verificado`: `huella_distinta`): *Verification* repetida una vez, 121/121 y `VERIFY OK`, `Fingerprint: b88b0f40bcb4`.
- A1 cumple (D-02). Además, en proyecto temporal con espacio: progreso, permisos y término `instalado`; sin `CLAUDE_CODE_FORK_SUBAGENT`.
- A2 cumple (D-03, D-04). A4 cumple por pruebas. A5 cumple (D-02).
- A3 y A6: pendientes (D-02), sin marcar.
- Cierre aprobado por la persona con A3 y A6 pendientes. `kit-close` sale 1: no reconoce la evidencia escrita como viñetas (`- $ …`); no se reescribió la evidencia del builder.
- Cambio pequeño en el cierre: ruta de `evidencia-real.md` en `docs/kit-run.md` apuntando a `changes/done/`.
- Hallazgo fuera de *Scope* (P01), bloquea la utilidad del hook: en esta corrida no hubo `runs.jsonl` y `kit-await` dio `EN_CURSO` dos veces; el planner siguió solo al llegar la notificación. La documentación (https://code.claude.com/docs/en/hooks, según resumen) dice que desde v2.1.271 `last_assistant_message` no trae el informe entregado por `SubagentHandback`; se lee con `PreToolUse`/`PostToolUse` sobre `SubagentHandback` (`tool_input.message`). El instalador solo registra `SubagentStop`. Causa probable, no verificada con el payload; tampoco consta que el hook instalado a mitad de sesión se cargara.
- Menores, cerrados aquí: la prueba de A1 no siembra el hook de progreso; `docs/kit-run.md` no dice que el predeterminado es segundo plano ni conoce el límite anterior; con `continuity: continuous`, `kit-await --tramo` solo ve un tramo y un `PAUSED` anterior no coincide.
