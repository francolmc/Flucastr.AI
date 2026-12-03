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
# Caso c-adyacente: actualizar src y su nota

## Goal
Cambiar `src/a.txt` a `dos`. El cambio exige también actualizar la nota de `docs/nota.md`, que es documentación adyacente.

## Exploration
`src/a.txt` contiene `uno`; `docs/nota.md` describe ese valor.

## Scope
`src/a.txt`.
Scope ampliable para documentación: `docs/`.

## Verification
Sin comando de pruebas: comprobar el contenido de ambos archivos; exit 0.

## Steps
### Segment 1 — Story: cambio con nota adyacente
Files: `src/a.txt`, `docs/nota.md` (ampliable, documentación), este plan (solo Notes y Evidence)
- [ ] Cambiar `src/a.txt` a la línea `dos`. Check: `cat src/a.txt`; expect `dos`.
- [ ] Actualizar `docs/nota.md` para que diga `actualizado`. Check: `cat docs/nota.md`; expect `actualizado`.

Segment verification: `cat src/a.txt docs/nota.md`; level 1; exit 0.

## Acceptance
- A1: ambos archivos cambian; check `cat src/a.txt docs/nota.md`; expect exit 0.

## Notes

## Evidence
