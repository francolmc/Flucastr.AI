---
status: done
format: 2
cobertura: 1
branch: feature/h00b-piso-pi
base: main
repos: [.]
executor: planner
segment: 2
type: code
approved_hash: 4dbbfa82bf7661a8
---
# h00b-piso-pi

## Goal
Medir el piso de arranque aproximado de planner y builder en Pi, distinguirlo del piso tras compactar y mantener intactas ventanas y reservas.

## Request
1. Explicar en Notes la medición 102971 de Claude Code.
2. Medir la primera llamada mínima de ambos agentes Pi y documentar contenido y exclusiones.
3. Documentar, sin ejecutarlo, cómo medir tras compactar una sesión de planner con trabajo real y registrar pisos en el futuro.
4. Añadir `scripts/kit piso --herramienta pi`, primera respuesta, etiqueta y errores seguros.
5. Conservar salida de ventanas y configuración; comprobar envoltorios y `./verify --cambios`.
6. Dos tickets: un archivo de producto más uno de pruebas; otro documento. Planner ejecuta, plan menor de 8192 bytes.
7. Conservar los archivos sin seguimiento previos; autorizar que `./verify` los ejecute sin adoptarlos.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1 | done | segment 2 |
| 2 | A2 | done | segment 2 |
| 3 | A3 | done | segment 2 |
| 4 | A4 | done | segment 1 |
| 5 | A5 | done | segment 2 |
| 5 | A4 | done | segment 1 |
| 6 | — | done | segment 1 |
| 7 | A6 | done | segment 1 |
| 7 | A6 | done | segment 2 |

## Exploration
- Repo único; rama actual `feature/h00b-piso-pi`. La persona pidió ejecución directa tras dos retornos inválidos y confirmó D-01–D-07.
- `scripts/kit` ejecuta `scripts/kit.mjs`; `PI_SESSION_FILE` apunta al JSONL y puede faltar. RPC antes de respuesta devolvió 0. Arranque no equivale al máximo tras compactar de Claude (102971).
- Superficie: Cambia `scripts/kit.mjs`, `tests/compaction/piso-kit.test.mjs`, `docs/investigaciones/piso-pi.md`. Puede cambiar `changes/h00b-piso-pi/`. No tocar `scripts/kit`, `scripts/resolver.mjs`, `tools/resolver/windows.mjs`, `models.json`, configuración ni tests existentes. Consumidores: `tests/structure/wrappers.test.mjs`, `./verify`.
- Los archivos sin seguimiento `tools/resolver/piso-pi.mjs` y `tests/compaction/piso-pi.test.mjs` se dejan intactos y no se usan para implementar; `./verify` incluye el test mediante glob según autorización D-07.

## Decisions already taken
- D-01, D-02, D-03, D-04, D-05, D-06, D-07.
- Executor: planner por petición explícita; requisitos y comprobaciones disponibles, sin leer credenciales ni desplegar.

## Scope
`scripts/kit.mjs`, `tests/compaction/piso-kit.test.mjs`, `docs/investigaciones/piso-pi.md`, `changes/h00b-piso-pi/`. Sin mover rutas existentes; no editar modelos, pisos, ventanas, reservas ni los archivos previos sin seguimiento.

## Verification
`./verify --cambios` — exit 0 y `VERIFY OK`; para revisión final se ejecuta también `./verify`. Medir dos primeras llamadas reales consume cuota; si acceso o datos fallan, registrar el fallo y parar sin inventar valores. No ejecutar una compactación real en este cambio.

