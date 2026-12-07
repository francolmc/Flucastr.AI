# Short template (`format: 2`, the default)

New plans use `format: 2`. Required: Goal, Scope, Verification, and Steps; per segment: Files, A# with a command, TODO, and Segment verification. Everything else is optional. Without the mark, the full template in `SKILL.md` applies and its optional sections become required.

Write `changes/<name>/plan.md` (a short lowercase name with hyphens):

```markdown
---
status: draft
format: 2
cobertura: 1
avance: 1
prueba-primero: 1   # opt-in; fallo previo para node --test
branch: feature/<name>
base: <branch>   # optional; without it, the remote's main branch
repos: [<folder>, ...]
executor: builder   # optional; planner for user request or atascos rule 1
segment: 1   # segmented plans only
continuity: continuous   # optional; see segments.md
type: code   # docs if the change only touches documents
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

Statuses: `in segment`, `done`, `pending`, `dropped`. Pending items stay here; the planner updates this table.

## Exploration (optional)
For code plans, add a `Superficie:` inventory grouped as `Cambia`, `Puede cambiar`, and `No tocar`. Include evidenced importers/consumers, tests, wrappers, docs, verification scripts, and byte caps.

## Scope
Folders and product files the builder may touch; anything not listed is out of scope.
Scope ampliable para <clase>: <optional, one line per class (pruebas, inventarios, envoltorios, documentación, registros del cambio): user-approved paths or globs in backticks>

## Verification
`<command>` — defines "done"; fails if anything fails from a clean start.

## Steps
### Segment 1 — Story: <useful outcome>
Files: `<path>`, ... (at most 3)
WHEN <situation> THEN <observable result> (A1)
Acceptance:
- A1: <result>; check `<command>`; expect <result>. For `node --test` with the mark, add `Falla antes: <command before the change>; esperado exit distinto de 0`. Or: "revisión manual".
TODO:
- [ ] 1.1 Antes de editar, corre <comando>: debe fallar; pega la salida en Evidence.
- [ ] 1.2 <action on a file> (A1). Check: `<command>`; expect <result>.
Segment verification: `<command>` — level 1; exit 0; covers A1.
```

Optional: Exploration, Evaluation, Assumptions, Decisions already taken, Decisions, Validation, Stop conditions, and per story As, Dependencies, and Handoff. Cite decisions by their ID from `decisions.md`.

The builder writes these at the end:

```markdown
## Evidence
## Notes
```

## Format 3 (tickets, opt-in)

Mark `format: 3` only when the builder runs tickets; until then it reads `## Steps`, so keep `format: 2`. Layout: `## Goal`, `## Scope`, a brief `## Design` with IDs, `## Tickets` (table header `id | objetivo | depende de | A#`, one row per ticket), and `## Acceptance` (global). Exploration goes to `exploracion.md`. Each `ticket-<id>.md` follows `references/ticket.md`.
