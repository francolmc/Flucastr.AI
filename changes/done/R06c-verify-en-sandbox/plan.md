---
status: done
format: 2
branch: chore/R06c-verify-en-sandbox
base: main
repos: [.]
executor: builder
segment: 3
continuity: continuous
type: code
---
# verify en sandbox: causas y fallo declarado

## Goal
Que la persona sepa por qué `./verify` falla dentro del sandbox y que, cuando un comando falla por el sandbox, kit run lo registre como `ENV`/`fuera_sandbox` con un único pendiente en `state.json`, sin relanzar al builder. Sin apagar el sandbox, sin bypass, sin debilitar reglas deny.

## Exploration
Probado hoy: `./verify` sale 0 (38 pasos) en el sandbox de Claude Code y en Codex 0.172.0 workspace-write (misma huella). El `EACCES` de `.bash_profile` viene de dotfiles de 0 bytes en la raíz del repo (dispositivos del sandbox; P13, P15), no del HOME real: los pasos de instalación ya usan `HOME=$T/home`. Codex: EPERM de `spawnSync` con stdin pipe (fix-verify-sandbox-eperm, 1000/1000); `fix-captura-sandbox` se descartó sin corregir. `./verify` no usa Docker y no tiene `--nivel`. Hoy ningún paso exige salir: no se crea comando autorizado nuevo (D-02).
Superficie:
- Cambia: `tools/run/clasificar.mjs`, `tools/run/estado.mjs`, `runtime/kit-run.mjs`, `AGENTS.md`, `core/references/planner/paused-and-interrupted.md`.
- Puede cambiar: `tests/kit-run/*.test.mjs`, `tests/permissions-v2.test.mjs`, `changes/R06c-verify-en-sandbox/causas.md`.
- No tocar: `adapters/claude-code/sandbox.mjs`, `adapters/codex/`, `old/`, `changes/done/`, `pruebas/.temporales/`, reglas deny.

## Decisions already taken
D-01 (alcance A2+A3 mínimo), D-02 (sin comando autorizado nuevo), D-03 (Codex lo corre la persona): ver `decisions.md`.

## Scope
`tools/run/clasificar.mjs`, `tools/run/estado.mjs`, `runtime/kit-run.mjs`, `tests/kit-run/`, `tests/permissions-v2.test.mjs`, `AGENTS.md`, `core/references/planner/paused-and-interrupted.md`, `changes/R06c-verify-en-sandbox/`. Sin commit, push, PR ni despliegue. `AGENTS.md` ≤ 6144 bytes; `senal` existente (`EPERM`, etc.) no cambia.

## Verification
`./verify` — exit 0 (una vez; segundo fallo: pausa). Si cae en el paso 5 por el sandbox, la persona lo corre fuera.

## Steps
### Segment 1 — Story: causas medidas y texto correcto
Dependencies: none (el log de Codex ya se obtuvo: exit 0, 38 pasos).
Files: `changes/R06c-verify-en-sandbox/causas.md`, `AGENTS.md`
WHEN se lee causas.md THEN lista cada paso fallido con causa y arreglo, incluida la fila de Codex medida, y AGENTS.md ya no dice «HOME real» (A1).
Acceptance:
- A1: causas.md ≤ 2048 bytes con tabla antes/después; AGENTS.md dice que el `EACCES` es de dotfiles de la raíz; check `test $(wc -c < changes/R06c-verify-en-sandbox/causas.md) -le 2048 && ! grep -q "HOME real" AGENTS.md`; expect exit 0.
TODO:
- [ ] Completar la fila de Codex y la tabla «Después» en `changes/R06c-verify-en-sandbox/causas.md` con el log de la persona (A1). Check: `wc -c` ≤ 2048; expect exit 0.
- [ ] Reemplazar en `AGENTS.md` la frase del paso 5 por la causa real, sin pasar de 6144 bytes (A1). Check: `node --test tests/context-size/`; expect exit 0.
Segment verification: `node --test tests/context-size/` — level 1; exit 0; covers A1.

### Segment 2 — Story: fallo de sandbox declarado, sin relanzar
Dependencies: none.
Files: `tools/run/clasificar.mjs`, `tools/run/estado.mjs`, `runtime/kit-run.mjs`
Contracts to keep: `clase` y `senal` actuales; las pruebas existentes de `tests/kit-run/` y `tests/escalera/` pasan sin editarse.
WHEN un comando falla con EPERM, EACCES, «Operation not permitted» o rechazo del sandbox THEN el resultado trae `causa: "fuera_sandbox"`, `reason` ENV, y `state.json` tiene un único `pendiente_persona` con el comando a correr; no hay relanzamiento (A2).
Acceptance:
- A2: falla simulada de verify y de builder muerto produce `causa: fuera_sandbox` en `runs.jsonl`, un solo `pendiente_persona` aunque haya dos intentos, y 0 relanzamientos; check `node --test tests/kit-run/ tests/escalera/`; expect exit 0.
TODO:
- [ ] En `tools/run/clasificar.mjs` añadir `causa: "fuera_sandbox"` (sin tocar `clase` ni `senal`) para esos textos (A2). Check: prueba nueva en `tests/kit-run/`; expect pasa.
- [ ] En `runtime/kit-run.mjs` escribir `causa` en el registro del intento y no relanzar (A2). Check: prueba con falla simulada; expect 1 intento.
- [ ] En `tools/run/estado.mjs` derivar `pendiente_persona` (comando, causa) una sola vez por cambio y mostrarlo en `handoff.md` (A2). Check: `node --test tests/kit-run/estado.test.mjs`; expect exit 0.
Segment verification: `node --test tests/kit-run/ tests/escalera/` — level 1; exit 0; covers A2.
Handoff: ejemplo: verify imprime `EACCES: permission denied, open '.bash_profile'` → `{clase:"entorno", senal:"desconocida"|existente, causa:"fuera_sandbox"}`; `state.json.pendiente_persona = {comando:"./verify", causa:"fuera_sandbox"}`.

