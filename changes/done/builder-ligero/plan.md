---
status: done
format: 2
cobertura: 1
avance: 1
tramo-listo: 1
prueba-primero: 1
branch: feature/builder-ligero
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: b16098f10d311e53
memoria: 1
---
# Builder de Claude Code con menos contexto de arranque

## Goal
El builder de Claude Code arranca solo con las herramientas que usa, para gastar menos sin perder eficacia.

## Request
1. Aligerar el builder sin perder su eficiencia ni su eficacia.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | lista de herramientas del builder (A1) | done | segment 1 |
| 1 | comparación con la línea base tras 30 corridas | dropped | descartada por la persona usuaria el 2026-12-07: no quiere cambios abiertos; la línea base queda en `linea-base.md` |

## Exploration
Depende de `changes/done/medidor-dolares`, ya cerrado; la línea base está en `linea-base.md`.
En 329 corridas el builder usó Bash, Edit, Read, Write, SubagentHandback, Monitor, TaskStop y ToolSearch; nunca Skill (5 llamadas aisladas fueron a artefactos MCP y una a un nombre inexistente).
Antes de su primera respuesta recibe la lista de skills (unos 31800 caracteres) y la de herramientas diferidas (unos 12500). El arranque total varía de 32000 a 46000 tokens según proyecto y versión sin cambios nuestros, así que no sirve solo para juzgar.
Línea base: 139 corridas, 108 done, 31 blocked; minutos 6.7 (mediana) y 14.8 (p90).
El paso 23 de `tools/verify/areas.json:36` no vigila `adapters/claude-code/agent-header.mjs`. `tests/compaction/claude-max-turns.test.mjs` y `tools/verify/workflow-contract.sh:15` leen la cabecera: exigen `maxTurns: 150`, que se conserva. El lanzador `claude-builder` usa el mismo agente.
 Estimación sin probar: 13 a 19 % menos de costo del builder.
No verificado en la documentación: si sin `Skill` desaparece la lista de skills, y si `SubagentHandback` sigue disponible con lista cerrada. Lo resuelve la prueba real.

Superficie:
- Cambia: `adapters/claude-code/agent-header.mjs`, `tools/verify/areas.json`.
- Puede cambiar: `tests/context-size/frontmatter.test.mjs`, `docs/como-funciona.md`.
- No tocar: `models.json` (ventana del builder, D-01), `core/**`, adaptadores de Codex y Pi.

## Decisions already taken
- D-01, D-02
- Executor: builder, porque el cambio y su prueba son acotados; la prueba real la hace la persona usuaria.

## Scope
`adapters/claude-code/agent-header.mjs`, `tests/context-size/herramientas-builder.test.mjs` (nuevo), `tools/verify/areas.json` (solo los globs del paso 23), `docs/como-funciona.md`.

## Verification
`./verify --sin-cache` — sale 0.

## Steps
### Segment 1 — Story: el builder instalado declara solo sus herramientas
Context: `adapters/claude-code/agent-header.mjs:5` (añade `maxTurns` solo al builder); la `skills: execute-plan` de `core/agents/builder.md` precarga la skill.
Edge cases: el planner no recibe `tools`; Pi y Codex no cambian.
Contracts to keep: `skills: execute-plan`, `inheritProjectContext: true`, `maxTurns: 150`, modelo, esfuerzo y ventana actuales.
Concrete example of the expected result: el `builder.md` de Claude Code lleva `tools: Bash, Read, Edit, Write, Monitor, TaskStop`.
Do not touch: `models.json`, `core/**`.
Files: `adapters/claude-code/agent-header.mjs`, `tools/verify/areas.json`, `docs/como-funciona.md`

