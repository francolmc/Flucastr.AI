---
status: done
format: 2
branch: feature/P21-visibilidad-en-vivo
repos: [.]
executor: builder
segment: 1
continuity: continuous
type: code
---
# P21 — Visibilidad en vivo del builder

## Goal
`kit estado [plan]` imprime UNA línea con tramo, paso, A#, última actividad, intentos y verify en curso, igual para Claude Code, Codex y Pi, y la deja en `changes/<nombre>/estado.txt` para leerla sin abrir el repo.

## Exploration
Verificado: `scripts/kit-status.mjs` imprime hasta 8 líneas (umbral 120 s, `tools/progress/estado.mjs`); `scripts/kit.mjs` no tiene `estado`. Hook de Claude: `install.sh --project` ya lo instala (`install-progreso.sh`, registro `hook-progreso`) y el doctor lo comprueba (`runtime/kit-doctor.mjs`): no se toca. `docs/como-funciona.md` aún dice «aún no está en `install.sh`» (falso). Codex y Pi solo se capturan en `kit run` (`capturar`). Sin `paso_iniciado` real: D-01. `tests/progress/` solo tiene `run.mjs` (no `*.test.mjs`).
Superficie:
- Cambia: `scripts/kit-status.mjs`, `observability/progress/linea.mjs` (nuevo), `scripts/kit.mjs`, `.gitignore`, `docs/como-funciona.md`, `core/references/planner/progress-report.md`.
- Puede cambiar: `tests/progress/` (`linea.test.mjs` y fixtures nuevos), `tests/kit/kit.test.mjs`, `tools/verify/usage-and-run.sh` (paso 15 corre los `*.test.mjs`), `tools/verify/areas.json` (globs del paso 15).
- No tocar: `old/`, `changes/done/`, `AGENTS.md`, `planner.md`, `builder.md`, `execute-plan`, hook y doctor, umbral 120 s, `tests/progress/run.mjs` (sin debilitar).
Antes de editar el texto de `progress-report.md`, `grep -rn "kit-status" tests tools` por frases literales.

## Scope
`scripts/kit-status.mjs`, `observability/progress/linea.mjs`, `scripts/kit.mjs`, `.gitignore`, `docs/como-funciona.md`, `core/references/planner/progress-report.md`, `tests/progress/`, `changes/P21-visibilidad-en-vivo/`. Fuera de esto, a `changes/P21-visibilidad-en-vivo/pendientes.md`.
Scope ampliable para pruebas: `tests/kit/`
Scope ampliable para inventarios: `tools/verify/usage-and-run.sh`, `tools/verify/areas.json`
Scope ampliable para registros del cambio: `changes/P21-visibilidad-en-vivo/**`, `changes/*/estado.txt`

## Verification
(A4) `./verify` completo una sola vez al final, exit 0; luego `wc -c AGENTS.md core/agents/planner.md core/agents/builder.md core/skills/execute-plan/SKILL.md` igual que antes (6141, 8176, 2633, 2472). Durante el trabajo solo `node --test tests/progress/`.

## Steps
### Segment 1 — Story: una línea de estado para las tres herramientas
Excepción de tamaño: 4 archivos de producto (`kit-status.mjs`, `linea.mjs`, `kit.mjs`, `.gitignore`); el último es de una línea.
Files: `scripts/kit-status.mjs`, `observability/progress/linea.mjs`, `scripts/kit.mjs`, `.gitignore`
WHEN hay un plan en curso THEN `kit estado` imprime una línea con tramo, paso, A#, última actividad e intentos con fixtures de Claude, Codex y Pi (A1)
WHEN pasan más de 120 s sin actividad THEN la línea lo dice y el archivo de estado queda actualizado (A2)
WHEN un builder real trabaja THEN la línea cambia de paso en ≤60 s (A3)
Acceptance:
- A1: línea única con tramo N de M, paso k de total, A#, hace cuánto, intentos usados/máx y verify en curso (si hay), para los 3 lectores; check `node --test tests/progress/*.test.mjs`; expect exit 0. Ejemplo: `P21-visibilidad-en-vivo · tramo 1 de 1 · paso 3 de 6 · A2 · hace 14 s · intentos 1 de 2 · verify corriendo desde hace 3 min`.
- A2: con el fixture sin actividad y `KIT_PROGRESO_AHORA` fijo, la línea dice `sin actividad desde hace …` y el archivo de estado (una línea, ignorado por git) la contiene; check `node --test tests/progress/*.test.mjs`; expect exit 0.
- A3: con un builder real, `kit estado --watch` cambia de paso en ≤60 s; check revisión manual (anotar herramienta y si el hook de Claude registró eventos); expect paso distinto en ≤60 s, si no, «no verificado».
TODO:
- [ ] `observability/progress/linea.mjs`: `construirLinea` (pura: eventos, plan, state, ahora → texto; `sin dato` si falta algo, D-04, D-06) y `capturarYEscribir` (D-02, D-05). Check: `node --test tests/progress/linea.test.mjs`; expect exit 0 (A1, A2).
- [ ] `scripts/kit-status.mjs`: opción `--linea`, plan opcional, `--watch` con piso de 30 s y escritura del archivo de estado; sin `--linea` nada cambia. Check: `node tests/progress/run.mjs`; expect exit 0 (A1, A2).
- [ ] `scripts/kit.mjs`: subcomando `estado` → `scripts/kit-status.mjs --linea` y línea en `USO`. Check: `node scripts/kit.mjs estado --help` o `node --test tests/kit/`; expect exit 0 (A1).
- [ ] `.gitignore`: añadir `changes/*/estado.txt`. Check: `git check-ignore changes/P21-visibilidad-en-vivo/estado.txt`; expect exit 0 (A2).
- [ ] `tests/progress/linea.test.mjs` y fixtures: Claude (hook), Codex y Pi (HOME temporal con el cwd reescrito al temporal), sin actividad, verify en curso, sin plan o con dos planes (exit 2). Limpiar temporales aun si falla. Check: `node --test tests/progress/*.test.mjs`; expect exit 0 (A1, A2).
- [ ] `docs/como-funciona.md`: la línea del hook dice que el instalador del proyecto lo instala y el desinstalador lo retira; añadir `kit estado` y el archivo de estado. Check: `grep -c "aún no está en" docs/como-funciona.md`; expect 0 (A1).
- [ ] `core/references/planner/progress-report.md`: si la persona escribe mientras el builder trabaja, imprimir la línea de `kit estado` (sin llamar al modelo). Check: `grep -c "kit estado" core/references/planner/progress-report.md`; expect ≥1 (A1).
- [ ] Inventarios: paso 15 de `tools/verify/usage-and-run.sh` corre también `node --test tests/progress/*.test.mjs`; el JSON de áreas suma `observability/progress/**` al paso 15. Check: `node --test tests/verify-niveles/`; expect exit 0 (cierre, Verification).
Segment verification: `node --test tests/progress/ tests/kit/ tests/context-size/` — level 1; exit 0; covers A1, A2, A3 (A3 es manual, revisión del planner).

