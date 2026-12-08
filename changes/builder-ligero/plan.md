---
status: draft
format: 2
cobertura: 1
avance: 1
tramo-listo: 1
prueba-primero: 1
branch: feature/builder-ligero
base: main
repos: [.]
executor: builder
type: code
---
# Builder de Claude Code con menos contexto de arranque

## Goal
El builder de Claude Code arranca solo con las herramientas que usa, para gastar menos sin perder eficacia.

## Request
1. Aligerar el builder sin perder su eficiencia ni su eficacia.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | lista de herramientas del builder (A1) | in segment | segment 1 |
| 1 | comparación con la línea base tras 30 corridas | pending | segment 2 |

## Exploration
Depende de `changes/done/medidor-dolares`, ya cerrado; la línea base está en `linea-base.md`.
En 329 corridas el builder usó Bash, Edit, Read, Write, SubagentHandback, Monitor, TaskStop y ToolSearch; nunca Skill (5 llamadas aisladas fueron a artefactos MCP y una a un nombre inexistente).
Antes de su primera respuesta recibe la lista de skills (unos 32000 caracteres) y la de herramientas diferidas (unos 12500). Estimación sin probar: 13 a 19 % menos de costo del builder.
No verificado en la documentación: si sin `Skill` desaparece la lista de skills, y si `SubagentHandback` sigue disponible con lista cerrada. Lo resuelve la prueba real.

Superficie:
- Cambia: `adapters/claude-code/agent-header.mjs`.
- Puede cambiar: `tests/context-size/frontmatter.test.mjs`, `docs/como-funciona.md`.
- No tocar: `models.json` (ventana del builder, D-01), `core/**`, adaptadores de Codex y Pi.

## Decisions already taken
- D-01, D-02
- Executor: builder, porque el cambio y su prueba son acotados; la prueba real la hace la persona usuaria.

## Scope
`adapters/claude-code/agent-header.mjs`, `tests/context-size/herramientas-builder.test.mjs` (nuevo), `tools/verify/**` solo para incluir esa prueba si el paso 23 no la toma, `docs/como-funciona.md`.

## Verification
`./verify --sin-cache` — sale 0.

## Steps
### Segment 1 — Story: el builder instalado declara solo sus herramientas
Context: `adapters/claude-code/agent-header.mjs:5` (añade `maxTurns` solo al builder); la `skills: execute-plan` de `core/agents/builder.md` precarga la skill.
Edge cases: el planner no recibe `tools`; Pi y Codex no cambian.
Contracts to keep: `skills: execute-plan`, `inheritProjectContext: true`, `maxTurns: 150`, modelo, esfuerzo y ventana actuales.
Concrete example of the expected result: el `builder.md` de Claude Code lleva `tools: Bash, Read, Edit, Write, Monitor, TaskStop`.
Do not touch: `models.json`, `core/**`.
Files: `adapters/claude-code/agent-header.mjs`, `docs/como-funciona.md`

WHEN se genera el builder para Claude Code THEN declara la lista cerrada de herramientas (A1)
Acceptance:
- A1: builder de Claude con la línea exacta; planner de Claude y builder de Pi sin `tools:`; check with `node --test tests/context-size/herramientas-builder.test.mjs`; expect exit 0. Falla antes: `node --test tests/context-size/herramientas-builder.test.mjs`; esperado exit distinto de 0
TODO:
- [ ] 1.1 Escribe `tests/context-size/herramientas-builder.test.mjs`. Check: `node --test tests/context-size/herramientas-builder.test.mjs` falla; pega en Notes.
- [ ] 1.2 Añade `tools` solo al builder en `adapters/claude-code/agent-header.mjs` (A1). Check: `node --test tests/context-size/herramientas-builder.test.mjs`; exit 0.
- [ ] 1.3 Documenta la lista y cómo volver atrás en `docs/como-funciona.md`. Check: `git diff --check`; exit 0.
Segment verification: `node --test tests/context-size/herramientas-builder.test.mjs` — level 1; exit 0; covers A1.

## Stop conditions
Prueba real tras reinstalar (la persona usuaria ejecuta `install.sh`): una corrida del builder debe devolver su línea `done` o `blocked`. Si no devuelve, o `arranque_mediana` no baja, se revierte.

Criterio de eficacia a las 30 corridas, contra la línea base con `--builder`: `done` no baja más de 5 puntos, `blocked` no sube más de 5, y minutos (mediana y p90) no suben más de 15 %. Si alguno falla, se revierte.

## Evidence
## Notes
