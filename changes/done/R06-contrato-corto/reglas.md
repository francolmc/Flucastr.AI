# Reglas del builder: destino tras el contrato corto

Destinos (D-04): `hook` o `harness` solo si hay aplicación hoy (archivo o prueba citados); `prosa` si la regla queda en `builder.md` o `execute-plan`; `descartada` si ya no aplica. Lo pendiente de aplicar va a TODO.md (propuesta al planner: TODO.md no está en el Scope de este plan).

| # | Regla antigua (HEAD `builder.md`, Non-negotiable limits) | Destino | Dónde queda o qué la aplica |
|---|---|---|---|
| 1 | Trabajar solo con `status: approved`; sin preguntas ni otros agentes | harness | `runtime/kit-run.mjs:193` (sale con código 2 si el plan no está approved); prosa en `builder.md` regla 1 (y regla 12 para preguntas) |
| 2 | Solo en carpetas de `repos:`; sin `git -C` ni `git -c`; lectura Git limitada | hook | `guardrails/deny-codex.mjs` bloquea `-C` y `-c` (Codex). Prosa en `builder.md` reglas 2 y 3 (lista de lectura Git) |
| 3 | Cambiar código solo en *Scope*; en el plan solo `status`, *Evidence*, *Notes* | prosa | `builder.md` reglas 4 y 5; la aplicación fuera de Scope es responsabilidad del harness tras DONE (no verificado en esta ronda) |
| 4 | Ampliar scope solo con rutas listadas; si no, pausar `motivo=scope` | prosa | `execute-plan/references/detalle.md` (Scope ampliable); pendiente de hook |
| 5 | No cerrar ni mover el plan a `done/` | prosa | `builder.md` regla 9; pendiente de hook |
| 6 | Sin commit, push, PR, merge ni despliegue | hook | `guardrails/deny-claude.mjs` (`git commit`, `git push`, `git merge`, `gh pr`); prosa en `builder.md` regla 10 |
| 7 | Sin leer ni imprimir `.env`, llaves ni credenciales | hook | `guardrails/deny-claude.mjs` (reglas de lectura de `.env`); prosa en `builder.md` regla 11 |
| 8 | Añadir a `progress.jsonl` solo con `kit-nota`; nunca editar ni tocar `progress-resumen.md` | harness | `scripts/kit-nota.mjs` escribe `progress.jsonl`; prosa en `builder.md` regla 8 (`progress-resumen.md` no tiene guardia propia: pendiente) |
| 9 | Pausar solo con motivos definidos | prosa | `builder.md` (Return, `reason`) y `core/contracts/termination.md`; pendiente de hook |

Sección Return (HEAD): la primera línea es `DONE: ...` o `PAUSED: ...` con sus campos.

| # | Regla antigua | Destino | Dónde queda o qué la aplica |
|---|---|---|---|
| R1 | Primera línea de la respuesta: `DONE` o `PAUSED` | harness | `tools/run/termination.mjs` acepta el JSON nuevo y los formatos antiguos (segmento 1); prosa en `builder.md` regla 15 y sección Return |
| R2 | Terminar el turno solo con `DONE` o `PAUSED` | prosa | `builder.md` regla 15 (JSON, sin corte); el harness detecta el fin de turno vía `kit-await` (`core/contracts/termination.md`) |

Reglas del SKILL antiguo (`execute-plan/SKILL.md`), con destino:

| # | Procedimiento antiguo | Destino | Dónde queda o qué la aplica |
|---|---|---|---|
| S1 | Ramas: comprobar `repos:`, base, `git switch -c` | prosa | `execute-plan/SKILL.md` paso 2 (compacto); pendiente de hook |
| S2 | Verificación final: dos ejecuciones como máximo | harness | `scripts/kit-verificado.mjs estado` (salida 3 si el árbol no cambió); `execute-plan/SKILL.md` («A second failure») |
| S3 | `type: docs`: solo `*.md` o `docs/` | prosa | `execute-plan/SKILL.md`; pendiente de hook |
| S4 | Tramos, continuidad, límites de tiempo, pruebas proporcionales, contador `pendientes-plan`, modo ticket | prosa | `execute-plan/references/detalle.md` (fuera del tope de 5120 B, D-07) |

Totales (medidos con `wc -c` y conteo de `## Rules`):

- Antes (HEAD): builder 3028 B + SKILL 9752 B = 12780 B.
- Después: builder 2633 B + SKILL 2430 B = 5063 B; 15 reglas en `## Rules`.
- Tope: 5120 B y ≤ 15 reglas (`tests/context-size/sizes.test.mjs`).
