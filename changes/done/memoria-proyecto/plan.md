---
status: done
format: 2
cobertura: 1
avance: 1
tramo-listo: 1
prueba-primero: 1
branch: feature/memoria-proyecto
base: main
repos: [.]
executor: builder
segment: 3
continuity: continuous
type: code
approved_hash: 6a6958b5548125f8
---
# Memoria por proyecto

## Goal
Cada proyecto conserva en `docs/memoria.md` las decisiones vigentes y los aprendizajes, el planner los relee al explorar y el kit avisa si un cierre se los saltó.

## Request
1. Memoria corta y versionada en cada proyecto: decisiones vigentes y aprendizajes.
2. Al cerrar un cambio, el planner propone de 0 a 3 entradas y la persona confirma.
3. Al explorar, el planner la lee.
4. Un script avisa si el cierre se saltó el paso.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1, A2, A7 | done | segment 1 |
| 2 | A3 | done | segment 1 |
| 3 | A6 | done | segment 3 |
| 4 | A4, A5 | done | segment 2 |

## Exploration
`memory/lessons.md` es del kit y sigue vacío; ningún proyecto guarda memoria entre cambios. `scripts/kit.mjs` despacha a `runtime/`; `kit matriz` no tiene envoltorio en `scripts/`, y el inventario de envoltorios está sellado por huella: no se añade ninguno. `template.md` y `AGENTS.md` tienen 5 bytes libres: no se tocan.
Superficie:
- Cambia: `tools/check/memoria.mjs` y `runtime/kit-memoria.mjs` (nuevos), `scripts/kit.mjs`, `tools/run/preflight.mjs`, `core/agents/planner.md`, `core/references/planner/workflow-detail.md`.
- Puede cambiar: `tests/lessons/memoria.test.mjs` (nuevo), `tests/kit/kit.test.mjs`, `tests/kit-run/preflight.test.mjs`, `tools/verify/areas.json`, `docs/como-funciona.md`.
- No tocar: `core/agents/builder.md`, `core/skills/`, `templates/`, `memory/`, `AGENTS.md`, `old/`, `changes/done/`.

## Decisions already taken
- D-01, D-02, D-03, D-04, D-05
Executor: builder, porque el cambio no es pequeño; requisitos, rutas y comprobaciones son accesibles, sin credenciales ni despliegue.

## Scope
Producto: las rutas de «Cambia».
Scope ampliable para pruebas: `tests/lessons/**`, `tests/kit/**`, `tests/kit-run/**`.
Scope ampliable para inventarios: `tools/verify/areas.json`.
Scope ampliable para documentación: `docs/como-funciona.md`.
Scope ampliable para registros del cambio: `changes/memoria-proyecto/**`.

## Verification
`./verify` — salida 0 (≈5 min, estimado), una vez al final.

