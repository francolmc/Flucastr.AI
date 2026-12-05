---
status: done
format: 2
cobertura: 1
branch: fix/corregir-verify-8d
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: de6cc890b5343c3a
---
# Corregir la referencia de 8d

## Goal
Restablecer la comprobación de executor de `./verify` sin debilitar sus exigencias ni su prueba negativa.

## Request
1. Buscar `claude-builder` en `planning.md` y mantener las otras cinco comprobaciones y el mensaje de éxito.
2. Aislar la prueba negativa copiando `planning.md` al fixture.
3. Ejecutar `./verify` completo y las pruebas de tamaño; informar última línea y resultado de runs.jsonl.
4. Corregir exclusivamente las tres llamadas síncronas señaladas en paso 19 sin cambiar el comportamiento de preflight; pausar si falla otro paso.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: Ruta correcta y otras comprobaciones intactas | done | segment 1 |
| 2 | A1: Fixture negativo aislado | done | segment 1 |
| 3 | A2: Verificación completa, pruebas de tamaño y evidencia | done | segment 1 |
| 4 | A3: stdin seguro en las tres llamadas de preflight | done | segment 1 |

## Exploration
`grep -n 'claude-builder' core/references/planner/planning.md` encontró la frase en línea 18. `verify:72` carga el archivo de alcance. La persona confirmó un solo repositorio.
Superficie: Cambia: `tools/verify/operating-contract.sh`, `tools/run/preflight.mjs`, `tests/kit-run/preflight.test.mjs`. Puede cambiar: registros de `changes/corregir-verify-8d/`. No tocar: `verify`, `core/agents/planner.md`, `core/references/planner/planning.md`, `tests/context-size/` y demás archivos de producto. Paso 19 señaló llamadas en preflight líneas 97 y 197 y su prueba línea 116; conservan captura de stdout y stderr.

## Decisions already taken
Executor: builder, porque la petición lo exige y modificar verify no es un cambio pequeño; requisitos, contexto y comprobaciones están disponibles, sin credenciales ni despliegue.

## Scope
`tools/verify/operating-contract.sh`, `tools/run/preflight.mjs` y `tests/kit-run/preflight.test.mjs`. En los dos últimos solo corregir las tres llamadas síncronas señaladas, usando `tools/spawn/sync-seguro.mjs` o stdio ignore/inherit para stdin sin cambiar comportamiento ni debilitar pruebas. Registros del cambio en `changes/corregir-verify-8d/`. `core/references/planner/planning.md` y `tools/spawn/sync-seguro.mjs` son solo lectura.

## Verification
`./verify` — completo, sin `--cambios`, salida final `VERIFY OK` y exit 0; además `node --test tests/context-size/*.test.mjs` — exit 0. Registrar comandos y resultados en Notes, incluida la última línea de verify.

## Steps
### Segment 1 — Story: la comprobación 8d valida la ubicación actual
Files: `tools/verify/operating-contract.sh`, `tools/run/preflight.mjs`, `tests/kit-run/preflight.test.mjs`
WHEN se ejecuta 8d THEN detecta los seis requisitos y rechaza la copia aislada sin `executor:` (A1).
Acceptance:
- A1: `claude-builder` se busca en `core/references/planner/planning.md`, incluido en `$eneg`; las otras cinco exigencias, negativa y mensaje de éxito permanecen intactos. Check: `git diff -- tools/verify/operating-contract.sh`; expect cambios limitados.
- A2: Las pruebas de tamaño pasan. Check: `node --test tests/context-size/*.test.mjs`; expect exit 0.
- A3: Las tres llamadas no usan stdin pipe y conservan captura y comportamiento. Check: `node tests/spawn-seguro/estatico.mjs && node --test tests/kit-run/preflight.test.mjs`; expect exit 0.
TODO:
- [x] Confirmar referencia (A1). Check: `grep -n 'claude-builder' core/references/planner/planning.md`; expect coincidencia; si falta, localizarlo e interrumpir sin editar.
- [x] Cambiar búsqueda y copiar referencia en fixture de `tools/verify/operating-contract.sh` (A1). Check: `git diff -- tools/verify/operating-contract.sh`; expect las otras cinco exigencias y el mensaje intactos.
- [x] Corregir tres llamadas en `tools/run/preflight.mjs` y `tests/kit-run/preflight.test.mjs` (A3). Check: `node tests/spawn-seguro/estatico.mjs && node --test tests/kit-run/preflight.test.mjs`; expect exit 0 y comportamiento intacto.
- [x] Comprobar `tools/verify/operating-contract.sh` y registrar resultado (A2). Check: `node --test tests/context-size/*.test.mjs` (≈1 min); expect exit 0.
Segment verification: `node --test tests/context-size/*.test.mjs && ./verify` — nivel 3, completo (≈10 min); exit 0 y última línea `VERIFY OK`; covers A1, A2, A3. Registrar última línea y resultado en Notes. Si falla otro paso distinto del 19, pausar y reportar paso y causa sin ampliar alcance.

