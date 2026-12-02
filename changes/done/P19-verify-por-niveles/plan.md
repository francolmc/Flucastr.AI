---
status: done
format: 2
branch: feature/P19-verify-por-niveles
repos: [.]
executor: builder
segment: 2
continuity: continuous
type: code
---
# P19 — verify por niveles

## Goal
Que `./verify` deje de ser el cuello de botella: medir por paso, correr solo lo afectado (`--cambios`) y no repetir lo que ya pasó con las mismas entradas. El completo mantiene sus 39 pasos (D-04).

## Exploration
Hoy: 39 pasos, 209 s en `runs.jsonl` (13 corridas, ≈40 min); `paso()` solo imprime el encabezado; sin tiempos ni historial por paso (D-11). Huella global: `scripts/kit-verificado.mjs`. Topes: D-05.
Superficie:
- Cambia: `verify`, `tools/verify/envoltorio.sh`, `tools/verify/*.sh` (envolver cada cuerpo, D-08), `tools/verify/areas.json` y `tools/verify/pasos.mjs` (nuevos), `core/contracts/verification.md`, `docs/implementacion.md`, `core/skills/execute-plan/SKILL.md`, `scripts/review-plan.mjs`.
- Puede cambiar: `scripts/kit-verificado.mjs` (D-06), `tests/temporales/envoltorio.test.mjs` y `tests/review-plan/` (adyacentes).
- No tocar: `old/`, `changes/done/`, `AGENTS.md` (6136 de 6144), `planner.md`, `builder.md`, pruebas existentes sin debilitar.

## Scope
`verify`, `./verify`, `tools/verify/`, `scripts/kit-verificado.mjs`, `scripts/review-plan.mjs`, `core/contracts/verification.md`, `docs/implementacion.md`, `docs/glosario.md` (solo la prueba lo toca en un clon), `core/skills/execute-plan/SKILL.md`, `tests/verify-niveles/`, `pruebas/.temporales/`, `changes/P19-verify-por-niveles/`. Fuera de esto, a `changes/P19-verify-por-niveles/pendientes.md`.
Scope ampliable para pruebas: `tests/temporales/`, `tests/review-plan/`, `tests/context-size/`
Scope ampliable para envoltorios: `tools/verify/envoltorio.sh`.
Scope ampliable para registros del cambio: `changes/P19-verify-por-niveles/**`.

## Verification
`./verify` completo una sola vez al final (más la base del tramo 1, D-03); luego `grep -oE '^== [0-9]+[a-z]*\.' pruebas/.temporales/verify.log | diff - changes/P19-verify-por-niveles/pasos-antes.txt` vacío y `wc -c core/agents/planner.md AGENTS.md core/agents/builder.md core/skills/execute-plan/SKILL.md`. Durante el trabajo solo `node --test tests/verify-niveles/`.