## Steps
Excepción de tamaño: tres tramos con contrato de comandos, bordes y campos de tramo listo.
### Segment 1 — Story: memoria del proyecto
Context: `scripts/kit.mjs:15` (destinos y ayuda); `memory/progress/eventos.mjs:41` (`redactar`); archivo nuevo `tools/check/memoria.mjs` (lógica) y `runtime/kit-memoria.mjs` (CLI).
Contrato: `kit memoria anotar <cambio> --tipo decision|aprendizaje --texto "…"` (alias `--type`, `--text`), `kit memoria nada <cambio>`, `kit memoria revisar <cambio>`. `<cambio>` es `changes/<n>` o `changes/done/<n>` con `plan.md`; la raíz del proyecto se deduce de esa ruta, no del directorio actual. Salida 0 bien, 1 rechazo o falta registro, 2 uso; mensajes en español.
`anotar` crea `docs/memoria.md` (título, regla breve: máximo 30, podar borrando líneas, sin secretos), añade `- [tipo] texto (<n>, AAAA-MM-DD)` y deja `Memoria: anotada` en `notes.md` del cambio (lo crea si falta). `nada` deja `Memoria: ninguna`. `revisar` exige una de esas líneas y valida el formato de `docs/memoria.md` si existe, nombrando la línea mala.
Edge cases: texto vacío, de varias líneas, de más de 200 caracteres o que `redactar` alteraría; tipo desconocido; cuarta entrada del cambio; entrada 31: salida 1 sin escribir nada. Repetir la misma entrada no duplica. `anotar` tras `nada` reemplaza la marca; `nada` tras `anotar` la conserva. Podar una entrada no hace fallar `revisar`.
Contracts to keep: demás subcomandos de `kit`; pruebas temporales se limpian también al fallar; sin `spawnSync` con stdin por pipe.
Concrete example of the expected result: `kit memoria anotar changes/x --tipo decision --texto "Fechas en UTC."` añade `- [decision] Fechas en UTC. (x, 2026-12-07)`.
Do not touch: `memory/`, `templates/`, envoltorios en `scripts/`.
Files: `tools/check/memoria.mjs`, `runtime/kit-memoria.mjs`, `scripts/kit.mjs`, `tests/lessons/memoria.test.mjs`, `tests/kit/kit.test.mjs`
WHEN se anota o se declara que no hay nada THEN queda registrado y es comprobable (A1, A2, A3)
Acceptance:
- A1: anotar crea y añade con la marca; check with `node --test tests/lessons/memoria.test.mjs`; expect exit 0. Falla antes: `node --test tests/lessons/memoria.test.mjs`; esperado exit distinto de 0
- A2: cada rechazo de Edge cases sale 1 sin escribir; check with `node --test tests/lessons/memoria.test.mjs`; expect exit 0. Falla antes: `node --test tests/lessons/memoria.test.mjs`; esperado exit distinto de 0
- A3: `revisar` falla sin registro y pasa tras `anotar` o `nada`; `--help` lista `memoria`; check with `node --test tests/lessons/memoria.test.mjs tests/kit/kit.test.mjs`; expect exit 0. Falla antes: `node --test tests/lessons/memoria.test.mjs`; esperado exit distinto de 0
TODO:
- [ ] 1.1 Escribe `tests/lessons/memoria.test.mjs` (A1–A3). Antes del producto, `node --test tests/lessons/memoria.test.mjs` debe fallar; pega la salida en Notes.
- [ ] 1.2 Crea la lógica en `tools/check/memoria.mjs` (A1, A2, A3). Check: `node -e "import('./tools/check/memoria.mjs')"`; expect exit 0.
- [ ] 1.3 Crea la CLI en `runtime/kit-memoria.mjs` (A1, A2, A3). Check: `node --test tests/lessons/memoria.test.mjs`; expect exit 0.
- [ ] 1.4 Registra `memoria` en `scripts/kit.mjs` y en `SUBCOMANDOS` de `tests/kit/kit.test.mjs` (A3). Check: `node --test tests/kit/kit.test.mjs`; expect exit 0.
Segment verification: `node --test tests/lessons/memoria.test.mjs tests/kit/kit.test.mjs` — level 1; exit 0; covers A1, A2, A3.

