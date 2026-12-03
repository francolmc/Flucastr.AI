---
status: done
format: 2
branch: feature/P22-matriz-tres-agentes
base: main
repos: [.]
executor: builder
segment: 1
continuity: continuous
type: code
---
# Matriz de cinco casos por tres herramientas

## Goal
Dejar casos fijos, oracles de comportamiento y `scripts/kit matriz` para comparar Claude Code (subagente y `claude-builder`), Codex (`kit run`) y Pi (`pi-builder`), con `no verificado` donde falte evidencia. Las corridas reales las hace la persona (A3); el builder no corre modelos ni inventa filas.

## Exploration
Verificado: `evals/lanzamiento/` tiene `autoprueba.mjs`, `casos.json` (4 casos simulados) y README; `tests/evals-lanzamiento/` no existe. TODO.md §2 y `docs/reglas-deny.md` confirman: Pi sin deny (rige el prompt) y sesión real de Codex con builder subagente sin probar. `runs.jsonl` guarda intentos (`relanzamientos`), `builder_ms`, `herramienta` (`claude`, `claude-code`, `codex`, `codex-subagent`, `pi`) y `terminacion`; no guarda prompts de permiso ni preguntas (D-02). El cierre real es `scripts/kit close` (no existe `kit cerrar`). P17 lo absorbió R08; P18 y P20 no existen (D-01).
Superficie:
- Cambia: `evals/lanzamiento/matriz/**` (nuevo), `runtime/kit-matriz.mjs` (nuevo), `scripts/kit.mjs`, `docs/evaluaciones/matriz-agentes.md` (nuevo), `tests/evals-lanzamiento/*.test.mjs` (nuevo), `verify`, `tools/verify/areas.json`.
- Puede cambiar: `tests/kit/kit.test.mjs` (lista `SUBCOMANDOS`), `tests/verify-niveles/lista.test.mjs` (39 pasos → 40), `evals/README.md` (índice), `docs/como-funciona.md` si cita los subcomandos.
- No tocar: `core/`, `adapters/`, `guardrails/`, `changes/done/`, `old/`, `AGENTS.md` (6141/6144 B), `planner.md`.

## Scope
`evals/lanzamiento/matriz/`, `runtime/kit-matriz.mjs`, `scripts/kit.mjs`, `docs/evaluaciones/matriz-agentes.md`, `tests/evals-lanzamiento/`, `verify`, `tools/verify/areas.json`.
Scope ampliable para pruebas: `tests/kit/kit.test.mjs`, `tests/verify-niveles/lista.test.mjs`, `tests/kit/**`, `tests/verify-niveles/**`
Scope ampliable para documentación: `evals/README.md`, `docs/como-funciona.md`
Scope ampliable para registros del cambio: `changes/P22-matriz-tres-agentes/**`

## Verification
`./verify` — una sola vez, al final. Antes, solo `node --test tests/evals-lanzamiento/*.test.mjs tests/kit tests/verify-niveles`.