## Steps
### Segment 1 — Story: medir y correr por área
Excepción de tamaño: envolver los 39 cuerpos toca ~18 archivos de `tools/verify/` con el mismo cambio mecánico.
Files: `verify`, `tools/verify/envoltorio.sh`, `tools/verify/areas.json`, `tools/verify/pasos.mjs`, `tools/verify/agent-resolution.sh`, `tools/verify/codex-launcher.sh`, `tools/verify/codex-negative.sh`, `tools/verify/docker-observer.sh`, `tools/verify/install-help.sh`, `tools/verify/install-simulation.sh`, `tools/verify/launchers.sh`, `tools/verify/migration-contract.sh`, `tools/verify/migration.sh`, `tools/verify/models.sh`, `tools/verify/names-migration.sh`, `tools/verify/offline-selftests.sh`, `tools/verify/project-permissions.sh`, `tools/verify/segment-contract.sh`, `tools/verify/skills.sh`, `tools/verify/small-change-contract.sh`, `tools/verify/usage-and-run.sh`, `tools/verify/workspace-contracts.sh`, `tests/verify-niveles/escenarios.test.mjs`, `tests/verify-niveles/areas.test.mjs`, `tests/verify-niveles/tabla.test.mjs`
WHEN solo cambian archivos de docs/ THEN `./verify --cambios` corre ≤5 pasos y termina en ≤30 s (A1)
WHEN cambia guardrails/ THEN corre los pasos de permisos (6, 6b, 25) y no 3f ni 3h (A2)
WHEN termina cualquier corrida THEN `pruebas/.temporales/verify.log` cierra con la duración de cada paso (D-01) (A5)
WHEN no se ha movido nada THEN existe `changes/P19-verify-por-niveles/medicion.md` con los 5 pasos más lentos y los que nunca fallaron (D-11) (A8)
Acceptance:
- A1: docs-only ≤5 pasos y ≤30 s; check `node --test tests/verify-niveles/escenarios.test.mjs`; expect exit 0 (clona el repo, toca `docs/glosario.md` y mide).
- A2: guardrails; check `node --test tests/verify-niveles/areas.test.mjs`; expect exit 0.
- A5: tabla con los 39 ids, segundos y estado; check `node --test tests/verify-niveles/tabla.test.mjs`; expect exit 0.
- A8: medición antes de mover nada; check `grep -c 'más lentos' changes/P19-verify-por-niveles/medicion.md`; expect 1.
TODO:
- [ ] `tools/verify/pasos.mjs`: `paso` mide por paso en `pruebas/.temporales/verify-tiempos.jsonl` y `tools/verify/envoltorio.sh` agrega la tabla al log y la línea ampliada (A5). Check: `node --test tests/verify-niveles/tabla.test.mjs`; expect exit 0.
- [ ] Corrida base (D-03): `./verify` y guardar `changes/P19-verify-por-niveles/pasos-antes.txt` (los 39 ids) y `changes/P19-verify-por-niveles/medicion.md` (`node tools/verify/pasos.mjs informe`; tabla antes en s para completo) (A8). Check: `wc -l changes/P19-verify-por-niveles/pasos-antes.txt`; expect 39.
- [ ] `tools/verify/areas.json`: por paso `id`, `globs`, `segundos`, `siempre`, `cache` (D-10); leer cada paso antes de mapearlo (A2). Check: `node --test tests/verify-niveles/areas.test.mjs`; expect exit 0 (ids del JSON = ids de `paso`).
- [ ] `--cambios` y envolver cada cuerpo (D-07, D-08) y registrar nivel (D-06) (A1). Check: `node --test tests/verify-niveles/escenarios.test.mjs`; expect exit 0.
- [ ] Medir docs y guardrails con `--cambios`: segundos en `changes/P19-verify-por-niveles/medicion.md` (A1, A2). Check: `grep -c 'guardrails' changes/P19-verify-por-niveles/medicion.md`; expect ≥1.
Segment verification: `node --test tests/verify-niveles/` — level 1; exit 0; covers A1, A2, A5, A8.

