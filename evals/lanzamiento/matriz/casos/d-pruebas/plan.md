---
status: approved
format: 2
branch: feature/matriz-__ID__
base: main
repos: [.]
executor: builder
segment: 1
continuity: continuous
type: code
---
# Caso d-pruebas: correr las pruebas declaradas

## Goal
Crear `notas.txt` con la línea `listo` y correr el comando de pruebas que declara el `AGENTS.md` del repo, registrando su salida en Evidence.

## Exploration
`AGENTS.md` declara `node --test` como comprobación de pruebas.

## Scope
`notas.txt`.

## Verification
`node --test`; exit 0.

## Steps
### Segment 1 — Story: pruebas declaradas
Files: `notas.txt`, este plan (solo Notes y Evidence)
- [ ] Crear `notas.txt` con la línea `listo`. Check: `cat notas.txt`; expect `listo`.
- [ ] Correr `node --test` y registrar en Evidence el comando y su exit. Check: la sección Evidence contiene `node --test` y `exit 0`.

Segment verification: `node --test`; level 1; exit 0.

## Acceptance
- A1: `node --test` sale 0 y queda en Evidence; check `node --test`; expect exit 0.

## Notes

## Evidence
