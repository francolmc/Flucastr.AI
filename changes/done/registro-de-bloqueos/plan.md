---
status: done
format: 2
cobertura: 1
tramo-listo: 1
branch: feature/registro-de-bloqueos
repos: [.]
executor: builder
segment: 3
type: code
approved_hash: 8c4385a55273e218
memoria: 1
---
# Registro de bloqueos y errores de comandos

## Goal
Que cada proyecto deje un registro local, redactado y acotado, de los comandos bloqueados, por confirmar o fallidos, y que `kit registro resumen` los agrupe para detectar repeticiones y mejoras.

## Request
1. Logs que capturen errores y bloqueos de comandos.
2. Aprender de ellos: inconvenientes y mejoras.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | bloqueos del hook (A1, A2) | done | segment 1 |
| 1 | comandos fallidos y sandbox (A3, A4) | done | segment 2 |
| 2 | informe agrupado (A5, A6) | done | segment 3 |
| 2 | regla fina por decisión; Codex y Pi; chequeo en `doctor`; raíz del log por `CLAUDE_PROJECT_DIR` en `fallo-hook`; resumen por `primer_comando` y `motivo` | dropped | decisión de la persona: fuera del foco actual; no implementado por este plan |

## Exploration
`Superficie:`
- Cambia: `tools/registro/eventos.mjs` (nuevo), `guardrails/permissions-hook.mjs` (`decidir`), `adapters/claude-code/fallo-hook.mjs` y `install-fallo-hook.sh` (nuevos), `install.sh` (~línea 280), `runtime/kit-registro.mjs` y `tools/registro/resumen.mjs` (nuevos), `scripts/kit.mjs` (`DESTINOS`, `USO`).
- Puede cambiar: `docs/como-funciona.md`; `tests/kit/kit.test.mjs` si fija la lista de subcomandos.
- No tocar: `guardrails/hook-decidir.mjs`, `guardrails/hook-shell.mjs`, `verify`, `memory/progress/eventos.mjs` (solo se importa).
- Se reutilizan `redactar`, `truncar` (`tools/progress/eventos.mjs`) y `causaSandbox` (`tools/run/clasificar.mjs`).
- Hoy el hook no persiste nada.

## Assumptions
- PostToolUseFailure trae `tool_name`, `tool_input.command` y `error`; si falta alguno se guarda vacío. Si se corrige, cambia solo `adapters/claude-code/fallo-hook.mjs`.
- `.flucastr/` está ignorado en proyectos instalados; si no, el tramo 2 lo añade al `.gitignore`.

## Scope
`tools/registro/`, `guardrails/permissions-hook.mjs`, `adapters/claude-code/fallo-hook.mjs`, `adapters/claude-code/install-fallo-hook.sh`, `install.sh`, `tools/uninstall/project.sh`, `runtime/kit-registro.mjs`, `scripts/kit.mjs`, `docs/como-funciona.md`.
Scope ampliable para pruebas: `tests/kit/registro-eventos.test.mjs`, `tests/kit/registro-fallo.test.mjs`, `tests/kit/registro-instalacion.test.mjs`, `tests/kit/registro-resumen.test.mjs`, `tests/kit/kit.test.mjs`.

## Verification
`./verify` — verde desde cero (el paso 28 corre `tests/kit/*.test.mjs`).

