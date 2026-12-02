---
status: done
format: 2
branch: feature/P14-doctor
base: main
repos: [.]
executor: builder
segment: 2
continuity: continuous
type: code
---
# P14 — doctor de la instalación

## Goal
`kit doctor [proyecto]` dice en una corrida si la instalación del kit en un proyecto está sana; `--fix` la repara reutilizando el instalador. Alcance: solo la instalación del kit; las dependencias del proyecto solo se reportan.

## Exploration
Superficie: Cambia: `runtime/kit-doctor.mjs` (nuevo), `core/contracts/doctor.md` (nuevo), `scripts/kit.mjs`, `install.sh` (solo la marca), `tools/install/lock.sh` (nuevo), `tools/uninstall/project.sh`, `core/skills/doctor/SKILL.md` (nuevo), `core/references/planner/`, `docs/como-funciona.md`, `tests/doctor/` (nuevo). Puede cambiar: `tests/kit/kit.test.mjs` (lista de subcomandos), inventarios de skills, `tools/verify/`. No tocar: `old/`, `changes/done/`, deny, dependencias, `guardrails/` (se usa tal cual).
Evidencia: `install.sh` respeta `$HOME` (`ESTADO_DIR`, `CLAUDE_DIR`, `MANIFIESTO`) y registra por tipo (`hook-permisos`, `allow-claude`, `sandbox-allow`, `hook-progreso`, `deny`, `ajuste`); `permissions-hook.mjs` expone `comprobar`, `permitir`, `auditar`. No hay marca de versión. El `settings.local.json` real usa `onFailure: block` en el hook de permisos (ruta inexistente bloquea todo Bash). Bytes: `planner.md` 8176/8192, `AGENTS.md` 6136/6144 (no se tocan). `kit.mjs` enruta por `DESTINOS`. El caso de otra máquina (`/home` vs `/Users`) no está verificado en esa máquina: se simula con fixture.
Decisiones: D-01 a D-06 en `decisions.md`.

## Scope
`runtime/kit-doctor.mjs`, `core/contracts/doctor.md`, `scripts/kit.mjs`, `install.sh`, `tools/install/lock.sh`, `tools/uninstall/project.sh`, `core/skills/doctor/`, `core/references/planner/`, `docs/como-funciona.md`, `tests/doctor/`, `changes/P14-doctor/`.
Solo medición o lectura (sin editar): `./verify`, `AGENTS.md`, `core/agents/planner.md`, `planner.md`, `sandbox.autoAllowBashIfSandboxed`, `.claude/flucastr.lock.json`, `0/1/2/3`.
Scope ampliable para pruebas: `tests/kit/kit.test.mjs`, `tests/kit/**`
Scope ampliable para inventarios: `tools/verify/**`, `README.md`
Scope ampliable para registros del cambio: `changes/P14-doctor/**`

## Verification
`./verify` una sola vez al final; durante el trabajo `node --test tests/doctor/*.test.mjs`. Antes y después: `wc -c core/agents/planner.md AGENTS.md` (≤ 8192 y ≤ 6144). Pruebas con `HOME` y proyectos temporales, nunca el HOME real.

## Steps
Revisión: fin de historia. Excepción de tamaño: el tramo 1 cruza contrato, marca del instalador, comando y pruebas; el tramo 2 une `--fix` con skill y docs (D-05).

