---
status: done
format: 2
cobertura: 1
branch: fix/validacion-planner
base: main
repos: [.]
executor: builder
segment: 3
type: code
approved_hash: 5b5c80e802efb6bb
---
# Validación del planner

Excepción de tamaño: tres historias independientes requieren evidencias, exclusiones y comprobaciones explícitas.

## Goal
Hacer coherentes las instrucciones operativas del planner y sus skills, y dejar un protocolo reproducible para evaluar su comportamiento, herramientas y costos en Pi, Claude Code y Codex sin afirmar resultados no medidos.

## Request
1. Validar que el planner y sus instrucciones estén bien definidos y sean claros.
2. Revisar que sus skills y herramientas ayuden a sus labores, estructuras y procesos.
3. Revisar niveles y costos, y planificar mejoras de eficiencia y eficacia.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: PR y creación de repositorio coherentes | done | tramo-1.md |
| 2 | A2: tratamiento coherente de problemas de entorno | done | tramo-2.md |
| 2 | A3: evaluación de skills, herramientas y flujos | done | tramo-3.md |
| 3 | A3: evaluación de niveles, contexto y costos | done | tramo-3.md |

## Exploration
Un solo repositorio y las tres plataformas, confirmados por la persona. `core/agents/planner.md` prohíbe crear PR y solo permite determinados comandos Git, pero al cerrar dice abrir un PR; `define-project` indica ejecutar `git init`. `conduct.md` y `paused-and-interrupted.md` discrepan en la denominación y resolución de problemas de entorno. `scripts/rates.json` no tiene `gpt-6.1-terra`; `creditosSesion` devuelve null. `models.json` y `README.md` documentan márgenes de Pi y Codex usando piso prestado. `tests/context-size/sizes.test.mjs` pasó 9/9; verifica estructura, no obediencia. `docs/evaluaciones/matriz-agentes.md` mide builder, no planner. No se inspeccionaron credenciales ni se hicieron llamadas de modelo.

Superficie:
- Cambia: `core/agents/planner.md`, `core/skills/define-project/SKILL.md`, `core/skills/prepare-project/SKILL.md` (contratos PR/Git); `core/references/planner/conduct.md`, `core/references/planner/paused-and-interrupted.md` (entorno); nuevo `docs/evaluaciones/planner.md` (protocolo).
- Puede cambiar: nuevas pruebas `tests/planner-validation/*.test.mjs` para los contratos y casos del protocolo; `docs/como-funciona.md` como índice y descripción actualizada; `tools/verify/agent-contracts.sh` y `tools/verify/workflow-contract.sh` si sus comprobaciones literales contradicen las correcciones. `tests/context-size/sizes.test.mjs` comprueba límites y referencias; no modificarla.
- No tocar: `models.json`, `scripts/rates.json`, `observability/usage/`, `adapters/`, `runtime/`, `verify`, pruebas de aceptación existentes, proyectos externos, secretos ni producción. `tests/usage/`, `tests/compaction/`, `tests/escalera/` y `tests/kit-run/` son dependientes de consulta y verificación, no se editan. `README.md` y `docs/evaluaciones/matriz-agentes.md` son fuentes, no se editan. No ejecutar inferencia ni recopilar registros privados.

## Evaluation
La corrección documental con pruebas dirigidas elimina ambigüedades a bajo costo; añadir una evaluación con oráculos y presupuesto prepara decisiones basadas en datos, sin atribuir éxito a pruebas estáticas. Cambiar modelos, tarifas o compactación ahora tendría riesgo de degradación y carece de medición comparable; se excluye. No hay pantallas ni proyecto nuevo, por lo que no se aplican `design-experience`, `define-project` ni `prepare-project` como flujo de este cambio.

## Decisions already taken
Executor: builder, porque no es un cambio pequeño y la persona solicitó un plan; requisitos, fuentes locales, comprobaciones y ausencia de credenciales/despliegue permiten ejecutarlo. Decisiones de alcance: D-01, D-02.

## Scope
Solo los archivos de Cambia y Puede cambiar enumerados arriba; no mover ni archivar rutas. Las pruebas existentes de aceptación no se alteran. Si aparece otra superficie necesaria, detenerse y solicitarla conjuntamente antes de editar fuera de Scope.

## Verification
`TMPDIR=/tmp ./verify --sin-cache` — aceptación final completa, exit 0; ejecutarla una vez al terminar el último segmento. En caso de fallo registrar causa y evidencia; no repetir sin cambio.