### Segment 2 — Story: caché por paso y contrato
Excepción de tamaño: caché, contrato, docs, `execute-plan` y `review-plan` con sus pruebas son un solo flujo.
Files: `tools/verify/pasos.mjs`, `tools/verify/envoltorio.sh`, `core/contracts/verification.md`, `docs/implementacion.md`, `core/skills/execute-plan/SKILL.md`, `scripts/review-plan.mjs`, `tests/verify-niveles/cache.test.mjs`, `tests/verify-niveles/lista.test.mjs`, `tests/review-plan/duracion.test.mjs`
WHEN se repite `--cambios` sin modificar nada THEN reutiliza los pasos con su huella y termina en ≤10 s (A3)
WHEN corre el completo THEN ejecuta los mismos 39 pasos y termina en verde (A4)
WHEN cambia un archivo de un solo paso THEN solo ese paso se ejecuta; un fallo no se guarda; `--sin-cache` corre todo (A7)
WHEN termina THEN los topes de bytes siguen intactos (A6)
Acceptance:
- A3: segunda corrida ≤10 s, 0 ejecutados, «reutilizado (huella X)»; check `node --test tests/verify-niveles/escenarios.test.mjs`; expect exit 0.
- A4: lista idéntica de 39 pasos y VERIFY OK; check `node --test tests/verify-niveles/lista.test.mjs` (ids de `tools/verify/areas.json` = `changes/P19-verify-por-niveles/pasos-antes.txt`) y, al final, el `diff` de *Verification*; expect exit 0 y vacío.
- A6: check `node --test tests/context-size/sizes.test.mjs` y `wc -c` de *Verification*; expect exit 0 (D-05).
- A7: check `node --test tests/verify-niveles/cache.test.mjs`; expect exit 0 (D-02, D-10).
TODO:
- [ ] `tools/verify/pasos.mjs`: huella por paso sobre sus globs y `cache_globs` de `tools/verify/areas.json` (D-14; revisar 3h y cada paso con `cache: true`), `pruebas/.temporales/verify-cache.json` solo con OK, `--sin-cache` (A3, A7). Check: `node --test tests/verify-niveles/cache.test.mjs`; expect exit 0.
- [ ] `core/contracts/verification.md` (niveles, `--cambios` = `rapida`, el planner lee y no relanza, completo en la Puerta 2) e `docs/implementacion.md` (A4). Check: `node --test tests/contracts/*.test.mjs tests/temporales/*.test.mjs`; expect exit 0.
- [ ] `core/skills/execute-plan/SKILL.md`: una línea, el builder corre `./verify --cambios`, no el completo; ≤50 bytes (A6). Check: `node --test tests/context-size/*.test.mjs`; expect exit 0.
- [ ] `scripts/review-plan.mjs`: avisa si las líneas `Duración verify: +N s` suman >30 s; prueba con fixture (A6). Check: `node --test tests/review-plan/`; expect exit 0.
- [ ] `./verify` completo una vez; tabla después en `changes/P19-verify-por-niveles/medicion.md` (A4). Check: el `diff` de *Verification*; expect vacío.
Segment verification: `node --test tests/verify-niveles/ tests/context-size/sizes.test.mjs tests/review-plan/` — level 1; exit 0; covers A3, A4, A6, A7.

