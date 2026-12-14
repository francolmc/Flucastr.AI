---
status: in progress
format: 2
cobertura: 1
tramo-listo: 1
prueba-primero: 1
branch: fix/lock-preflight-verificado
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: 63ef141e955969b3
memoria: 1
---
# B14: continuar con la marca local sin stash

## Goal
Evitar la solicitud innecesaria de stash cuando la única suciedad fuera del plan es la marca regular del kit nueva o modificada sin preparar, preservando cambios y bloqueos vecinos.

## Request
1. Completar B14 tras integrar el margen de contexto del builder, sin tocar Don Financio ni ocultar los intentos previos.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: excepción acotada, lanzamiento coherente y protección de cambios | done | segment 1 |

## Exploration
Copia limpia en `main` 9733626: PR #213 integró margen y corrigió el detector de temporales; `node --test tests/kit-run/preflight.test.mjs` pasó 13/13. B14 y comportamiento D-02 se acordaron antes. Los intentos previos están en `/home/franco/Codes/flucastr/Flucastr.AI/changes/preflight-lock-previo/` y `changes/contrato-lock-previo/` de ese mismo checkout, con cambios parciales sin verificar; son datos históricos de solo lectura, no mover ni alterar. Su prueba de cambio de tipo reprodujo el defecto. `tools/run/preflight.mjs:169` bloquea cualquier suciedad fuera de plan; `core/references/planner/launch.md:11` y la skill del builder exigen base limpia; `docs/preflight.md:12` documenta el flujo. No se accede a Don Financio.
Superficie: Cambia `tools/run/preflight.mjs`, `core/skills/execute-plan/SKILL.md`, `core/references/planner/launch.md`, `docs/preflight.md` y una prueba nueva. Dependientes: contratos de builder, context-size, preflight y doctor. No tocar instalador, doctor, tests existentes, datos de usuario ni scripts verify.

## Evaluation
La base ahora ofrece margen verificado para preservar literales sin abreviaciones destructivas. Aviso específico en lugar de ignorar toda suciedad; Git mantiene protección frente a sobrescritura. Riesgo alto porque cambia el lanzamiento. Las pruebas en repos temporales no acreditan el caso real de Don Financio.

## Decisions already taken
- D-01, D-02, D-03
- Executor: builder, porque cambia comportamiento operativo y requiere verificación completa; archivos, Git y pruebas están disponibles sin credenciales ni producción.

## Scope
`tools/run/preflight.mjs`, `core/skills/execute-plan/SKILL.md`, `core/skills/execute-plan/references/detalle.md` si hace falta para detallar la excepción con lectura obligatoria antes de iniciar, `core/references/planner/launch.md`, `docs/preflight.md`, nueva `tests/kit-run/preflight-lock-local.test.mjs` y registros `changes/lock-preflight-verificado/`. Los intentos anteriores y cualquier otro checkout son solo lectura; no modificar ni mover sus archivos. No tocar pruebas existentes, instalador, doctor, backlog, `verify` ni marca real; no stash, restore, reset, descarte o commit en repositorio de la persona.

## Verification
`node tests/builder-contract.mjs && node --test tests/contracts/coherence.test.mjs tests/context-size/*.test.mjs tests/kit-run/preflight-lock-local.test.mjs tests/kit-run/preflight.test.mjs tests/doctor/marca-proyecto.test.mjs && ./verify` — contratos y aceptación completa; exit 0.