WHEN se genera el builder para Claude Code THEN declara la lista cerrada de herramientas (A1)
Acceptance:
- A1: builder de Claude con la línea exacta; planner de Claude y builder de Pi sin `tools:`; check with `node --test tests/context-size/herramientas-builder.test.mjs`; expect exit 0. Falla antes: `node --test tests/context-size/herramientas-builder.test.mjs`; esperado exit distinto de 0
TODO:
- [ ] 1.1 Escribe `tests/context-size/herramientas-builder.test.mjs`. Check: `node --test tests/context-size/herramientas-builder.test.mjs` falla; pega en Notes.
- [ ] 1.2 Añade `tools` solo al builder en `adapters/claude-code/agent-header.mjs` (A1). Check: `node --test tests/context-size/herramientas-builder.test.mjs`; exit 0.
- [ ] 1.3 Documenta la lista y cómo volver atrás en `docs/como-funciona.md`. Check: `git diff --check`; exit 0.
- [ ] 1.4 En `tools/verify/areas.json`, paso 23, añade `adapters/claude-code/agent-header.mjs` y `adapters/shared/markdown-agent.mjs` a `globs`. Check: `./verify --cambios`; exit 0.
Segment verification: `node --test tests/context-size/herramientas-builder.test.mjs` — level 1; exit 0; covers A1.

## Stop conditions
Prueba real tras reinstalar (la persona usuaria ejecuta `install.sh`): una corrida del builder debe devolver su línea `done` o `blocked`. El planner mira esa corrida: no debe recibir la lista de skills, debe tener `execute-plan` precargada y arrancar por debajo de las corridas previas del mismo proyecto y versión. Si algo falla, se revierte.

Criterio de eficacia a las 30 corridas, contra la línea base con `--builder`: `done` no baja de 73 % (línea base 78 %), `blocked` no pasa de 27 % (22 %), y los minutos no pasan de 7.7 en mediana ni de 17 en p90. Si alguno falla, se revierte.

## Evidence
- 1.2 `node --test tests/context-size/herramientas-builder.test.mjs`: 3 pass, 0 fail, exit 0 (builder de Claude con `tools: Bash, Read, Edit, Write, Monitor, TaskStop`; planner de Claude y builder de Pi sin `tools:`).
- 1.3 `git diff --check`: exit 0.
- 1.4 `./verify --cambios`: exit 0 (notificación de la corrida); la segunda corrida deja `resultado.json` con `"ok":true`, `"fase":"30"`, `Fingerprint: 661553555185`.
- Segment verification `node --test tests/context-size/herramientas-builder.test.mjs`: 3 pass, exit 0 (A1).
- Verification `./verify --sin-cache`: exit 0, `VERIFY OK`, 40 pasos corridos; Fingerprint: 661553555185.

## Notes
- Falla antes de A1 (antes de cualquier cambio): `node --test tests/context-size/herramientas-builder.test.mjs` → `Could not find 'tests/context-size/herramientas-builder.test.mjs'`, exit 1.
- 1.1 tras escribir la prueba y antes del cambio de cabecera: `AssertionError [ERR_ASSERTION]: falta la línea exacta de tools`, exit 1.
- Cambios: `tests/context-size/herramientas-builder.test.mjs` (nuevo), `adapters/claude-code/agent-header.mjs` (constante `HERRAMIENTAS_BUILDER`, `tools:` solo al builder), `docs/como-funciona.md` (bullet de herramientas y cómo volver atrás), `tools/verify/areas.json` (paso 23: dos globs del adaptador).
- La primera corrida de `./verify --cambios` dejó su log en el paso 13 y su notificación llegó después con exit 0; se relanzó en primer plano y terminó con `ok:true`.

Revisión final del planner: APPROVED en código. A1 pasa (3/3); `./verify --sin-cache` verde (Fingerprint: 661553555185); la cabecera generada del builder de Claude lleva la lista y la del planner no lleva `tools:`.
- `kit scope` marca el plan como «Scope o A# cambiados»: es la edición del planner antes de aprobar, comparada con `main`. El sello `b16098f10d311e53` coincide.
- Pendiente antes del commit: la prueba real de *Stop conditions*.

Prueba real (2026-12-07, tras reinstalar y reiniciar; Claude Code 2.1.339): APPROVED.
- Devuelve su línea JSON y tiene `execute-plan`.
- Sin adjunto `skill_listing` ni herramientas diferidas; arranque 17350 tokens frente a 35780 (misma versión y proyecto).
- Herramientas: Bash, Read, Edit, Write, Monitor, TaskStop y SubagentHandback.
- Antes de reiniciar, la sesión seguía usando la definición antigua.
- Comparación de eficacia: `node scripts/usage.mjs --builder --since 2026-12-09` con unas 30 corridas (deja fuera las de hoy y las de prueba).