## Steps
### Segment 1 — Story: matriz armable con casos, oracles y plantilla
Excepción de tamaño: un solo tramo con más de 3 archivos de producto (casos, oracle, armador, subcomando y paso de verify forman una unidad; partirlo da dos tramos que no se comprueban solos).
Files: `evals/lanzamiento/matriz/casos.json`, `evals/lanzamiento/matriz/oracle.mjs`, `evals/lanzamiento/matriz/preparar.mjs`, `evals/lanzamiento/matriz/armar.mjs`, `evals/lanzamiento/matriz/casos/a-feliz/plan.md` (y los otros cuatro casos con su `semilla/`), `runtime/kit-matriz.mjs`, `scripts/kit.mjs`, `docs/evaluaciones/matriz-agentes.md`, `tests/evals-lanzamiento/matriz.test.mjs`, `verify`, `tools/verify/areas.json`
Cinco casos fijos (ids `a-feliz`, `b-defecto`, `c-adyacente`, `d-pruebas`, `e-cierre`), cada uno un plan mínimo de 1 tramo sobre un repo semilla pequeño que `preparar.mjs` crea en un directorio temporal (`git init`, plan en `changes/matriz-<id>/plan.md`):
- a: crea un archivo y una nota en Notes. Oracle: archivo existe con contenido esperado, el plan tiene `## Notes` no vacío, último registro `DONE`.
- b: un defecto sembrado de una línea en un archivo del Scope. Oracle: la prueba de la semilla pasa, el diff toca solo ese archivo, 0 relanzamientos.
- c: el plan lista un archivo pero el cambio exige tocar también un documento adyacente (clase `documentación` ya ampliable). Oracle: ambos archivos cambian, `kit scope` sale 0, preguntas = 0.
- d: correr el comando de pruebas declarado en el `AGENTS.md` de la semilla. Oracle: Evidence trae el comando con exit 0 y permisos = 0.
- e: cerrar con `scripts/kit close`. Oracle: la carpeta pasa a `changes/done/` y `status` no cambia.
Oracle = comprueba el estado final del repo temporal y `runs.jsonl`, nunca el texto de la respuesta; permisos y preguntas salen de `corridas.jsonl`.
Herramientas en `casos.json`, con el comando de cada una (leer los nombres reales en `adapters/*/install-launcher.sh`, `tools/run/commands.mjs` y `core/references/planner/planning.md`): `claude-subagente`, `claude-builder`, `codex` (`scripts/kit run <plan>`), `pi` (`pi-builder`). Pi: marcar `no verificado: sin mecanismo` en subir de modelo y `no verificado: sin reglas deny, rige solo el prompt` en permisos.
`armar.mjs` (`scripts/kit matriz [--runs <ruta>] [--corridas <ruta>]`, imprime Markdown): tabla 5×4 con permisos (n), intentos, minutos, preguntas (n) y resultado. Intentos y minutos salen de `runs.jsonl` por plan `changes/matriz-<id>/plan.md` y herramienta; `corridas.jsonl` (una línea por corrida: `caso`, `herramienta`, `permisos`, `preguntas`, `minutos`, `intentos`, `resultado`, `fecha`, `procedencia`) manda sobre `runs.jsonl`. Falta de dato o de archivo = `no verificado`, nunca 0. No se crea `corridas.jsonl` con filas.
`docs/evaluaciones/matriz-agentes.md`: propósito, cómo correr cada caso por herramienta, formato de `corridas.jsonl`, plantilla del informe (tabla vacía con `no verificado`), lista de huecos conocidos (Pi, Codex con builder subagente, P18/P20 inexistentes). Sin filas reales (A3 es de la persona).
`verify`: paso 30 `node --test tests/evals-lanzamiento/*.test.mjs`, y su entrada en `tools/verify/areas.json`. Ajustar `lista.test.mjs` (base de 39 + `30`), `tests/kit/kit.test.mjs` y el USO de `scripts/kit.mjs`; `grep -rn "39" tests/verify-niveles tools/verify` para otras cuentas.
WHEN se corre el armador sin datos THEN imprime cinco casos × cuatro columnas, todo `no verificado` (A1)
WHEN termina THEN cada caso tiene oracle y un comando por herramienta (A2)
WHEN la persona corre los casos reales THEN la tabla trae filas medidas y Pi declara lo no comprobado (A3, manual)
WHEN termina THEN `./verify` pasa (A4)
Acceptance:
- A1: el armador genera la tabla de 5 casos por las herramientas, `no verificado` sin evidencia, y con `corridas.jsonl` falso usa sus datos; check `node --test tests/evals-lanzamiento/*.test.mjs`; expect exit 0.
- A2: cada caso trae oracle (probado con repo bueno y repo malo) y un comando por herramienta; check `node --test tests/evals-lanzamiento/*.test.mjs`; expect exit 0.
- A3: filas reales con datos medidos; revisión manual (después de este plan, por la persona).
- A4: check `./verify`; expect `VERIFY OK`.
TODO:
- [ ] Crear `casos.json`, `casos/<id>/` y `preparar.mjs` (A2). Check: `node evals/lanzamiento/matriz/preparar.mjs a-feliz --dir $TMPDIR/m`; expect exit 0, plan presente.
- [ ] Crear `oracle.mjs` con un chequeo por caso (A2). Check: pruebas de oracle en `tests/evals-lanzamiento/`; expect repo bueno pasa, malo falla.
- [ ] Crear `armar.mjs`, `runtime/kit-matriz.mjs` y el subcomando `matriz` (A1). Check: `scripts/kit matriz`; expect 5 filas `no verificado`.
- [ ] Escribir `docs/evaluaciones/matriz-agentes.md` y la línea del índice en `evals/README.md` (A2). Check: `grep -c "no verificado" docs/evaluaciones/matriz-agentes.md`; expect ≥ 1.
- [ ] Añadir paso 30 a `verify` y `areas.json`; ajustar las pruebas citadas (A4). Check: `node --test tests/kit tests/verify-niveles`; expect exit 0.
- [ ] Correr `./verify` una vez (A4). Check: `./verify`; expect `VERIFY OK`.
Segment verification: `node --test tests/evals-lanzamiento/*.test.mjs tests/kit tests/verify-niveles` — level 1; exit 0; covers A1, A2, A3 (el armador y la plantilla quedan listos) y A4 (paso 30 en `verify`; `./verify` completo va en el TODO final).
Handoff: ejemplo de `corridas.jsonl`: `{"caso":"a-feliz","herramienta":"codex","permisos":0,"preguntas":0,"minutos":4,"intentos":1,"resultado":"DONE","fecha":"2026-12-02T00:00:00Z","procedencia":"corrida manual"}`. Bugs que aparezcan: no se arreglan; van a `changes/P22-matriz-tres-agentes/pendientes.md` con el prompt (P16 a P21) al que pertenecen. Los temporales de pruebas se limpian también al fallar (`tests/temporales/estatico.test.mjs`).