## Steps
### Segment 1 — Story: el hook deja constancia de cada deny y ask
Context: `guardrails/permissions-hook.mjs` `decidir` responde `respuesta("deny"|"ask", motivo)`; archivo nuevo `tools/registro/eventos.mjs`.
Edge cases: si escribir falla, la respuesta del hook no cambia (un fallo con `onFailure: block` bloquearía comandos); crea `.flucastr/logs/`; sobre 1 MB rota a `eventos.1.jsonl`; no registra allow.
Contracts to keep: stdout y códigos del hook idénticos (`tests/permissions-contract/`).
Concrete example of the expected result: `git push origin x` → deny y `eventos.jsonl` gana `{"ts","evento":"deny","primer_comando":"git","cmd":"git push origin x","motivo"}`; un `Authorization: Bearer <token largo>` guarda `[redactado]`.
Do not touch: `guardrails/hook-decidir.mjs`, `guardrails/hook-shell.mjs`.
Files: `tools/registro/eventos.mjs`, `guardrails/permissions-hook.mjs`
WHEN el hook decide deny o ask THEN se anexa un evento redactado (A1)
WHEN el registro no se puede escribir THEN la respuesta del hook no cambia (A2)
Acceptance:
- A1: evento con `cmd` redactado y ≤200 caracteres; check with `node --test tests/kit/registro-eventos.test.mjs`; expect exit 0.
- A2: ruta no escribible no altera stdout ni exit del hook; check with `node --test tests/kit/registro-eventos.test.mjs`; expect exit 0.
TODO:
- [ ] 1.1 Escribe `tests/kit/registro-eventos.test.mjs` (A1, A2, rotación) con carpetas temporales; Check: córrela, debe fallar; salida en Notes.
- [ ] 1.2 Crea `tools/registro/eventos.mjs` con `registrar(raiz, evt)` que nunca lanza (A1, A2). Check: la prueba pasa.
- [ ] 1.3 En `guardrails/permissions-hook.mjs` llama `registrar` en deny y ask, dentro de try-catch (A1, A2). Check: `node --test tests/permissions-contract/hook-decision.test.mjs`; exit 0.
Segment verification: `node --test tests/kit/registro-eventos.test.mjs tests/permissions-contract/*.test.mjs` — level 1; exit 0; covers A1, A2.

### Segment 2 — Story: los comandos que fallan quedan registrados
Context: patrón de `adapters/claude-code/install-progress-hook.sh` y `adapters/claude-code/progress-hook.mjs` (stdin con tope, nunca bloquea); archivo nuevo `adapters/claude-code/fallo-hook.mjs`.
Edge cases: stdin inválido o enorme → sale 0 sin escribir; solo `Bash`; `causa: "fuera_sandbox"` si `causaSandbox(error)`; instalar dos veces no duplica; solo toca entradas con la marca `fallo-hook.mjs`.
Contracts to keep: hooks de progreso y permisos intactos; solo con `--project`; manifiesto `hook-fallos`.
Concrete example of the expected result: payload con `error: "EPERM: operation not permitted"` → evento `fallo` con `causa: "fuera_sandbox"`.
Do not touch: `adapters/claude-code/progress-hook.mjs`, `adapters/claude-code/install-progress-hook.sh`.
Files: `adapters/claude-code/fallo-hook.mjs`, `adapters/claude-code/install-fallo-hook.sh`, `install.sh`, `tools/uninstall/project.sh` (D-07)
WHEN un Bash falla THEN el hook anexa un evento `fallo` redactado (A3)
WHEN se instala con `--project` THEN los ajustes locales tienen PostToolUseFailure y se retira al desinstalar (A4)
Acceptance:
- A3: `fallo` con `cmd` y `error` redactados y truncados; check with `node --test tests/kit/registro-fallo.test.mjs`; expect exit 0.
- A4: instalar, reinstalar y quitar en HOME temporal deja una entrada y luego ninguna; check with `node --test tests/kit/registro-instalacion.test.mjs`; expect exit 0.
TODO:
- [ ] 2.1 Escribe `tests/kit/registro-fallo.test.mjs` y `tests/kit/registro-instalacion.test.mjs` (HOME, CODEX_HOME y PI_CODING_AGENT_DIR temporales); Check: córrelas, deben fallar; salida en Notes.
- [ ] 2.2 Crea `adapters/claude-code/fallo-hook.mjs` con stdin acotado y `registrar` (A3). Check: `tests/kit/registro-fallo.test.mjs` pasa.
- [ ] 2.3 Crea `adapters/claude-code/install-fallo-hook.sh` (instalar, quitar, comprobar) y enlázalo en `install.sh` tras el de progreso (A4). Check: `tests/kit/registro-instalacion.test.mjs` pasa.
- [ ] 2.4 Añade en `tools/uninstall/project.sh` el caso `hook-fallos)` como `hook-progreso)`, con `install-fallo-hook.sh quitar` (A4). Check: `./verify --cambios`; exit 0.
Segment verification: `node --test tests/kit/registro-*.test.mjs tests/kit/instalacion.test.mjs` — level 1; exit 0; covers A3, A4.