### Segment 1 — Story: diagnóstico de solo lectura
Files: `core/contracts/doctor.md`, `runtime/kit-doctor.mjs`, `tools/install/lock.sh`, `tests/doctor/doctor.test.mjs`
Apoyo: `install.sh` (llamada a `lock.sh`), `scripts/kit.mjs` (`doctor`), `tools/uninstall/project.sh` (retira la marca).
WHEN la instalación está sana THEN sale 0 con informe de 40 líneas o menos (A1)
WHEN un hook apunta a un script inexistente THEN se clasifica ROTO, sale primero, sale 1 y no cambia nada (A2)
WHEN faltan reglas allow, `sandbox.autoAllowBashIfSandboxed` o el hook de progreso THEN se clasifican FALTANTE (A3)
WHEN el proyecto declara `repos` THEN se revisa cada uno y se reporta por repo (A5)
Acceptance:
- A1: fixture sana → exit 0, ≤ 40 líneas, con siguiente paso; check `node --test tests/doctor/*.test.mjs`; expect exit 0.
- A2: fixture con hook a ruta inexistente → primera línea ROTO, exit 1, `git status --porcelain` igual antes y después; check `node --test tests/doctor/*.test.mjs`; expect exit 0.
- A3: fixture sin allow, sandbox ni progreso → FALTANTE por cada uno; también fixtures desactualizada (ACTUALIZABLE), EDITADO (muestra diff) y sin marca ("instalación sin versión"); check `node --test tests/doctor/*.test.mjs`; expect exit 0.
- A5: fixture multi-repo → una sección por repo; check `node --test tests/doctor/*.test.mjs`; expect exit 0.
TODO:
- [ ] Escribir `core/contracts/doctor.md`: clasificación, modos, salidas 0/1/2/3, marca. (A1). Check: `wc -c core/contracts/doctor.md`; expect ≤ 6144.
- [ ] `tools/install/lock.sh` y una llamada en `install.sh --project`: escribe `.claude/flucastr.lock.json` (D-01, D-02); desinstalar la retira. (A3). Check: prueba de instalación temporal; expect marca presente.
- [ ] `runtime/kit-doctor.mjs`: instalación de referencia (D-03), comparación y clasificación; efecto: hook con comando de `AGENTS.md` sin "ask", allow esperadas, ruta y `node --check` de cada hook, `./verify --help` sin correr los pasos. (A1–A3). Check: `node --test tests/doctor/*.test.mjs`; expect exit 0.
- [ ] Registrar `doctor` (`doctor` → `runtime/kit-doctor.mjs`) en `scripts/kit.mjs` y `tests/kit/kit.test.mjs`. (A1). Check: `node --test tests/kit/*.test.mjs`; expect exit 0.
- [ ] En `tests/doctor/doctor.test.mjs`, fixtures y pruebas: sana, desactualizada, EDITADO, hook roto, sin allow, multi-repo. (A1–A5). Check: `node --test tests/doctor/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/doctor/*.test.mjs tests/kit/*.test.mjs` — level 1; exit 0; covers A1, A2, A3, A5.

### Segment 2 — Story: `--fix` seguro, skill y documentación
Files: `runtime/kit-doctor.mjs`, `core/skills/doctor/SKILL.md`, `core/references/planner/doctor.md`, `docs/como-funciona.md`, `tests/doctor/fix.test.mjs`
WHEN se corre `--fix` THEN muestra lo que haría, aplica solo lo seguro y la segunda corrida sale 0 (A3, A4)
Acceptance:
- A3: `--fix` agrega allow, sandbox y hook de progreso faltantes; check `node --test tests/doctor/*.test.mjs`; expect exit 0.
- A4: `--fix` repara rutas rotas reescribiendo solo entradas del kit, no toca EDITADO, no duplica reglas, no borra ni hace commit; la segunda corrida sale 0; check `node --test tests/doctor/*.test.mjs`; expect exit 0.
- A6: `./verify` pasa; `planner.md` ≤ 8192 y `AGENTS.md` ≤ 6144; check `./verify` y `wc -c core/agents/planner.md AGENTS.md`; expect exit 0 y tamaños dentro del tope.
- A7: revisión manual en un proyecto real (Don Financio y el kit): informe entendible, sin diff inesperado ni prompts de permiso. "no verificado" hasta que la persona lo haga.
TODO:
- [ ] En `runtime/kit-doctor.mjs`, `--fix`: mostrar el plan, luego correr `install.sh --project` idempotente y reescribir solo las entradas del kit rotas; registrar lo agregado en el manifiesto; salida 3 si hay EDITADO. (A3, A4). Check: `node --test tests/doctor/*.test.mjs`; expect exit 0.
- [ ] En `tests/doctor/fix.test.mjs`, pruebas de `--fix`: corrige lo corregible, respeta EDITADO, sin duplicados, segunda corrida 0. (A4). Check: `node --test tests/doctor/fix.test.mjs`; expect exit 0.
- [ ] `core/skills/doctor/SKILL.md` (cuándo: al empezar en un proyecto, tras actualizar el kit, prompts de permiso o fallas raras), `core/references/planner/doctor.md` de una línea sobre cuándo correrlo y entrada en `docs/como-funciona.md`. Sin tocar `planner.md`. (A6). Check: `node --test tests/context-size/*.test.mjs`; expect exit 0.
- [ ] Corrida final en `runtime/kit-doctor.mjs` sin cambios: `./verify` una vez y `wc -c`. (A6). Check: `./verify`; expect exit 0.
Segment verification: `node --test tests/doctor/*.test.mjs tests/context-size/*.test.mjs` — level 1; exit 0; covers A3, A4, A6; A7 es revisión manual de la persona (no verificado).