## Steps
### Segment 1 — Story: permitir solo la marca local preservada
Context: `tools/run/preflight.mjs:169` evalúa estado; `core/references/planner/launch.md:11` y skill dirigen lanzamiento. Git local y repositorios temporales de prueba disponibles; limpiar temporales incluso al fallar. No mover pruebas existentes ni el historial anterior.
Edge cases: marca nueva y modificada; staging; borrado; cambio de tipo symlink a archivo; renombre o copia; symlink; otras rutas o suciedad junto a marca; rama existente, base desactualizada, errores Git y protección de Git ante sobrescritura. Solo estados `??` y ` M` de archivo regular son elegibles; bloquear todos los demás estados.
Contracts to keep: preservar bytes, índice, y cambios ajenos; advertir sin ocultar la marca; no pedir ni ejecutar stash automáticamente, nunca forzar cambio de rama; mantener bloqueos y literales de contrato, límite de contexto, instrucciones de seguridad y advertencia de comandos que ensucian el árbol. No debilitar pruebas existentes.
Concrete example of the expected result: en repo temporal con solo marca regular modificada sin preparar, preflight advierte y permite continuar; una marca de tipo cambiado o un segundo archivo bloquea; un cambio de rama permitido por Git preserva contenido e índice.
Do not touch: ver exclusiones en Scope.
Files: `tools/run/preflight.mjs`, `core/skills/execute-plan/SKILL.md`, `core/skills/execute-plan/references/detalle.md`, `core/references/planner/launch.md`, `docs/preflight.md`, `tests/kit-run/preflight-lock-local.test.mjs`.
WHEN la marca local es el único cambio fuera del plan THEN preflight y builder permiten avanzar con aviso y sin alterar cambios, con bloqueos vecinos intactos (A1).
Acceptance:
- A1: repos temporales prueban marca nueva y modificada, aviso, contenido e índice intactos, cambio de rama seguro y bloqueos vecinos incluyendo cambio de tipo; las guías permiten la misma excepción sin omitir las garantías existentes y se mantienen contratos y límite; check with `node --test tests/kit-run/preflight-lock-local.test.mjs tests/kit-run/preflight.test.mjs && node tests/builder-contract.mjs && node --test tests/contracts/coherence.test.mjs tests/context-size/*.test.mjs`; expect exit 0. Falla antes: `node --test tests/kit-run/preflight-lock-local.test.mjs`; esperado exit distinto de 0 tras crear la prueba y antes de implementar.
TODO:
- [ ] 1.1 Crear regresiones en `tests/kit-run/preflight-lock-local.test.mjs`; Check: `node --test tests/kit-run/preflight-lock-local.test.mjs`; expect exit distinto de 0 antes de implementar.
- [ ] 1.2 Implementar excepción y bloqueo de errores en `tools/run/preflight.mjs`; Check: `node --test tests/kit-run/preflight-lock-local.test.mjs tests/kit-run/preflight.test.mjs`; expect exit 0.
- [ ] 1.3 Alinear `core/skills/execute-plan/SKILL.md` e instrucciones, con detalle previo obligatorio si se usa referencia; Check: `node tests/builder-contract.mjs && node --test tests/contracts/coherence.test.mjs tests/context-size/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/kit-run/preflight-lock-local.test.mjs tests/kit-run/preflight.test.mjs && node tests/builder-contract.mjs && node --test tests/contracts/coherence.test.mjs tests/context-size/*.test.mjs` — level 1; exit 0; covers A1.

## Evidence
- 1.1: `node --test tests/kit-run/preflight-lock-local.test.mjs` — falló antes del ajuste por estado de porcelana esperado incorrectamente al hacer trim y porque consulta de rama fallida no bloqueaba; evidencia la necesidad de las regresiones; tras corregirlas, pasa.
- 1.2: `node --test tests/kit-run/preflight-lock-local.test.mjs tests/kit-run/preflight.test.mjs` — exit 0, 16/16; modificación acreditada con marca versionada y estado exacto ` M`, conservación de bytes/índice al cambiar de rama, ambos sentidos de cambio de tipo symlink/archivo bloqueados y fallos de consulta de rama/estado bloqueados.
- 1.3: `node tests/builder-contract.mjs && node --test tests/contracts/coherence.test.mjs tests/context-size/*.test.mjs` — exit 0; contratos y tamaños pasaron.
- Segmento: `node --test tests/kit-run/preflight-lock-local.test.mjs tests/kit-run/preflight.test.mjs && node tests/builder-contract.mjs && node --test tests/contracts/coherence.test.mjs tests/context-size/*.test.mjs` — exit 0.
- `./verify --cambios` — `VERIFY OK`, Fingerprint: 1b452d9be1b9.
- Verification completa: `node tests/builder-contract.mjs && node --test tests/contracts/coherence.test.mjs tests/context-size/*.test.mjs tests/kit-run/preflight-lock-local.test.mjs tests/kit-run/preflight.test.mjs tests/doctor/marca-proyecto.test.mjs && ./verify` — exit 0; suite 40/40 y `VERIFY OK`, Fingerprint: 1b452d9be1b9.

## Notes
- Revisión APPROVED: A1 y bordes revisados, incluidos ` M` real, cambio de tipo y errores Git; diff dentro de Scope y aceptación completa confirmada con fingerprint 1b452d9be1b9. Las pruebas no acreditan una sesión real Pi ni el estado de Don Financio.
- Segundo intento tras RETURNED: la prueba modificada crea commit solo en fixture temporal y verifica explícitamente ` M`; se agregó symlink versionado → archivo regular y comprobación de bloqueo ante errores de consulta de rama y estado Git. No se accedió al checkout histórico ni a Don Financio, y no hubo commit en el repositorio del proyecto.
- Checkpoint tramo 1: modificados `tools/run/preflight.mjs`, `core/skills/execute-plan/SKILL.md`, `core/references/planner/launch.md`, `docs/preflight.md`; añadida `tests/kit-run/preflight-lock-local.test.mjs`. Excepción exacta con aviso, sin mutaciones ni stash; bloqueos vecinos intactos. Contratos/context-size y verify --cambios pasaron.
- Durante las pruebas se ajustaron textos para satisfacer los contratos literales de `tools/verify`; luego verify --cambios pasó. No se ejecutó `./verify` completo, fuera del alcance del tramo 1. No se accedió al checkout histórico ni a Don Financio.