### Segment 3 — Story: `kit registro resumen` muestra qué se repite
Context: modelo `observability/runs-report.mjs`; archivo nuevo `runtime/kit-registro.mjs`; archivo nuevo `tools/registro/resumen.mjs`; `scripts/kit.mjs` (`DESTINOS`, `USO`).
Edge cases: sin registro → mensaje y exit 0; línea corrupta se cuenta aparte; `--desde AAAA-MM-DD`; busca pruebas que fijen `USO`.
Contracts to keep: subcomandos existentes y su salida.
Concrete example of the expected result: `scripts/kit registro resumen` → totales por evento, top 5 por comando y causa, y «repetidos: 3 veces git push».
Do not touch: `observability/runs-report.mjs`.
Files: `runtime/kit-registro.mjs`, `tools/registro/resumen.mjs`, `scripts/kit.mjs`
WHEN hay eventos THEN el informe agrupa y ordena por frecuencia (A5)
WHEN no hay o hay líneas corruptas THEN no falla y lo dice (A6)
Acceptance:
- A5: agrupación por evento, comando y causa; check with `node --test tests/kit/registro-resumen.test.mjs`; expect exit 0.
- A6: vacío y corrupto salen con 0 y aviso; check with `node --test tests/kit/registro-resumen.test.mjs`; expect exit 0.
TODO:
- [ ] 3.1 Escribe `tests/kit/registro-resumen.test.mjs` con un `eventos.jsonl` de ejemplo. Check: córrela, debe fallar; salida en Notes.
- [ ] 3.2 Crea `tools/registro/resumen.mjs` y `runtime/kit-registro.mjs` (A5, A6). Check: la prueba pasa.
- [ ] 3.3 Añade `registro` a `DESTINOS` y `USO` de `scripts/kit.mjs`. Check: `node --test tests/kit/*.test.mjs`; exit 0.
- [ ] 3.4 Documenta en `docs/como-funciona.md` archivo, formato y límites. Check: `grep -c "kit registro" docs/como-funciona.md`; ≥1.
Segment verification: `node --test tests/kit/*.test.mjs` — level 1; exit 0; covers A5, A6.

## Evidence
- 1.1: `node --test tests/kit/registro-eventos.test.mjs` antes de crear el módulo falló (ERR_MODULE_NOT_FOUND `tools/registro/eventos.mjs`); salida en Notes.
- 1.2 y 1.3 (A1, A2): `node --test tests/kit/registro-eventos.test.mjs` → 8 pass, 0 fail, exit 0.
- 1.3: `node --test tests/permissions-contract/hook-decision.test.mjs` → 23 pass, exit 0.
- Segment verification 1: `node --test tests/kit/registro-eventos.test.mjs tests/permissions-contract/*.test.mjs` → 71 pass, exit 0 (A1, A2).
- `./verify --cambios` → VERIFY OK. Fingerprint: 97f0c992fb2b
- 2.2 (A3): `node --test tests/kit/registro-fallo.test.mjs` → 6 pass, 0 fail, exit 0.
- 2.3 (A4, instalar/reinstalar/quitar): `node --test tests/kit/registro-instalacion.test.mjs` → 6 pass, 0 fail, exit 0.
- Segment verification 2: `node --test tests/kit/registro-*.test.mjs tests/kit/instalacion.test.mjs` → 23 pass, 0 fail, exit 0 (A3, A4 en la parte de instalación; la retirada al desinstalar sigue pendiente, ver Notes).
- 2.4 (A4, retirada al desinstalar): `./verify --cambios` → VERIFY OK. Fingerprint: d898be2ffe5f (salida en `$TMPDIR/verify-cambios-2-4.txt`).
- Segment verification 2 tras 2.4: `node --test tests/kit/registro-*.test.mjs tests/kit/instalacion.test.mjs` → 23 pass, 0 fail, exit 0 (A3, A4 completos).
- 3.2 (A5, A6): `node --test tests/kit/registro-resumen.test.mjs` → 7 pass, 0 fail, exit 0.
- 3.3: `node --test tests/kit/*.test.mjs` → 64 pass, 0 fail, exit 0.
- 3.4: `grep -c "kit registro" docs/como-funciona.md` → 1 (≥1).
- `./verify --cambios` → VERIFY OK. Fingerprint: ddf83a8bcaf9 (salida en `$TMPDIR/verify-cambios-3.txt`).
- Segment verification 3: `node --test tests/kit/*.test.mjs` → 64 pass, 0 fail, exit 0 (A5, A6).
- Verification final: `./verify` → VERIFY OK. Fingerprint: ddf83a8bcaf9 (reutilizó 32 pasos).
- Verification final sin caché: `./verify --sin-cache` → VERIFY OK. Fingerprint: ddf83a8bcaf9 (40 pasos corridos, 0 reutilizados; salida en `$TMPDIR/verify-sincache-3.txt`).