## Evidence
- Paso 1 (linea.mjs, linea.test.mjs): `node --test tests/progress/linea.test.mjs` exit 0, 13 pruebas (A1, A2).
- Paso 2 (kit-status): `node tests/progress/run.mjs` exit 0, 45 casos (A1, A2); `node scripts/kit-status.mjs <plan> --linea` sobre fixture: línea única, exit 0.
- Paso 3 (kit.mjs): `node scripts/kit.mjs estado --help` exit 0; `node --test tests/kit/*.test.mjs` exit 0, 25 pruebas (A1).
- Paso 4 (.gitignore): `git check-ignore changes/P21-visibilidad-en-vivo/estado.txt` exit 0 (A2).
- Paso 6 (docs/como-funciona.md): `grep -c "aún no está en" docs/como-funciona.md` = 0 (A1).
- Paso 7 (progress-report.md): `grep -c "kit estado" core/references/planner/progress-report.md` = 1 (A1).
- Segmento: `node --test tests/progress/*.test.mjs tests/kit/*.test.mjs tests/context-size/*.test.mjs` (globs; ver Notes) exit 0.

## Notes
- Ficheros tocados: observability/progress/linea.mjs (nuevo), scripts/kit-status.mjs (--linea, --help), scripts/kit.mjs (estado), .gitignore, docs/como-funciona.md, core/references/planner/progress-report.md, tests/progress/linea.test.mjs (nuevo) y tests/progress/fixtures/linea/ (nuevo), tests/kit/kit.test.mjs (estado en la lista de --help), tools/verify/usage-and-run.sh (paso 15), tools/verify/areas.json (observability/progress/** en paso 15). Registros: decisions.md (D-08, D-09), pendientes.md, estado.txt no se crea en git.
- Checks de directorio (`node --test tests/<dir>/`) no corren en Node 24: se usaron globs `tests/<dir>/*.test.mjs` (D-09).
- Fuera de Scope: Codex y Pi sellan la hora de captura; el «hace» de esas herramientas es esa hora (D-08, pendientes.md).
- tests/verify-niveles: A2 y A7 fallan por EACCES sobre .claude/loop.md en el sandbox; A4 y A5 faltan changes/P19-verify-por-niveles/pasos-antes.txt. Preexistente, no de P21 (pendientes.md).
- Pausa: falta el ./verify final (A4) y la revisión de tramo. El ./verify --cambios de fondo sigue corriendo; revisar su salida en el log del run. El hook builder-return-invalid indica dos planes activos (P21 y kit-run); no se tocó kit-run. Reanudar: ./verify completo una vez; luego wc -c de AGENTS.md, planner.md, builder.md, execute-plan/SKILL.md (6141, 8176, 2633, 2472).
- Planner (2026-12-02): `./verify` completo falla en el paso 7 (`tools/verify/migration.sh`, escenario 1: reglas deny distintas de las 28) con la huella ed8b0a2d0063, dos veces (builder y planner). A mano, `install.sh --migrate` sobre un proyecto mínimo da exactamente las 28 reglas en el orden esperado, así que el fallo sale del escenario completo (`crear_v1`) o del entorno. No se probó contra `main` limpio: la copia con `git archive` la bloquea el hook. Ningún archivo de P21 toca `guardrails/`, `install.sh` ni `tools/verify/migration.sh`. Pendiente: confirmar si falla también sin los cambios de P21. A4 sin cumplir; A1 y A2 con sus pruebas de directorio en verde según el builder (no repetidas por el planner).
- Planner (2026-12-02), revisión final — APPROVED a la espera de Gate 2. A4: la persona corrió `./verify --sin-cache` fuera del sandbox: 39 pasos, VERIFY OK, Fingerprint ed8b0a2d0063 (la misma de las corridas que fallaron en el paso 7 dentro del sandbox: fallo de entorno, no de P21). A1 y A2: `node --test tests/progress/*.test.mjs tests/kit/*.test.mjs` 38 de 38. Topes intactos: AGENTS.md 6141, planner.md 8176, builder.md 2633, execute-plan 2472. `kit estado` imprime una línea y deja estado.txt ignorado por git. A3 (builder real en ≤60 s, qué herramienta): no verificado. `kit-scope`: tres «errores» son del contraste textual (`.gitignore` sí está en Scope; `pendientes.md` es registro del cambio) y `changes/kit-run/progress.jsonl`, escrito por el hook del builder por haber dos planes activos; la persona lo restaura.
