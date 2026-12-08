---
status: done
format: 2
cobertura: 1
avance: 1
tramo-listo: 1
prueba-primero: 1
branch: fix/huella-contenido
base: main
repos: [.]
executor: builder
type: code
approved_hash: dd507d3e5cbf7398
memoria: 1
---
# La huella de verify incluye el contenido del commit actual

## Goal
Que `kit-verificado.mjs estado` deje de responder «ya verificado» cuando el código confirmado en `HEAD` cambió (pull, cambio de rama, merge), aunque el árbol esté limpio.

## Request
1. «incluir el commit en la huella», sumando el contenido y no el identificador (D-01).

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1, A2, A3 | done | segment 1 |

## Exploration
Hoy la huella suma `git status`, `git diff HEAD` y los archivos sin seguimiento. Con el árbol limpio las tres entradas van vacías: da `e3b0c44298fc` en cualquier commit.

Superficie:
- Cambia: `core/skills/diagnose/scripts/fingerprint.mjs`, `tests/diagnosis-suggests/fingerprint-reference.mjs`, `tests/ya-verificado/ya-verificado.test.mjs`, `core/contracts/verification.md`, `docs/implementacion.md`, `docs/como-funciona.md`, `tests/README.md`.
- Puede cambiar: ningún otro.
- No tocar: `scripts/kit-verificado.mjs` y `core/skills/diagnose/scripts/result.mjs` (solo llaman a `fingerprintCurrent`); `tools/run/tree-fingerprint.mjs` (otra huella, D-02); `tools/verify/fingerprint-module.test.mjs` y `tests/diagnosis-suggests/fingerprint.test.mjs` (deben seguir pasando sin editarlos).

## Decisions already taken
- D-01, D-02
- Executor: builder, because es riesgo alto (toca la verificación) y nadie pidió ejecución del planner.

## Scope
`core/skills/diagnose/scripts/fingerprint.mjs`, `tests/diagnosis-suggests/fingerprint-reference.mjs`, `tests/ya-verificado/ya-verificado.test.mjs`, `core/contracts/verification.md`, `docs/implementacion.md`, `docs/como-funciona.md`, `tests/README.md`.

## Verification
`./verify` — completo, exit 0.

## Steps
### Segment 1 — Story: un commit con otro contenido obliga a verificar de nuevo
Context: `core/skills/diagnose/scripts/fingerprint.mjs:36` (`fingerprintCurrent`); `tests/diagnosis-suggests/fingerprint-reference.mjs:13` (referencia independiente); `tests/ya-verificado/ya-verificado.test.mjs:21` (`repo`, arma commits con `write-tree`, `commit-tree`, `update-ref`); `core/contracts/verification.md:16` (fórmula).
Fórmula: antes de `status` y `diff`, sumar cada entrada de `git ls-tree -r -z --full-tree HEAD` cuya ruta no empiece con `changes/`, terminada en NUL y sin alterar sus bytes. El resto no cambia.
Edge cases: sin `HEAD` (`git rev-parse -q --verify HEAD` falla) no se suma nada; si `HEAD` existe y `ls-tree` falla, la huella es `null`, nunca una huella sin contenido; una carpeta como `docs/changes/` sí cuenta.
Contracts to keep: `fingerprintCurrent(carpeta)` devuelve 12 hex o `null`; el módulo no importa nada fuera de la skill; `stdio` de entrada en `ignore`; formato de `resultado.json`; el contrato conserva los comandos `status` y `diff HEAD` citados.
Concrete example of the expected result: verificado en el commit A, árbol limpio en el commit B con `src/app.js` distinto → `verificar: motivo=huella_distinta`, exit 1. Commit B con el mismo contenido, o que solo cambia `changes/` → `ya verificado`, exit 0.
Do not touch: `scripts/`, `tools/`, `runtime/`, `verify`.
Files: `core/skills/diagnose/scripts/fingerprint.mjs`, `tests/diagnosis-suggests/fingerprint-reference.mjs`, `tests/ya-verificado/ya-verificado.test.mjs`
WHEN el contenido de `HEAD` cambia con el árbol limpio THEN `estado` pide verificar (A1).
WHEN se calcula la huella THEN módulo, referencia y pruebas anteriores coinciden (A2).
WHEN alguien lee el contrato o la documentación THEN describen la nueva entrada (A3).
Acceptance:
- A1: commit con otro contenido da exit 1; mismo contenido, o solo `changes/`, da exit 0; módulo y referencia coinciden; check with `node --test --test-name-pattern="contenido de HEAD" tests/ya-verificado/ya-verificado.test.mjs`; expect exit 0. Falla antes: `node --test --test-name-pattern="contenido de HEAD" tests/ya-verificado/ya-verificado.test.mjs`; esperado exit distinto de 0
- A2: las pruebas existentes de la huella siguen verdes (suite general sin pruebas nuevas o modificadas); check with `node --test tests/diagnosis-suggests/fingerprint.test.mjs tools/verify/fingerprint-module.test.mjs`; expect exit 0.
- A3: contrato y documentación nombran la entrada nueva; check with `grep -q 'ls-tree' core/contracts/verification.md && grep -q 'HEAD' docs/implementacion.md`; expect exit 0.
TODO:
- [ ] 1.1 En `tests/ya-verificado/ya-verificado.test.mjs` añadir la prueba «contenido de HEAD» con los casos de A1, usando `commit-tree -p HEAD` (A1). Check: `node --check tests/ya-verificado/ya-verificado.test.mjs`; expect exit 0.
- [ ] 1.2 Antes de editar el módulo, correr la prueba de `tests/ya-verificado/ya-verificado.test.mjs` (A1): debe fallar; pegar la salida en Notes. Check: `node --test --test-name-pattern="contenido de HEAD" tests/ya-verificado/ya-verificado.test.mjs`; expect exit distinto de 0.
- [ ] 1.3 Aplicar la fórmula en `core/skills/diagnose/scripts/fingerprint.mjs` y `tests/diagnosis-suggests/fingerprint-reference.mjs`, sin que una importe a la otra (A1, A2). Check: `node --test tests/ya-verificado/ya-verificado.test.mjs tools/verify/fingerprint-module.test.mjs`; expect exit 0.
- [ ] 1.4 Actualizar «Fingerprint» en `core/contracts/verification.md` (A3). Check: `grep -q 'ls-tree' core/contracts/verification.md`; expect exit 0.
- [ ] 1.5 En `docs/implementacion.md`, `docs/como-funciona.md` y `tests/README.md` decir que la huella suma el contenido de `HEAD` sin `changes/` (A3). Check: comando de A3; expect exit 0.
Segment verification: `node --test tests/ya-verificado/ya-verificado.test.mjs tests/diagnosis-suggests/fingerprint.test.mjs tools/verify/fingerprint-module.test.mjs && grep -q 'ls-tree' core/contracts/verification.md` — level 1; exit 0; covers A1, A2, A3.