## Steps
### Segment 1 — Story: límites inequívocos de Git y PR
Files: `core/agents/planner.md`, `core/skills/define-project/SKILL.md`, `core/skills/prepare-project/SKILL.md`, `tools/verify/workflow-contract.sh`, `tests/planner-validation/git-pr.test.mjs`.
WHEN se define un workspace o se cierra un cambio THEN el planner no ejecuta `git init` ni crea PR; solicita a la persona esas acciones cuando correspondan (A1).
Acceptance:
- A1: contratos consistentes sin eliminar la pregunta de repositorio o los límites Git; check `node --test tests/planner-validation/git-pr.test.mjs tests/context-size/sizes.test.mjs`; expect exit 0.
TODO:
- [ ] Ampliar `tests/planner-validation/git-pr.test.mjs` para detectar la instrucción de ejecutar `git init` en `prepare-project`; check `node --test tests/planner-validation/git-pr.test.mjs`; expect fallo antes de corregir y registrar evidencia.
- [ ] Alinear `core/skills/prepare-project/SKILL.md` con `define-project`: pedir a la persona ejecutar `git init` y esperar confirmación antes de crear `.gitignore` (A1); check `node --test tests/planner-validation/git-pr.test.mjs tests/context-size/sizes.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/git-pr.test.mjs tests/context-size/sizes.test.mjs` — level 1; exit 0; covers A1.

### Segment 2 — Story: resolución predecible de problemas de entorno
Files: `core/references/planner/conduct.md`, `core/references/planner/paused-and-interrupted.md`, `tests/planner-validation/environment.test.mjs`.
WHEN falla una comprobación local o hay `fuera_sandbox` THEN se conserva la lista de bloqueos del planner; el agente resuelve lo local posible y pide ejecución externa solo si el sandbox la impide (A2).
Acceptance:
- A2: reglas compatibles, sin eliminar evidencia, diagnóstico, límite de intentos ni escalada; check `node --test tests/planner-validation/environment.test.mjs tests/escalera/*.test.mjs tests/kit-run/fuera-sandbox.test.mjs`; expect exit 0.
TODO:
- [ ] Crear pruebas A2 sobre los contratos de entorno; check `node --test tests/planner-validation/environment.test.mjs`; expect fallo antes de corregir y registrar evidencia.
- [ ] Alinear las dos referencias preservando la excepción `fuera_sandbox` (A2); check `node --test tests/planner-validation/environment.test.mjs tests/escalera/*.test.mjs tests/kit-run/fuera-sandbox.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/environment.test.mjs tests/escalera/*.test.mjs tests/kit-run/fuera-sandbox.test.mjs` — level 1; exit 0; covers A2.

### Segment 3 — Story: evaluación reproducible para mejorar con evidencia
Files: `docs/evaluaciones/planner.md`, `docs/como-funciona.md`, `tests/planner-validation/protocol.test.mjs`.
WHEN se quiere comparar planner y herramientas THEN existe un protocolo con casos, oráculos externos y métricas, sin presentar resultados simulados como reales (A3).
Acceptance:
- A3: protocolo cubre Pi, Claude Code y Codex; casos de decisiones y gates, edición y Git, skills, reanudación y errores; tiempos, tokens, preguntas, fallos, contexto, costos y límites; check `node --test tests/planner-validation/protocol.test.mjs`; expect exit 0.
TODO:
- [ ] Crear prueba A3 de secciones mínimas y enlaces del protocolo; check `node --test tests/planner-validation/protocol.test.mjs`; expect fallo antes de crear el documento y registrar evidencia.
- [ ] Escribir `docs/evaluaciones/planner.md` (A3): casos aislados con entradas, pasos, oráculos observables y negativos; capturar versión, plataforma, modelo, esfuerzo, medición y denominadores; distinguir pruebas estáticas de corridas reales; check `node --test tests/planner-validation/protocol.test.mjs`; expect exit 0.
- [ ] Documentar tarifas ausentes como sin dato, piso prestado, privacidad y autorización de presupuesto antes de inferencia; no cambiar niveles ni tarifas (A3); check `node --test tests/planner-validation/protocol.test.mjs`; expect exit 0.
- [ ] Enlazar protocolo desde `docs/como-funciona.md` (A3); check `node --test tests/planner-validation/protocol.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/protocol.test.mjs` — level 1; exit 0; covers A3.