## Steps
### Segment 1 — Story: ticket de comando y pruebas
Files: `scripts/kit.mjs`, `tests/compaction/piso-kit.test.mjs`
WHEN una sesión Pi tiene primera respuesta THEN el comando informa su entrada sin mostrar el contenido (A4, A6).
Acceptance:
- A4: `node --test tests/compaction/piso-kit.test.mjs tests/structure/wrappers.test.mjs`; expect exit 0. `scripts/kit piso --herramienta pi` usa solo `PI_SESSION_FILE`; busca la primera respuesta assistant, no una posterior; imprime `piso de arranque aproximado: N`, con N = input + cacheRead + cacheWrite enteros no negativos y suma positiva, sin output. Falla con mensaje claro y sin exponer contenido o ruta si falta archivo, JSON o uso válido; rechaza opciones y herramientas desconocidas. Comprueba éxito, caché, ausencia, errores, primera respuesta inválida seguida de válida y privacidad con fixtures temporales.
- A6: `git status --short`; revisión manual: ambos archivos previos permanecen sin seguimiento e intactos; no son implementación del ticket.
TODO:
- [ ] Crear `tests/compaction/piso-kit.test.mjs` con fixtures y casos A4; check `node --test tests/compaction/piso-kit.test.mjs`; expect fallo antes de implementar.
- [ ] Implementar lectura y despacho directamente en `scripts/kit.mjs`, sin cambiar delegación de otros subcomandos; check `node --test tests/compaction/piso-kit.test.mjs tests/structure/wrappers.test.mjs`; expect exit 0.
- [ ] Verificar hashes contra `changes/h00b-piso-pi/notes.md` (A6). Check: `sha256sum tools/resolver/piso-pi.mjs tests/compaction/piso-pi.test.mjs`; expect huellas iguales.
Segment verification: `node --test tests/compaction/piso-kit.test.mjs tests/structure/wrappers.test.mjs` — level 1; exit 0; covers A4, A6.
Handoff: input 100, cacheRead 20, cacheWrite 5 → `piso de arranque aproximado: 125`. Sin sesión o uso válido: error, nunca texto del JSONL.

### Segment 2 — Story: ticket de medición y procedimiento
Files: `docs/investigaciones/piso-pi.md`
Dependencies: Segment 1 — comando probado. Pi y proveedor deben estar disponibles para dos llamadas mínimas reales.
WHEN se miden agentes y se revisa el procedimiento THEN arranque y compactación quedan diferenciados sin cambiar ajustes (A1, A2, A3, A5, A6).
Acceptance:
- A1: `changes/h00b-piso-pi/notes.md` explica cómo se obtuvo 102971; revisión manual.
- A2: `docs/investigaciones/piso-pi.md` registra las dos mediciones reales con agente, modelo, versión, fecha, comando, número y límites; incluye los comandos reproducibles y qué incluye y excluye cada llamada; revisión manual.
- A3: el mismo documento describe forzar compactación en una sesión real de planner, leer la primera llamada posterior y registrar requisitos de repetición; solo explica registrar los pisos de planner y builder en compaction.floors.pi en un cambio futuro. No se ejecuta esa medición; revisión manual.
- A5: `node scripts/resolver.mjs ventanas`; expect hash y exit de línea base en `changes/h00b-piso-pi/notes.md`. `./verify --cambios`; expect `VERIFY OK` y exit 0.
- A6: `git status --short`; revisión manual: ambos archivos previos siguen sin seguimiento e intactos; `./verify` puede ejecutarlos como D-07.
TODO:
- [ ] Medir planner y builder con sesiones nuevas reales, carga normal de instrucciones y herramientas y primer mensaje mínimo sin tarea ni herramientas; registrar solo contadores y metadatos, nunca contenido de sesión (A2). Check: `rg -n 'planner|builder|piso de arranque aproximado' docs/investigaciones/piso-pi.md`; expect ambas cifras y etiqueta.
- [ ] Documentar en `docs/investigaciones/piso-pi.md` comandos de arranque, inclusiones, exclusiones y procedimiento posterior a compactar (A2, A3). Check: `rg -n 'compactar|primera llamada|compaction.floors' docs/investigaciones/piso-pi.md`; expect coincidencias.
- [ ] Revisar `changes/h00b-piso-pi/notes.md` frente al diagnóstico allí citado (A1). Check: `rg -n '102971|84388|compact' changes/h00b-piso-pi/notes.md`; expect origen y cifras.
- [ ] Comparar `node scripts/resolver.mjs ventanas` con hash y exit de línea base en las notas (A5). Check: `sha256sum`; expect mismo hash y exit 1 del resolver.
- [ ] Verificar que los archivos previos siguen intactos y ejecutar `./verify --cambios` (A5, A6; ≈3 min). Check: `sha256sum tools/resolver/piso-pi.mjs tests/compaction/piso-pi.test.mjs` y `./verify --cambios`; expect huellas iguales, exit 0 y `VERIFY OK`.
Segment verification: `node --test tests/compaction/piso-kit.test.mjs tests/structure/wrappers.test.mjs` — level 1; exit 0; covers A1, A2, A3, A5, A6; revisión manual y verificación completa en TODO.
Handoff: pisos de arranque no reemplazan 102971 ni se guardan en models.json; piso Pi tras compactar queda pendiente de medición futura.

## Evidence
- Tickets 1–2: `evidence.md`.

## Notes
- Intentos previos: `notes.md`. Revisión: APPROVED.