## Evidence
- Verificación final: `./verify` → 39 pasos, VERIFY OK, `Fingerprint: f2c1031d58e8` (log en pruebas/.temporales/verify.log).
- Segmento 2, A3/A4 y skill: `node --test tests/doctor/*.test.mjs tests/context-size/*.test.mjs` → exit 0; 24 pruebas (antes de mover las ayudas).
- Tras mover la limpieza a `tests/doctor/ayudas.mjs`: `node --test tests/doctor/*.test.mjs` → 13 pruebas, exit 0; `node --test tests/temporales/estatico.test.mjs` → 14 pruebas, exit 0; sin temporales dejados.
- Tamaños: `wc -c core/agents/planner.md AGENTS.md` → 8176 y 6136 (topes 8192 y 6144).

- Segmento 1, A1/A2/A3/A5: `node --test tests/doctor/*.test.mjs tests/kit/*.test.mjs` → exit 0; 33 pruebas, 0 fallos.
- Segmento 1, contrato: `wc -c core/contracts/doctor.md` → 3806 (≤ 6144).
- Segmento 1, marca: instalación temporal escribe `.claude/flucastr.lock.json`; `uninstall.sh --project` la retira (exit 0).

## Notes

- Segmento 1 (checkpoint): archivos: `runtime/kit-doctor.mjs` (nuevo), `tools/install/lock.sh` (nuevo), `install.sh` (source y llamada a `escribir_marca_proyecto`), `tools/uninstall/project.sh` (retira la marca), `scripts/kit.mjs` (`doctor`), `tests/kit/kit.test.mjs` (lista de subcomandos con `doctor`, diez), `tests/doctor/doctor.test.mjs` (nuevo, 8 pruebas), `core/contracts/doctor.md` (nuevo), `changes/P14-doctor/decisions.md` (D-07 a D-10). Resultado de checks: ver Evidence.
- Segmento 2 (checkpoint): archivos: `runtime/kit-doctor.mjs` (`--fix`: `arreglar`, quita hooks rotos, reinstala, restaura EDITADO y marca), `tests/doctor/fix.test.mjs` (nuevo, 5 pruebas), `tests/doctor/ayudas.mjs` (nuevo, ayudas compartidas), `core/skills/doctor/SKILL.md` (nuevo), `core/references/planner/doctor.md` (nuevo, una línea), `docs/como-funciona.md` (entrada), `changes/P14-doctor/decisions.md` (D-11, D-12). Sin tocar `planner.md`. Check: `node --test tests/doctor/*.test.mjs tests/context-size/*.test.mjs` → exit 0, 24 pruebas. `wc -c`: planner.md 8176 (≤ 8192), AGENTS.md 6136 (≤ 6144).
- Estado (superado por la verificación final): `./verify` no tenía veredicto. Corrida 1: fase 23 sin «VERIFY OK» ni huella. Corrida 2: FALLO en paso 24 (`tests/temporales`: `mkdtemp` sin `after(` en `tests/doctor/ayudas.mjs`), corregido. Corrida 3: se cortó en la fase 5 (ya no hay proceso). Sin huella registrada: no hay `done`.
- Pendiente (reanudar): `./verify` completo a mano; si pasa, registrar su `Fingerprint:` en Evidence y cerrar el segmento. Antes, `node scripts/kit-verificado.mjs estado --nivel <nivel>`.
- Revisión A7 (proyecto real): no verificada, queda para la persona.
