# Short template (`format: 2`, the default)

`format: 2`: Goal, Scope, Verification, Steps; each segment: Files, A# command, TODO, Segment verification. Others optional; else use `SKILL.md`.

Write `changes/<name>/plan.md` (short lowercase name, hyphens):

```markdown
---
status: draft
format: 2
cobertura: 1
avance: 1
tramo-listo: 1   # see tramo fields below
prueba-primero: 1   # opt-in; prior failure for node --test
branch: feature/<name>
base: <branch>   # optional; defaults to remote main
repos: [<folder>, ...]
executor: builder   # optional; planner only on user request or atascos rule 1
segment: 1   # segmented plans only
continuity: continuous   # optional; see segments.md
type: code   # docs if only documents
---
# <Change>

## Goal
One or two sentences: what will work and for whom.

## Request
1. <lo pedido, en palabras de la persona>

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | <qué cubre la fila> | in segment | segment 1 |

Statuses: `in segment`, `done`, `pending`, `dropped`; planner updates this table.

## Exploration (optional)
Code plans: `Superficie:` inventory (`Cambia`, `Puede cambiar`, `No tocar`) with evidenced consumers, tests, docs, and checks.

## Scope
Folders and product files the builder may touch; anything else is out of scope.
Scope ampliable para <clase>: <one line per class: pruebas, inventarios, envoltorios, documentación, registros del cambio; user-approved paths or globs in backticks>

## Verification
`<command>` — defines done; fails if anything fails from a clean start.

## Steps
### Segment 1 — Story: <useful outcome>
Context: `<archivo:línea>` or `archivo nuevo <path>`; needed context.
Edge cases: <cases that must keep working or be refused>
Contracts to keep: <what must not change>
Concrete example of the expected result: <input → output>
Do not touch: <paths outside this tramo>
Files: `<path>`, ... (at most 3)
WHEN <situation> THEN <observable result> (A1)
Acceptance:
- A1: <result>; check with `<command>`; expect exit 0.
TODO:
- [ ] 1.1 Antes de editar, corre <comando>: debe fallar; pega la salida en Notes.
- [ ] 1.2 <action on a file> (A1). Check: `<command>`; expect <result>.
Segment verification: `<command>` — level 1; exit 0; covers A1.
```

Acceptance: `revisión manual` replaces command if none applies. `prueba-primero: 1` adds `Falla antes: <command>; esperado exit distinto de 0` to a `node --test` A#. `tramo-listo: 1` requires five tramo fields and executable A# (`check with` backticked command, then `expect exit N`, `falla`, or `contiene «…»`).

Optional: Exploration, Evaluation, Assumptions, Decisions already taken, Decisions, Validation, Stop conditions, As, Dependencies, Handoff. Cite decisions by ID in `decisions.md`. Format 3: `references/ticket.md`.

Refer precisely to existing information only when it applies; keep necessary detail. Reject vague, ambiguous, missing, inaccessible references. Human review confirms sufficiency.

The builder writes these at the end:

```markdown
## Evidence
## Notes
```