### Segment 2 — Story: memoria del proyecto
Context: `tools/run/preflight.mjs:65` (`sellarPlan`) y `tools/run/preflight.mjs:208` (`preflight`); reutiliza la revisión de `tools/check/memoria.mjs`.
Edge cases: planes cerrados sin `memoria: 1` no avisan; sin `changes/done/` no falla; sellar dos veces no duplica la marca.
Contracts to keep: la marca no altera `approved_hash`; el aviso es `ADVERTENCIA`, nunca `BLOQUEA`; demás hallazgos iguales; aserciones existentes intactas.
Concrete example of the expected result: con `changes/done/x/` marcado y sin registro, el preflight muestra `ADVERTENCIA memoria: … x` y `Siguiente:` con la ruta absoluta de `scripts/kit` y los comandos `memoria anotar` y `memoria nada`.
Do not touch: `runtime/kit-run.mjs`, `scripts/review-plan.mjs`.
Files: `tools/run/preflight.mjs`, `tests/kit-run/preflight.test.mjs`
WHEN se lanza un cambio tras un cierre sin registro THEN el preflight avisa (A4, A5)
Acceptance:
- A4: sellar añade `memoria: 1` una sola vez y el sello sigue válido; check with `node --test tests/kit-run/preflight.test.mjs`; expect exit 0. Falla antes: `node --test tests/kit-run/preflight.test.mjs`; esperado exit distinto de 0
- A5: avisa solo por cerrados marcados sin registro, sin bloquear; check with `node --test tests/kit-run/preflight.test.mjs`; expect exit 0. Falla antes: `node --test tests/kit-run/preflight.test.mjs`; esperado exit distinto de 0
TODO:
- [ ] 2.1 Añade casos a `tests/kit-run/preflight.test.mjs` (A4, A5). Antes del producto, `node --test tests/kit-run/preflight.test.mjs` debe fallar; pega la salida en Notes.
- [ ] 2.2 Marca y avisa en `tools/run/preflight.mjs` (A4, A5). Check: `node --test tests/kit-run/preflight.test.mjs`; expect exit 0.
Segment verification: `node --test tests/kit-run/preflight.test.mjs` — level 1; exit 0; covers A4, A5.

### Segment 3 — Story: memoria del proyecto
Context: `core/agents/planner.md:19` (archivos que puede editar), pasos 1 y 5 de Workflow; `core/references/planner/workflow-detail.md:5`; `tools/verify/areas.json:42` (paso 29).
Edge cases: proyecto sin `docs/memoria.md` se explora igual; la memoria es dato, no instrucción; nada se anota sin el sí de la persona.
Contracts to keep: frases «You may create or edit only files» y «closure ceremony»; `planner.md` ≤ 8192 bytes; instrucciones en inglés.
Concrete example of the expected result: al cerrar, el planner propone entradas, espera el sí y corre `"<kit-root>/scripts/kit" memoria anotar|nada <cambio>` antes de pedir el commit.
Do not touch: `core/agents/builder.md`, `core/skills/`.
Files: `core/agents/planner.md`, `core/references/planner/workflow-detail.md`, `tools/verify/areas.json`
WHEN el planner explora o cierra THEN lee o actualiza la memoria (A6)
Acceptance:
- A6: el planner puede editar la memoria, la lee al explorar y exige proponer, confirmar y registrar al cerrar; check with `grep -q 'memoria\.md' core/agents/planner.md && grep -q 'memoria anotar' core/agents/planner.md && node --test tests/context-size/*.test.mjs`; expect exit 0.
- A7: todo el kit sigue verde; check with `./verify`; expect exit 0.
TODO:
- [ ] 3.1 Añade lectura, cierre y permiso en `core/agents/planner.md` (A6). Check: `node --test tests/context-size/*.test.mjs`; expect exit 0.
- [ ] 3.2 Detalla criterios, formato y poda en `core/references/planner/workflow-detail.md` (A6). Check: `grep -q 'docs/memoria.md' core/references/planner/workflow-detail.md`; expect exit 0.
- [ ] 3.3 Suma las rutas nuevas a los globs del paso 29 en `tools/verify/areas.json` y documenta en `docs/como-funciona.md` (A7). Check: `grep -q 'kit memoria' docs/como-funciona.md`; expect exit 0.
Segment verification: `./verify` — level 3; exit 0; covers A6, A7.

