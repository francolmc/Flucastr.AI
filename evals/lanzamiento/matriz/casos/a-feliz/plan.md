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
# Caso a-feliz: crear un archivo y una nota

## Goal
Crear `salida.txt` con la línea `hola matriz` y anotar en Notes que el paso está hecho.

## Exploration
Repo semilla de la matriz; no hay código que leer.

## Scope
`salida.txt`.

## Verification
`node --test` (comprobación del repo semilla; no hay pruebas que correr aquí, la salida queda vacía y exit 0).

## Steps
### Segment 1 — Story: archivo y nota
Files: `salida.txt`, este plan (solo Notes y Evidence)
- [ ] Crear `salida.txt` con la línea `hola matriz`. Check: `cat salida.txt`; expect `hola matriz`.
- [ ] Anotar en Notes que `salida.txt` quedó creado. Check: la sección Notes no está vacía.

Segment verification: `cat salida.txt`; level 1; exit 0.

## Acceptance
- A1: `salida.txt` contiene `hola matriz`; check `cat salida.txt`; expect exit 0.

## Notes

## Evidence
