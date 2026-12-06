---
status: done
format: 2
cobertura: 1
branch: feature/h02a-reconstruir-caso
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: 8908ffaca4a9d1fd
---
# Reconstruir caso

## Goal
Crear una copia independiente y limpia de un commit para volver a ejecutar al builder, sin modificar el repositorio fuente ni su `.git`.

## Request
1. Reconstruir mediante `git archive` y `git init` en un destino existente y vacío, e imprimir su ruta.
2. Guardar el hash completo en un marcador y limpiar exclusivamente destinos marcados, sin seguir enlaces simbólicos.
3. Ante fallos conservar el destino y eliminar solo lo creado; verificar casos límite y `./verify`.
4. Registrar la deuda de los dos mecanismos de reconstrucción sin unificarlos.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: Copia independiente y fuente intacta | done | segment 1, A1 |
| 2 | A2: Error y limpieza parcial | done | segment 1, A2 |
| 3 | A3: Marcador, limpieza y enlaces | done | segment 1, A3 |
| 4 | A4: Deuda y verificación completa | done | segment 1, A4, Notes |

## Exploration
Superficie: Cambia: `evals/builder/lib/reconstruir.mjs`, `tests/evals-builder/reconstruir.test.mjs` (nuevos). Puede cambiar: registros de este cambio. No tocar: `evals/builder/lib/copia.mjs` (mecanismo previo y consumidores en `calibrar.mjs`), `tests/evals-builder/copia.test.mjs`, `evals/builder/README.md`, `verify`; sin cambios de límites de tamaño. Las pruebas existentes usan repos temporales. Fuente: directorio actual; un único repo. D-01, D-02.

## Decisions already taken
- D-01, D-02.
- Executor: builder, porque el cambio añade comportamiento de Git y borrado; requisitos, contexto y comprobaciones son accesibles, sin credenciales ni despliegue.

## Scope
`evals/builder/lib/reconstruir.mjs`, `tests/evals-builder/reconstruir.test.mjs`; registros de este cambio. No modificar consumidores ni unificar implementaciones.

## Verification
`./verify` — exit 0, resumen VERIFY OK.

## Steps
### Segment 1 — Story: reconstruir y retirar una copia segura
Files: `evals/builder/lib/reconstruir.mjs`, `tests/evals-builder/reconstruir.test.mjs`.
Dependencies: Git, tar y Node disponibles localmente; sin red. Contracts to keep: no alterar `copia.mjs` ni su interfaz. Paths likely to change: no mover ni archivar rutas existentes. Concrete example: desde el repo fuente, `node <script> <commit> <destino-vacío>` imprime la ruta; `node <script> --limpiar <ruta>` la elimina.
WHEN se solicita una copia THEN se crea y se limpia sin tocar la fuente (A1, A2, A3, A4).
Acceptance:
- A1: archivo del commit presente, copia Git independiente y limpia, marcador con hash completo y estado textual del repo fuente idéntico antes/después; check `node --test tests/evals-builder/reconstruir.test.mjs`; esperado exit 0.
- A2: commit inexistente da error claro sin residuos dentro del destino, que permanece; destino no vacío se rechaza intacto; un fallo parcial retira solo lo creado; check `node --test tests/evals-builder/reconstruir.test.mjs`; esperado exit 0.
- A3: `--limpiar` rechaza sin marcador y acepta con marcador; rechaza enlaces simbólicos de ruta o marcador y no sigue enlaces en contenidos; check `node --test tests/evals-builder/reconstruir.test.mjs`; esperado exit 0.
- A4: verificación completa; check `./verify`; esperado exit 0 y VERIFY OK.
TODO:
- [ ] Crear `tests/evals-builder/reconstruir.test.mjs` en repos temporales para A1–A3, incluidos fallo parcial y enlaces; check `node --test tests/evals-builder/reconstruir.test.mjs`; verificar los casos.
- [ ] Implementar `evals/builder/lib/reconstruir.mjs` con fuente en cwd y destino existente vacío; resolver hash completo, extraer con `git archive`, inicializar repo independiente limpio y escribir marcador; check `node --test tests/evals-builder/reconstruir.test.mjs`; exit 0.
- [ ] En `evals/builder/lib/reconstruir.mjs`, rechazar argumentos, destinos no vacíos y commits inválidos; revertir únicamente contenido creado sin borrar el destino; check `node --test tests/evals-builder/reconstruir.test.mjs`; exit 0.
- [ ] En `evals/builder/lib/reconstruir.mjs`, implementar `--limpiar` con marcador regular y protección frente a enlaces; no borrar el repo fuente; check `node --test tests/evals-builder/reconstruir.test.mjs`; exit 0.
- [ ] Anotar en `changes/h02a-reconstruir-caso/plan.md` la deuda de unificar `copia.mjs` y este camino, sin resolverla; check `rg 'Deuda: existen dos caminos' changes/h02a-reconstruir-caso/plan.md`; exit 0.
- [ ] Ejecutar `./verify` completo (duración según entorno); check resumen VERIFY OK y exit 0 (A4).
Segment verification: `node --test tests/evals-builder/reconstruir.test.mjs && ./verify` — level 3; exit 0; cubre A1, A2, A3, A4.

## Evidence
- Revisión: A1–A3 aprobados según D-01 y D-02; A4 verificado con `node scripts/kit-verificado.mjs estado --nivel aceptacion`, exit 0, Fingerprint: 67e60fb886a2.
- `node --test tests/evals-builder/reconstruir.test.mjs` — exit 0, 5 pruebas pasan (A1–A3, incluye fallo parcial, enlaces, protección de fuente y CLI).
- `rg 'Deuda: existen dos caminos' changes/h02a-reconstruir-caso/plan.md` — exit 0; deuda documentada.
- `./verify` — exit 0, VERIFY OK (A4).
- Tras corregir el rechazo de enlaces simbólicos en componentes padres: `node --test tests/evals-builder/reconstruir.test.mjs` — exit 0, 5 pruebas pasan, incluido intento de reconstruir y limpiar mediante padre enlazado.
- `rg 'Deuda: existen dos caminos' changes/h02a-reconstruir-caso/plan.md` — exit 0; deuda documentada.
- Verificación segmentada `node --test tests/evals-builder/reconstruir.test.mjs && ./verify` — exit 0; VERIFY OK; Fingerprint: 67e60fb886a2.

## Notes
Devuelto: defecto corregido — A3 — se verifica cada componente existente de la ruta absoluta y se rechazan enlaces simbólicos padres tanto en reconstrucción como en limpieza; pruebas demuestran que los destinos reales quedan intactos. Checkpoint tramo 1: modificados `evals/builder/lib/reconstruir.mjs` y `tests/evals-builder/reconstruir.test.mjs`; prueba específica (5/5) y `./verify` pasan (Fingerprint: 67e60fb886a2).
Deuda: existen dos caminos de reconstrucción, `evals/builder/lib/copia.mjs` y `evals/builder/lib/reconstruir.mjs`; unificarlos queda fuera de este cambio.
