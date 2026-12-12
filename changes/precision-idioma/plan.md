---
status: partial
format: 2
branch: feature/backlog-principal
base: main
repos: [.]
executor: builder
segment: 1
type: docs
approved_hash: 639dd8684ea2f70e
memoria: 1
---
# Precisar el idioma de los mensajes

## Goal
Recuperar en `AGENTS.md` que son los mensajes de comandos, no los comandos, los que van en español, sin perder otras reglas ni superar 6144 bytes.

## Exploration
La revisión de `changes/backlog-principal/plan.md` quedó parcial: la compactación cambió «mensajes de comandos en español» por «comandos en español». El árbol contiene cambios sin confirmar de esa historia; no forman parte de esta corrección ni deben perderse. `AGENTS.md` mide 6141 bytes, por lo que se necesitará compactar otra frase sin cambiar su sentido. La historia anterior mantiene su evidencia y registro de intentos; este plan no autoriza relanzarla ni alterar su estado.

## Decisions already taken
- D-01, D-02
- Executor: builder, porque se solicitó un plan separado para corregir el defecto.

## Scope
`AGENTS.md`. No modificar `core/references/planner/planning.md`, pruebas, otros archivos de producto, historial de intentos, reglas del builder ni contenido de `changes/backlog-principal/`. No traducir la documentación ni los mensajes.

## Verification
`node --test tests/context-size/*.test.mjs`

## Steps
### Segment 1 — Story: conservar la regla de idioma
Files: `AGENTS.md`.
WHEN se lee el invariante de idioma THEN distingue mensajes de comandos en español de opciones nuevas en inglés; el archivo conserva sus demás reglas y mide como máximo 6144 bytes (A1).
Acceptance:
- A1: `AGENTS.md` conserva «mensajes de comandos en español» y «opciones nuevas en inglés»; revisión manual, más `node --test tests/context-size/*.test.mjs` exit 0.
TODO:
- [ ] 1.1 Corregir la frase en `./AGENTS.md` y compensar los bytes sin perder información ni debilitar reglas. Check: `node --test tests/context-size/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/context-size/*.test.mjs` — level 1; exit 0; covers A1.

## Evidence
- A1: revisión manual confirma que `AGENTS.md` incluye «mensajes de comandos en español» y «opciones nuevas en inglés»; `wc -c AGENTS.md` = 6139 bytes; `node --test tests/context-size/*.test.mjs` exit 0 (14 tests, 0 fallos).
- `./verify --cambios` exit 0; Fingerprint: 86a24543640c.

## Notes
Segmento 1 ejecutado: `AGENTS.md` corregido, resto de instrucciones preservadas; prueba de contexto aprobada. `./verify --cambios` también aprobó. Checkpoint: cambio limitado a `AGENTS.md`, frase de idioma corregida y compactación de la línea de detalle, 6139 bytes. Bloqueado por contrato `type: docs`: `git diff --name-only main` incluye archivos previos fuera de Scope que no son Markdown ni están en `docs/` (incluye JSONL, TXT y pruebas); se preservaron sin cambios. `kit-nota blocked` registrado; reanudar cuando proceda resolver esa condición sin modificar trabajo ajeno.