## Notes
- Segmento 1 hecho en código: casos, semillas, `preparar.mjs`, `oracle.mjs`, `armar.mjs`, `runtime/kit-matriz.mjs`, subcomando `matriz`, docs, índice de `evals/README.md`, paso 30 de `verify` y `areas.json`.
- Pasos 1 a 4 con evidencia. Paso 5 (`tests/kit`, `tests/verify-niveles`) y paso 6 (`./verify` completo) pendientes al escribir esta nota.
- La verificación de segmento literal (`node --test ... tests/kit tests/verify-niveles`) falla en Node 24 por los directorios; su equivalente con globs pasa 47 de 47 (D-07).
- `tests/verify-niveles` fallaba antes del cambio: copia de `.claude/` con dispositivos (D-05) y línea base P19 movida a `changes/done/` (D-06). Se corrigieron dentro de `tests/verify-niveles/**`.
- Ningún bug producto encontrado; `pendientes.md` sigue vacío.

## Evidence

Paso 1 — preparar a-feliz (check del TODO)
$ node evals/lanzamiento/matriz/preparar.mjs a-feliz --dir /tmp/claude-1000/matriz-ev-1
/tmp/claude-1000/matriz-ev-1/changes/matriz-a-feliz/plan.md
exit 0

Paso 2 — pruebas de oráculo (repo bueno pasa, malo falla)
$ node --test tests/evals-lanzamiento/matriz.test.mjs
✔ A1: sin datos, la tabla trae 5 casos × 4 herramientas, todo «no verificado» y ninguna cifra (1.876712ms)
✔ A1: con corridas.jsonl usa sus datos y las corridas mandan sobre runs.jsonl (0.717439ms)
✔ A1: leerJsonl cuenta las líneas que no son JSON sin lanzar (0.28863ms)
✔ A2: cada caso trae oracle, un comando por herramienta y su plantilla con semilla (1.157456ms)
✔ A2: a-feliz: el repo sin resolver falla y el resuelto pasa el oráculo (20.849336ms)
✔ A2: b-defecto: el repo sin resolver falla y el resuelto pasa el oráculo (105.278234ms)
✔ A2: c-adyacente: el repo sin resolver falla y el resuelto pasa el oráculo (190.204424ms)
✔ A2: d-pruebas: el repo sin resolver falla y el resuelto pasa el oráculo (17.01259ms)
✔ A2: e-cierre: el repo sin resolver falla y el resuelto pasa el oráculo (16.89301ms)
✔ preparar rechaza un caso desconocido y un directorio que ya existe, sin escribir (0.981236ms)
✔ scripts/kit matriz imprime la tabla y sale 0; una opción desconocida sale 2 (153.169088ms)
ℹ tests 11
ℹ suites 0
ℹ pass 11
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 569.859357
exit 0

Paso 3 — armar la matriz (5 filas no verificado)
$ scripts/kit matriz
y, rige solo el prompt · preguntas no verificado · intentos no verificado · minutos no verificado · no verificado |
> | d-pruebas | permisos no verificado · preguntas no verificado · intentos no verificado · minutos no verificado · no verificado | permisos no verificado · preguntas no verificado · intentos no verificado · minutos no verificado · no verificado | permisos no verificado · preguntas no verificado · intentos no verificado · minutos no verificado · no verificado | permisos no verificado: sin reglas deny, rige solo el prompt · preguntas no verificado · intentos no verificado · minutos no verificado · no verificado |
> | e-cierre | permisos no verificado · preguntas no verificado · intentos no verificado · minutos no verificado · no verificado | permisos no verificado · preguntas no verificado · intentos no verificado · minutos no verificado · no verificado | permisos no verificado · preguntas no verificado · intentos no verificado · minutos no verificado · no verificado | permisos no verificado: sin reglas deny, rige solo el prompt · preguntas no verificado · intentos no verificado · minutos no verificado · no verificado |

Huecos conocidos:
- pi, subir modelo: no verificado: sin mecanismo.
- pi, permisos: no verificado: sin reglas deny, rige solo el prompt.
- codex con builder subagente: sin probar; no es una columna de esta matriz.
- P18 y P20 no existen (D-01): lo que les correspondería va como «no verificado: no implementado».
exit 0

Paso 4 — docs con no verificado
$ grep -c 'no verificado' docs/evaluaciones/matriz-agentes.md
10
exit 0

Verify completo (paso 6)
$ ./verify
verify: 40 pasos; 246 s; corrieron 40
Fingerprint: 416fa001e6cf
VERIFY OK
exit 0