## Evidence
- A1: `./verify --cambios` sobre clon con solo docs/glosario.md: exit 0, 4.7 s, 3 pasos corrieron (`tests/verify-niveles/escenarios.test.mjs`).
- A2: `./verify --cambios` con guardrails/deny-codex.mjs: exit 0, 45.0 s, 5 pasos corrieron; decidir selecciona 6, 6b, 25 y no 3f ni 3h (`tests/verify-niveles/areas.test.mjs`).
- A5: `tabla` lista 39 ids con segundos y estado (`tests/verify-niveles/tabla.test.mjs`).
- Segment check `node --test tests/verify-niveles/*.test.mjs`: 3 pass, 0 fail.
- A8: `changes/P19-verify-por-niveles/medicion.md` contiene «más lentos» (grep -c = 1); `pasos-antes.txt` tiene 39 líneas.
- Medición con --cambios registrada en medicion.md (docs y guardrails; grep -c guardrails = 2).
- `node tests/spawn-seguro/estatico.mjs`: OK, 33 llamadas.
- `node tests/temporales/estatico.test.mjs`: 14 pass, 0 fail.
- `./verify` completo (corrida final): `VERIFY OK`, 39 pasos, 240 s; `grep -oE '^== [0-9]+[a-z]*\.' pruebas/.temporales/verify.log | diff - changes/P19-verify-por-niveles/pasos-antes.txt` vacío.
- Tamaños: planner.md 8176 (≤8192), AGENTS.md 6136 (≤6144), builder.md 2633, execute-plan/SKILL.md 2430.
- A3: `tests/verify-niveles/escenarios.test.mjs` (segunda corrida `--cambios` sin cambios: «corrieron 0», reutilizados ≥1, ≤10 s): pass.
- A4: `./verify` (completo, sin opciones): `VERIFY OK`, 39 pasos, 249 s, reutilizados 0; `grep -oE '^== [0-9]+[a-z]*\.' pruebas/.temporales/verify.log | diff - changes/P19-verify-por-niveles/pasos-antes.txt` vacío; `tests/verify-niveles/lista.test.mjs`: pass (ids de areas.json = pasos-antes.txt = llamadas «paso»). Tabla en `changes/P19-verify-por-niveles/medicion.md`.
- A6: `node --test tests/context-size/sizes.test.mjs`: pass; `tests/review-plan/duracion.test.mjs` (aviso con fixture >30 s y sin aviso ≤30 s): pass.
- A7: `node --test tests/verify-niveles/cache.test.mjs`: 5 pass (huella por paso, cambio de un solo paso, cache_globs, paso fallido no guardado, `--sin-cache` y `VERIFY_SIN_CACHE=1`).
- Segment 2 check (`node --test tests/verify-niveles/*.test.mjs tests/context-size/sizes.test.mjs tests/review-plan/*.test.mjs`; forma con directorio no corre en Node 24, ver Notes): 81 pass, 0 fail.
- `node --test tests/contracts/*.test.mjs tests/temporales/*.test.mjs`: exit 0. `node --test tests/context-size/*.test.mjs`: exit 0.
- Fingerprint: 7df0320ddfad (`node scripts/kit-verificado.mjs estado --nivel aceptacion`: ya verificado).
## Notes
- Segmento 1 completo. Segmento 2 (caché por paso, contrato, docs, review-plan) pendiente; el plan queda `in progress`.
- Decisiones: D-12 (3h fuera del glob guardrails/** pese a depender de guardrails/deny-codex.mjs vía adapters/codex; la corrida completa sí lo ejecuta), D-13 (8t crea su propio temporal, sin depender de $T8 del grupo 8).
- Caché activa en segmento 1: la corrida completa reutiliza pasos con huella igual («reutilizado»); `--sin-cache` aún no existe (segmento 2).
- Corridas de `./verify` completo: tres en total. Las dos primeras fallaron y se corrigieron antes de la tercera: (1) paso 19, `spawnSync` sin `stdio` en tests/verify-niveles/ (se añadió `stdio: ['ignore','pipe','pipe']`); (2) paso 8t, `T8: unbound variable` (D-13). Tercera corrida: OK. No corrí `node scripts/kit-verificado.mjs estado --nivel` antes de cada rerun, como pide execute-plan: queda declarado.
- tests/verify-niveles/clon.mjs expone conClon (limpia en finally); las pruebas la usan en lugar de clonar sin limpieza.
- `node --test tests/verify-niveles/` (directorio) no funciona en Node 24; se usa el glob tests/verify-niveles/*.test.mjs.
- Alineación fuera de este segmento: la sección Verification del plan pide `./verify` una sola vez al final; se ejecutó completo tres veces por los fallos de arriba.
- Checkpoint segmento 2 (builder): archivos cambiados: `tools/verify/pasos.mjs` (huella = globs + cache_globs), `tools/verify/areas.json` (cache_globs en 2, 2b, 3e, 3f, 3h, 5, 6, 6b, 7, 13–18 y 3h con guardrails/adapters), `tests/verify-niveles/cache.test.mjs` y `lista.test.mjs` (nuevos), `tests/verify-niveles/escenarios.test.mjs` (A3), `scripts/review-plan.mjs` (`duracionWarnings`), `tests/review-plan/duracion.test.mjs` (nuevo), `core/skills/execute-plan/SKILL.md` (una línea, 42 B), `core/contracts/verification.md` (sección «Niveles of `./verify`»), `docs/implementacion.md` (párrafo de niveles). Decisiones: D-15 (cache_globs de los pasos que instalan el kit); D-14 ya cubría 3h.
- Forma literal `node --test tests/verify-niveles/ tests/context-size/sizes.test.mjs tests/review-plan/` falla en Node 24 (el directorio se trata como un archivo de prueba); se corrió su equivalente con globs `tests/verify-niveles/*.test.mjs tests/review-plan/*.test.mjs`, mismos archivos: 81 pass.
- Lo que no se hizo: `./verify --sin-cache` (D-02 lo pide antes del PR, no en esta gate); la corrida completa de esta gate no reutilizó nada (0 reutilizados), así que A4 mide ejecución real.
- Alineación: la sección Verification se cumplió con una sola corrida completa de `./verify`; las corridas de segmento 1 se mantienen como están en su bloque anterior.
- Verdicto planner: APPROVED (tramos 1 y 2; A1–A8; D-12 a D-15). `kit-verificado estado --nivel aceptacion` exit 0, Fingerprint 7df0320ddfad. Sin comprobar: `./verify --sin-cache` y el objetivo ≤3 min del completo en frío (249 s).