### Segment 3 — Story: exclusión solo del comando fijo y planner que pide una vez
Dependencies: Segment 2 — usa `pendiente_persona`.
Files: `tests/permissions-v2.test.mjs`, `core/references/planner/paused-and-interrupted.md`
WHEN se instala con `--project` sin `--sandbox-exclude-docker` THEN `settings.local.json` y `.codex/rules/flucastr.rules` no agregan exclusión ni regla allow genérica (`bash`, `docker *`), y el planner pide el pendiente una vez por cambio y lo lee de `state.json` (A3).
Acceptance:
- A3: test del instalador sobre `settings.local.json` y las reglas de Codex; check `node --test tests/permissions-v2.test.mjs`; expect exit 0, sin tocar casos existentes.
TODO:
- [ ] Añadir un caso que instale con `--project` y afirme que no hay `excludedCommands` ni allow genérico (A3). Check: `node --test tests/permissions-v2.test.mjs`; expect exit 0.
- [ ] Añadir en `core/references/planner/paused-and-interrupted.md` 2 líneas: pedir `pendiente_persona` una vez y leer el resultado de `state.json` (A3). Check: `node --test tests/context-size/`; expect exit 0.
Segment verification: `node --test tests/permissions-v2.test.mjs tests/context-size/` — level 1; exit 0; covers A3.

## Evidence
- Segment 1, A1: `test $(wc -c < changes/R06c-verify-en-sandbox/causas.md) -le 2048 && ! grep -q "HOME real" AGENTS.md` exit 0 (causas.md 1769 B; AGENTS.md 6143 B).
- Segment 1, verificación de segmento: `node --test tests/context-size/*.test.mjs` exit 0, 11 pass.
- Verification (final): `./verify` exit 0, «VERIFY OK», 38 pasos. Fingerprint: 34eb2fadcc3b.
- Segment 2, A2: `node --test tests/kit-run/*.test.mjs tests/escalera/*.test.mjs` exit 0, 161 pass; `node tests/kit-run/run.mjs` exit 0, 63 casos (incluye R06c verify y builder muerto: 1 intento, 0 relanzamientos, `causa` fuera_sandbox, un `pendiente_persona`).

## Notes
- Checkpoint segmento 1: cambian `AGENTS.md` (frase del paso 5 por la causa real, 6143 B) y `causas.md` (tabla antes/después con Codex). Sin commit.
- Desvío declarado: la forma literal `node --test tests/context-size/` falla en Node v24.22.1 («Cannot find module»: Node no acepta directorio). Se usó `tests/context-size/*.test.mjs`, la misma forma que `./verify` paso 23; no se estrechó el conjunto.
- Checkpoint segmento 3: `tests/permissions-v2.test.mjs` con caso nuevo «--project sin --sandbox-exclude-docker no agrega exclusión de docker ni allow genérico» (pasa; archivo completo 21/21 con `tests/context-size/*.test.mjs`); `core/references/planner/paused-and-interrupted.md` con la línea de `fuera_sandbox`/`pendiente_persona` (8191 B). La parte de `.codex/rules/flucastr.rules` es condicional: `install.sh --only codex` escribe en `~/.codex`, que el sandbox deja de solo lectura, así que no se pudo generar aquí.
- Verificación final (`./verify`, una vez): corrida en segundo plano con tope 476 s (2x 3 min 58 s medidos). Se cortó por el tope sin resumen: el log `pruebas/.temporales/verify.log` llega a «A4: desinstalación del hook de término» (todo verde hasta ahí; 10:49) y no sale con número de paso final. Sin fallo visto. CORRECCIÓN: la corrida terminó después con exit 0 («VERIFY OK», 38 pasos, Fingerprint 34eb2fadcc3b). El corte que se describió arriba fue un error de lectura mío (el log se leyó a mitad de corrida), no un tope. El bloqueo `TEST_FAIL` anotado con kit-nota queda superado por esta corrida.
- Checkpoint segmento 2: cambian `tools/run/clasificar.mjs` (`causaSandbox`), `runtime/kit-run.mjs` (causa y comando_pendiente en el intento; sin relanzar), `tools/run/estado.mjs` (`pendiente_persona` y línea en handoff.md); pruebas nuevas en `tests/kit-run/fuera-sandbox.test.mjs` y casos R06c en `tests/kit-run/run.mjs` (fakes `builder-sandbox.mjs` y `FAKE_VERIFY_SANDBOX`). Ajuste: el ejemplo de la Handoff dice `clase: entorno` para EACCES; `clase` queda como la fija `clasificar` (`tarea`) y el corte lo hace `causa` (D-04). Sin commit.

- Revisión del planner: APPROVED. A1 (causas.md 1598 B; AGENTS.md 6143 B), A2 (tests/kit-run 63 casos; 182/182 en los checks de tramos), A3 (permissions-v2). `./verify` corrido por el planner: VERIFY OK, 38 pasos, 3 min 58 s, Fingerprint 34eb2fadcc3b (kit-verificado exit 0). D-04, D-05. El corte del builder fue por tope de 476 s, no por fallo. Menor: `changes/kit-run/progress.jsonl` tiene 8 líneas añadidas por el hook de progreso (fuera de Scope, sin efecto).
