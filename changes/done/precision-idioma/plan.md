---
status: done
format: 2
branch: feature/backlog-principal
base: 5b495eb
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: 91b2725e17e6d4c9
memoria: 1
---
# Precisar el idioma de los mensajes

## Goal
Recuperar en `AGENTS.md` que son los mensajes de comandos, no los comandos, los que van en español, sin perder otras reglas ni superar 6144 bytes.

## Exploration
Superficie: cambia `AGENTS.md`; `TODO.md` ya fue actualizado y confirmado por la persona, se conserva; no tocar la implementación ni las pruebas del backlog. La revisión de `changes/backlog-principal/plan.md` quedó parcial: la compactación cambió «mensajes de comandos en español» por «comandos en español». El árbol contiene cambios sin confirmar de esa historia; no forman parte de esta corrección ni deben perderse. `AGENTS.md` mide 6141 bytes, por lo que se necesitará compactar otra frase sin cambiar su sentido. La historia anterior mantiene su evidencia y registro de intentos; este plan no autoriza relanzarla ni alterar su estado.

## Decisions already taken
- D-01, D-02, D-03
- Executor: builder, porque se solicitó un plan separado para corregir el defecto.

## Scope
`AGENTS.md`. `TODO.md` es un cambio separado solicitado y confirmado por la persona en esta rama: conservarlo sin modificaciones adicionales. No modificar `core/references/planner/planning.md`, pruebas, otros archivos de producto, historial de intentos, reglas del builder ni contenido de `changes/backlog-principal/`. No traducir la documentación ni los mensajes. El PR final sigue dirigido a `main`.

## Verification
`node --test tests/context-size/*.test.mjs && ./verify`

## Steps
### Segment 1 — Story: conservar la regla de idioma
Files: `AGENTS.md`.
WHEN se lee el invariante de idioma THEN distingue mensajes de comandos en español de opciones nuevas en inglés; el archivo conserva sus demás reglas y mide como máximo 6144 bytes (A1).
Acceptance:
- A1: `AGENTS.md` conserva «mensajes de comandos en español» y «opciones nuevas en inglés»; revisión manual, más `node --test tests/context-size/*.test.mjs` exit 0.
TODO:
- [x] 1.1 Corregir la frase en `./AGENTS.md` y compensar los bytes sin perder información ni debilitar reglas. Check: `node --test tests/context-size/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/context-size/*.test.mjs` — level 1; exit 0; covers A1.

## Evidence
A1 — pruebas de tamaño (14 aprobadas):
$ node --test tests/context-size/*.test.mjs
exit 0

- Revisión A1 (D-01, D-03): APPROVED manual; se contrastó la frase, la prioridad de `TODO.md` y el límite de 6139 bytes; aceptación vigente con Fingerprint `9fbca0d83004`.
- A1: revisión manual confirma que `AGENTS.md` incluye «mensajes de comandos en español» y «opciones nuevas en inglés»; `wc -c AGENTS.md` = 6139 bytes; `node --test tests/context-size/*.test.mjs` exit 0 (14 tests, 0 fallos).
- Reanudación autorizada del segmento 1: comprobación manual contra `5b495eb` confirma que `AGENTS.md` contiene la frase solicitada y mantiene opciones nuevas en inglés; el único cambio en `TODO.md` es la petición posterior conservada; `node --test tests/context-size/*.test.mjs` exit 0 (14 tests, 0 fallos).
- `./verify --cambios` exit 0; Fingerprint: 86a24543640c.
- Verificación completa declarada `node --test tests/context-size/*.test.mjs && ./verify` exit 0: prueba 14/14; `./verify` 40 pasos, Fingerprint: 9fbca0d83004; duración reportada 299 s.

## Notes
- `kit check`: A1 no automatizable; revisado manualmente. `kit scope` acepta `AGENTS.md` y `TODO.md`, pero señala la modificación del propio plan al cambiar Scope tras la autorización D-03; la modificación y el resellado están registrados, sin cambios de producto ajenos.
Base de comparación autorizada: commit `5b495eb`; `TODO.md` recoge una petición posterior de la persona y se conserva. El cambio de tipo exige verificación completa, sin ampliar el resultado A1.

Reanudación autorizada del segmento 1 completada: se mantuvo la corrección ya confirmada de `AGENTS.md` y el cambio posterior de `TODO.md`; comprobación enfocada 14/14 y Verification completa aprobada (40 pasos, huella 9fbca0d83004; 299 s). Sin instalar el kit ni modificar el trabajo previo fuera de alcance.

Segmento 1 ejecutado: `AGENTS.md` corregido, resto de instrucciones preservadas; prueba de contexto aprobada. `./verify --cambios` también aprobó. Checkpoint: cambio limitado a `AGENTS.md`, frase de idioma corregida y compactación de la línea de detalle, 6139 bytes. Bloqueado por contrato `type: docs`: `git diff --name-only main` incluye archivos previos fuera de Scope que no son Markdown ni están en `docs/` (incluye JSONL, TXT y pruebas); se preservaron sin cambios. `kit-nota blocked` registrado; reanudar cuando proceda resolver esa condición sin modificar trabajo ajeno.