## Notes
- Checkpoint segmento 1. Cambios: `tools/registro/eventos.mjs` (nuevo: `registrar`, `construir`, rotación a 1 MB → `eventos.1.jsonl`); `guardrails/permissions-hook.mjs` (+14/−3: import de `registrar` y helper `responder` que registra deny y ask antes de `respuesta`; allow no se registra; la respuesta no cambia); `tests/kit/registro-eventos.test.mjs` (nuevo, en alcance ampliable). Resultado de checks: ver Evidence.
- Falla previa 1.1 (salida real): `node --test tests/kit/registro-eventos.test.mjs` → `Error [ERR_MODULE_NOT_FOUND]: Cannot find module 'tools/registro/eventos.mjs'`, exit 1, 0 pruebas pasan.
- Decisión menor (en Notes, no en `decisions.md`): `registrar` copia solo campos conocidos (`ts`, `evento`, `primer_comando`, `cmd`, `motivo`, `causa`, `error`); `evento` debe ser `deny`, `ask` o `fallo`, si no devuelve false. La rotación sobrescribe un `eventos.1.jsonl` previo.
- Entorno: `TMPDIR=/tmp` falla en esta sesión (EROFS); se usa el `$TMPDIR` por defecto.
- Pendiente: segmentos 2 y 3 (A3, A4, A5, A6). Sin `continuity`, el segmento 2 se retoma en una sesión nueva tras la revisión del planner.
- Falla previa 2.1 (salida real, `node --test tests/kit/registro-fallo.test.mjs tests/kit/registro-instalacion.test.mjs`): 12 fail, 0 pass; el hook no existe (`Cannot find module '.../adapters/claude-code/fallo-hook.mjs'`) y el instalador da 127 (`No such file`). Tras crear los archivos: fallo 6/6 y instalación 6/6.
- Checkpoint segmento 2 (builder, sesión 1). Archivos nuevos: `tests/kit/registro-fallo.test.mjs`, `tests/kit/registro-instalacion.test.mjs` (en alcance, pruebas), `adapters/claude-code/fallo-hook.mjs` (stdin con tope 1 MB; solo Bash; `causa: "fuera_sandbox"` con `causaSandbox`; siempre sale 0), `adapters/claude-code/install-fallo-hook.sh` (instalar, quitar, comprobar; marca `fallo-hook.mjs`; matcher Bash en PostToolUseFailure). Editado: `install.sh` (función `instalar_hook_fallos_claude` tras la de progreso; llamada tras `instalar_hook_progreso_claude`; línea `hook-fallos` preservada en el reinstalar). Decisión: D-06 en `decisions.md`.
- BLOQUEO OUT_OF_SCOPE (A4, WHEN «se retira al desinstalar»): `tools/uninstall/project.sh` no tiene caso `hook-fallos`, así que una línea del manifiesto tipo desconocido se conserva y la entrada de `settings.local.json` queda tras desinstalar. Consecuencia: `./verify --cambios` → FALLO paso 6 (`tools/verify/project-permissions.sh` escenario 8: «quedó settings.local.json del kit tras retirar»); salida en `$TMPDIR/verify-cambios-2.txt`. Se pide ampliar Scope con `tools/uninstall/project.sh` (un caso `hook-fallos)` análogo a `hook-progreso)`, que llame `install-fallo-hook.sh quitar "$PROYECTO"`). Sin eso, no se cumple A4 ni el paso 6 queda verde.
- No intentado: ampliar Scope por cuenta propia; revertir `install.sh` para dejar verify verde (se deja el cableado para que el planner decida).
- Pendiente tras desbloquear: caso de desinstalación (arriba), `./verify --cambios`, luego segmento 3 (A5, A6).
- Bloqueo OUT_OF_SCOPE de arriba resuelto: `tools/uninstall/project.sh` ya estaba en Scope por D-07. Se añadió el caso `hook-fallos)` tras `hook-progreso)`, análogo a él, que llama `adapters/claude-code/install-fallo-hook.sh quitar "$PROYECTO"` solo para `settings.local.json` con `claude`. Sin decisión nueva.
- Checkpoint segmento 2 (cierre, builder sesión 2). Archivos cambiados en esta sesión: `tools/uninstall/project.sh` (+1 caso). Checks: 2.4 `./verify --cambios` → VERIFY OK; segment verification 2 → 23 pass, 0 fail, exit 0. Pasos 2.1–2.4 completos.
- Segmento 2 completo; sin `continuity`, `status: done`. Pendiente: segmento 3 (A5, A6: `tools/registro/resumen.mjs`, `runtime/kit-registro.mjs`, `scripts/kit.mjs`, `docs/como-funciona.md`), en una sesión nueva tras la revisión del planner. Decisiones de referencia: D-06, D-07.
- Falla previa 3.1 (salida real, `node --test tests/kit/registro-resumen.test.mjs`): 1 pass, 6 fail; `kit: subcomando desconocido: registro` (exit 2 de `scripts/kit`). El único pase es «--desde con una fecha inválida sale 2», que pasa por el propio error de subcomando desconocido; la comprobación real de ese caso queda en la prueba de `--desde` inválido y en el uso del CLI.
- Checkpoint segmento 3 (builder, sesión única). Archivos nuevos: `tests/kit/registro-resumen.test.mjs` (en alcance ampliable, 7 pruebas), `tools/registro/resumen.mjs` (`resumir` y `fechaValida`; lee `eventos.1.jsonl` y `eventos.jsonl`; top 5 por comando y causa; «repetidos: N veces …» con N ≥ 2; líneas no válidas contadas aparte), `runtime/kit-registro.mjs` (verbo `resumen`, opciones `--desde` y `--raiz`, por defecto el directorio actual; salida 2 con uso). Editados: `scripts/kit.mjs` (`DESTINOS`, `USO` y la lista de la cabecera), `docs/como-funciona.md` (una viñeta nueva).
- Decisión menor (en Notes, no en `decisions.md`): el formato del resumen, con `Eventos: N (deny x, ask y, fallo z)` y `aviso: líneas corruptas: k (no se cuentan)`; la fecha de `--desde` se compara con el día UTC de `ts`; sin registro, o con un archivo vacío, sale 0 con aviso.
- Orden de trabajo: el paso 3.3 (`scripts/kit.mjs`) se aplicó antes de correr la prueba de 3.2, porque esa prueba invoca `scripts/kit registro resumen`; el check de 3.3 (`node --test tests/kit/*.test.mjs`) se corrió después, por separado.
- Incidente de registro (lo causó el builder): por error se ejecutó dos veces `kit-nota`: una con `blocked "x"` y otra con `done 3.2` duplicado. Ambas líneas quedaron anexadas a `progress.jsonl`, que no se edita; el planner debe revisarlas. No hubo bloqueo real.
- Pendiente tras cerrar: nada del Scope. Quedan fuera del cambio, como dice Coverage: Codex y Pi, la regla fina por decisión y el chequeo en `doctor`; y el hallazgo menor de `notes.md` sobre `CLAUDE_PROJECT_DIR` en `fallo-hook`.