## Evidence
- A1 red test before correction: `node --test tests/planner-validation/git-pr.test.mjs` failed 2/2 on the contradictory PR and `git init` instructions, as expected.
- A1 corrected contracts: `node --test tests/planner-validation/git-pr.test.mjs tests/context-size/sizes.test.mjs` passed 11/11; both new contract cases and size limits pass.
- `./verify --cambios` passed all 40 steps; `Fingerprint: dd743a0595cd`.
- A1 omission regression: `node --test tests/planner-validation/git-pr.test.mjs` failed 1/3 before correction because `prepare-project` instructed `run git init`.
- After correcting `prepare-project`, `node --test tests/planner-validation/git-pr.test.mjs tests/context-size/sizes.test.mjs` passed 12/12, including the new delegation/confirmation assertions.
- `./verify --cambios` passed all 40 steps; `Fingerprint: f92b56f76ab1`.
- A2 focused contract tests: `node --test tests/planner-validation/environment.test.mjs` passed 2/2.
- A2 segment verification: `node --test tests/planner-validation/environment.test.mjs tests/escalera/*.test.mjs tests/kit-run/fuera-sandbox.test.mjs` passed 118/118.
- `./verify --cambios` passed all 40 steps; `Fingerprint: 768701cf0d85`.
- A2 regression probe: `node --test tests/planner-validation/environment.test.mjs` failed 1/2 as expected on the `ENV` blocker label contradicting the four-item Blockers list.
- A2 terminology correction: `node --test tests/planner-validation/environment.test.mjs` passed 2/2; `fuera_sandbox` remains the distinct handoff.
- A2 segment verification: `node --test tests/planner-validation/environment.test.mjs tests/escalera/*.test.mjs tests/kit-run/fuera-sandbox.test.mjs` passed 118/118.
- `./verify --cambios` passed all 40 steps; `Fingerprint: c291cfa7129a`.
- A3 protocol and index checks: `node --test tests/planner-validation/protocol.test.mjs` passed 2/2; the initial red probe failed because the document and index were absent, and follow-up assertion mismatches were corrected before pass.
- Final verification: `TMPDIR=/tmp ./verify --sin-cache` passed all 40 steps (265 s); `Fingerprint: b5d69256cd6f`.

## Notes
- Ampliación autorizada por la persona: incluir `core/skills/prepare-project/SKILL.md` y extender la prueba A1 para resolver la omisión detectada.
- Segment 1 checkpoint: updated `core/agents/planner.md`, `core/skills/define-project/SKILL.md`, `tools/verify/workflow-contract.sh`; added `tests/planner-validation/git-pr.test.mjs`. Segment verification passed; test suite passed after correcting its match against the lower-case `ask` wording.
- Devuelto: omision — tramo 1 — `core/skills/prepare-project/SKILL.md:98`: el flujo de workspace todavía indica ejecutar `git init`; falta en Scope y conserva la contradicción de A1.
- Corregido solo ese faltante: `prepare-project` ahora pide a la persona ejecutar `git init` y espera confirmación antes de crear `.gitignore`; la prueba detecta tanto la delegación como la espera.
- Tramo 1: APPROVED; A1 comprobado en el flujo y sin cambios fuera de Scope. Fingerprint `f92b56f76ab1`; segment verification 12/12. Siguiente: tramo 2.
- Tramo 2 checkpoint: agregada prueba `tests/planner-validation/environment.test.mjs`; aclaradas reglas en `conduct.md` y `paused-and-interrupted.md`: resolución local a cargo del agente, `fuera_sandbox` delega solo el comando denegado y requiere leer el resultado antes de seguir, sin relanzar dentro del sandbox. Segment verification 118/118; `./verify --cambios` pasó (Fingerprint `768701cf0d85`).
- Devuelto: defecto — tramo 2 — `core/references/planner/conduct.md`: A2 exige conservar la lista de cuatro bloqueos, pero sigue llamando `ENV blocker` a la denegación del sandbox; alinear denominación sin alterar el traspaso.
- Tramo 2: APPROVED; A2 cumple la denominación y preserva el traspaso y la escalada. Segment verification 118/118 y `./verify --cambios` pasó (Fingerprint `c291cfa7129a`). Siguiente: tramo 3.
- Tramo 3 y revisión final: APPROVED. A1, A2 y A3 comprobados con D-01 y D-02; diff dentro de Scope, sin alteración de pruebas de aceptación. Verificación final pasó 40 pasos (265 s, Fingerprint `b5d69256cd6f`); revisión independiente sin hallazgos bloqueantes en archivos leídos.