## Evidence
- Confirmar referencia (A1): `grep -n 'claude-builder' core/references/planner/planning.md` — coincidencia en línea 18.
- Cambiar búsqueda y aislar fixture (A1): `git diff -- tools/verify/operating-contract.sh` — confirma referencia a `core/references/planner/planning.md`, copia de dicha referencia dentro del fixture negativo y ninguna modificación de las otras cinco comprobaciones ni del mensaje de éxito.
- Pruebas de tamaño (A2): `node --test tests/context-size/*.test.mjs` — exit 0; 11 tests pasaron, 0 fallaron.
- Tres llamadas síncronas (A3): `node tests/spawn-seguro/estatico.mjs && node --test tests/kit-run/preflight.test.mjs` — exit 0; 41 llamadas revisadas, 7 tests pasaron, 0 fallaron; stdin ignore y stdout/stderr permanecen capturados.
- Verificación segmental: `node --test tests/context-size/*.test.mjs && ./verify` — exit 0; 11 tests de tamaño pasaron, 0 fallaron; última línea `VERIFY OK`; Fingerprint: a15a56d3927f.

## Notes
- Revisión planner: `./verify --sin-cache` exit 0, 40 pasos corridos, 0 reutilizados; última línea `VERIFY OK`; Fingerprint: a15a56d3927f. `git diff --check` exit 0. A1, A2 y A3 revisados con diff y Evidence; `kit check` no reconoce sus comandos (exit 3) y `kit close` no reconoce el formato de Evidence (exit 1); revisión manual realizada. `kit scope` indica dos avisos por archivos explícitamente de solo lectura, sin errores.
- Checkpoint segmento 1: cambió `tools/verify/operating-contract.sh`; la búsqueda `claude-builder` apunta a `core/references/planner/planning.md` y el fixture negativo copia ese archivo. `node --test tests/context-size/*.test.mjs` pasó (11/11).
- Segment verification ejecutada exactamente: `node --test tests/context-size/*.test.mjs && ./verify`; pruebas de tamaño pasaron; `./verify` falló en el paso 19 por tres findings de `spawnSync` con stdin potencialmente pipe en `tools/run/preflight.mjs:97,197` y `tests/kit-run/preflight.test.mjs:116`, fuera de Scope. Última línea real de `./verify`: `VERIFY FALLO: paso 19 (exit 1); detalle en pruebas/.temporales/verify.log`. No repetí `./verify` ni cambié archivos fuera de Scope. No existe `changes/corregir-verify-8d/runs.jsonl`; el resultado de bloqueo fue registrado por `kit-nota` en `progress.jsonl`.
- Continuación del segmento 1: corregidas únicamente las tres llamadas identificadas del paso 19 con stdin `ignore` y stdout/stderr en `pipe`; el test estático y las 7 pruebas de preflight pasaron. La verificación segmental completa pasó (29 pasos corridos, 11 reutilizados; 234 s), última línea `VERIFY OK`; Fingerprint: a15a56d3927f. `changes/corregir-verify-8d/runs.jsonl` conserva el registro anterior `PAUSED` (motivo `scope`) de la ejecución que encontró el paso 19; no lo edité, y el resultado de esta continuación queda en Evidence.