## Evidence
- 1.1: `node --check tests/ya-verificado/ya-verificado.test.mjs` → exit 0.
- 1.3 (A1, A2): `node --test tests/ya-verificado/ya-verificado.test.mjs tools/verify/fingerprint-module.test.mjs` → exit 0, 15 pass.
- A1: `node --test --test-name-pattern="contenido de HEAD" tests/ya-verificado/ya-verificado.test.mjs` → exit 0 tras el cambio del módulo (la prueba falló antes, ver Notes).
- A2: `node --test tests/diagnosis-suggests/fingerprint.test.mjs tools/verify/fingerprint-module.test.mjs` → exit 0, 6 pass.
- 1.4 (A3): `grep -q 'ls-tree' core/contracts/verification.md` → exit 0.
- 1.5 (A3): `grep -q 'ls-tree' core/contracts/verification.md && grep -q 'HEAD' docs/implementacion.md` → exit 0.
- Segment verification: `node --test tests/ya-verificado/ya-verificado.test.mjs tests/diagnosis-suggests/fingerprint.test.mjs tools/verify/fingerprint-module.test.mjs && grep -q 'ls-tree' core/contracts/verification.md` → exit 0, 18 pass.
- Verification: `./verify` → exit 0, `VERIFY OK`, 40 pasos, 15 corridos y 25 reutilizados.
Fingerprint: a3494c9fe134

## Notes
- Cambios: `core/skills/diagnose/scripts/fingerprint.mjs`, `tests/diagnosis-suggests/fingerprint-reference.mjs`, `tests/ya-verificado/ya-verificado.test.mjs`, `core/contracts/verification.md`, `docs/implementacion.md`, `docs/como-funciona.md`, `tests/README.md`. Sin decisiones nuevas en `decisions.md`; se aplicaron D-01 y D-02 del plan.
- `./verify --cambios` previo también pasó (exit 0).
- 1.2 Falla antes (antes de editar el módulo), `node --test --test-name-pattern="contenido de HEAD" tests/ya-verificado/ya-verificado.test.mjs` → exit 1, `ℹ fail 1`. Salida relevante: «✖ la huella cambia con el contenido de HEAD aunque el árbol esté limpio»; «AssertionError [ERR_ASSERTION]: Fingerprint: e3b0c44298fc / ya verificado: nivel=aceptacion fase=verify / 0 !== 1» en `ya-verificado.test.mjs:265`. Falla por el motivo esperado: con HEAD distinto el estado sigue «ya verificado».
- Revisión final (planner, 2026-12-08): APPROVED. A1, A2 y A3 cumplidos (D-01; D-02 respetada); diff dentro de Scope y sin pruebas existentes alteradas; `kit-verificado.mjs estado --nivel aceptacion` → exit 0, `a3494c9fe134`, igual que Evidence.
- Menor, cerrado: la prueba «contenido de HEAD» no compara módulo y referencia; esa igualdad la cubren pruebas existentes con `HEAD`.
- Menor, abierto: el observador no dejó `runs.jsonl` para esta corrida; causa sin investigar.