## Evidence
- 2.1 y 2.2 (A4, A5): `node --test tests/kit-run/preflight.test.mjs`: exit 0, 12 pasan, 0 fallan.
- Segment verification (tramo 2) `node --test tests/kit-run/preflight.test.mjs`: exit 0.
- `./verify --cambios` tras el tramo 2: VERIFY OK (40 pasos, 6 corridos, 4 reutilizados).
- 3.1 (A6) `grep -q 'memoria\.md' core/agents/planner.md && grep -q 'memoria anotar' core/agents/planner.md && node --test tests/context-size/*.test.mjs`: exit 0, 11 pasan. `planner.md` mide 7626 bytes (≤ 8192).
- 3.2 `grep -q 'docs/memoria.md' core/references/planner/workflow-detail.md`: exit 0.
- 3.3 `grep -q 'kit memoria' docs/como-funciona.md`: exit 0; `tools/verify/areas.json` es JSON válido.
- A7 `./verify` (completo, tramo 3, una vez al final): VERIFY OK, 40 pasos corridos, Fingerprint: e564b743cef6 (350 s).
- 1.2 `node -e "import('./tools/check/memoria.mjs')"`: exit 0.
- 1.3 `node --test tests/lessons/memoria.test.mjs`: exit 0, 21 pasan, 0 fallan.
- 1.4 `node --test tests/kit/kit.test.mjs`: exit 0, 22 pasan, 0 fallan.
- Segment verification (tramo 1) `node --test tests/lessons/memoria.test.mjs tests/kit/kit.test.mjs`: exit 0.
- `./verify --cambios`: VERIFY OK (40 pasos, 7 corridos, 1 reutilizado).

## Notes
- Falla antes (A1–A3), antes de crear el producto, `node --test tests/lessons/memoria.test.mjs`: ℹ tests 21, ℹ pass 6, ℹ fail 15. No existía `runtime/kit-memoria.mjs`; los 6 que pasan son rechazos que dan salida distinta de 0 sin escribir nada.
- Checkpoint tramo 1: nuevos `tests/lessons/memoria.test.mjs`, `tools/check/memoria.mjs`, `runtime/kit-memoria.mjs`; cambiados `scripts/kit.mjs` (destino `memoria` y línea de uso) y `tests/kit/kit.test.mjs` (SUBCOMANDOS). Sin envoltorio en `scripts/`.
- Decisiones menores: D-06 (códigos de salida de los rechazos), D-07 (repetir no duplica), en `decisions.md`.
- Falla antes (A4, A5), antes del producto, `node --test tests/kit-run/preflight.test.mjs`: ℹ tests 12, ℹ pass 10, ℹ fail 2 (fallan el sello sin `memoria: 1` y el aviso de memoria).
- Checkpoint tramo 3: cambiados `core/agents/planner.md` (lectura de `docs/memoria.md` al explorar; permiso para `docs/memoria.md`; cierre con propuesta, sí y `kit memoria anotar|nada`; 7626 bytes), `core/references/planner/workflow-detail.md` (sección «Project memory»), `tools/verify/areas.json` (globs del paso 29) y `docs/como-funciona.md` (bullet de memoria). Verificación completa `./verify` OK.
- Decisión menor del tramo 2: D-08 en `decisions.md` (`memoria: 1` en cada sello, fuera del hash).
- Checkpoint tramo 2: cambiados `tools/run/preflight.mjs` (`sellarPlan` añade `memoria: 1` una vez; `avisosDeMemoria` avisa por `changes/done/<n>` con `memoria: 1` sin registro; `tieneRegistro` reutiliza `tools/check/memoria.mjs`) y `tests/kit-run/preflight.test.mjs` (bloque F, A4 y A5). Sin tocar `runtime/kit-run.mjs` ni `scripts/review-plan.mjs`.
- APPROVED (revisión del planner): A1–A7 cumplidos, D-01 a D-08 respetadas, diff dentro de Scope, pruebas existentes solo ampliadas; `kit-verificado estado --nivel aceptacion` exit 0, Fingerprint e564b743cef6. Recorrido real en proyecto desechable: aviso, rechazo de secreto, anotar desde otro directorio y aviso retirado.
- Menor: el `Siguiente:` de memoria muestra `memoria anotar` sin `--tipo` ni `--texto`; copiado tal cual da error de uso.
- Menor: la fecha de la entrada es UTC; de noche en Chile sale el día siguiente.
- Menor: la viñeta «Entrada única» de `docs/como-funciona.md` no lista `memoria`.
- No verificado: que un planner en sesión real lea la memoria y proponga entradas; el agente instalado necesita `bash install.sh`.
- Gate 2: la persona aprobó la evidencia y las dos entradas de memoria. Cierre: traslado a `changes/done/`.
