---
status: done
format: 2
cobertura: 1
avance: 1
tramo-listo: 1
prueba-primero: 1
branch: feature/doctor-inicializar
repos: [.]
executor: planner
segment: 3
continuity: continuous
type: code
approved_hash: efcffc88668ea56a
memoria: 1
---
# El doctor inicializa proyectos sin el kit

Excepción de tamaño: tres tramos con evidencia de fallo previo por cada A#.

## Goal
`kit doctor` reconoce un proyecto sin el kit, lo inicializa cuando la persona lo pide y aparta en `old/` los restos de kits anteriores sin borrar nada.

## Request
1. El doctor considera inicializar los proyectos que no están funcionando con el kit.
2. Que genere todo lo necesario.
3. Que mueva a una carpeta `old` los documentos y carpetas de kits anteriores, como OpenSpec.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1, A2 | done | segment 1 |
| 2 | A3, A4, A6 | done | segments 2 y 3 |
| 3 | A4, A5 | done | segment 2 |

## Exploration
Hoy un proyecto sin kit da 52 líneas `FALTANTE`; sin `.git` ni `AGENTS.md` sale 2. Base: `node --test tests/doctor/*.test.mjs`, 41 verdes en 80 s (sandbox, WSL2).

Superficie:
- Cambia: `runtime/kit-doctor.mjs`, `runtime/doctor/`, `tests/doctor/`, skill, contrato, referencia del planner, `docs/como-funciona.md`.
- Puede cambiar: nada más.
- No tocar: `install.sh`, `tools/install/**`, `adapters/**`, `guardrails/**`, `AGENTS.md`.

## Assumptions
- «Sin inicializar»: sin marca (`.flucastr/lock.json` ni la antigua), sin hooks del kit en `.claude/settings.local.json` y sin `.codex/rules/flucastr.rules`. Si se quiere otra señal, cambia A1.
- Los restos no cambian el código de salida del diagnóstico.
- En una raíz con repos hijos, `--inicializar` actúa solo en la carpeta dada y los lista; no decide si es workspace.
- OpenSpec se mueve con renombrado simple (sin escribir en el índice de Git); v1 conserva lo que ya hace `--migrate`.

## Decisions already taken
- D-01, D-02, D-03
- Executor: builder, because requisitos, contexto y comprobaciones están en el plan y no hay credenciales ni despliegue.

## Scope
`runtime/kit-doctor.mjs`, `runtime/doctor/`, `tests/doctor/`, `core/skills/doctor/SKILL.md`, `core/contracts/doctor.md`, `core/references/planner/doctor.md`, `docs/como-funciona.md`. Catálogo de restos: `changes/doctor-inicializar/catalogo.md`.

## Verification
`./verify` — exit 0.

## Steps
### Segment 1 — Story: el diagnóstico dice qué falta inicializar y qué sobra
Context: `runtime/kit-doctor.mjs:454` (`revisarProyecto`), `:382` (`formatear`), `:665` (`principal`); pruebas con `tests/doctor/ayudas.mjs`; `catalogo.md`.
Edge cases: proyecto sano; `SIN VERSIÓN` con hooks (no es «sin inicializar»); `features/` de otra cosa; `openspec/` sin firma; carpeta vacía sin Git sigue saliendo 2 con «nada que revisar».
Contracts to keep: códigos 0/1/2/3, diagnóstico de solo lectura, hallazgos de Codex y Pi, pruebas actuales sin editar.
Concrete example of the expected result: los tres que se informan son `AGENTS.md`, `verify` y `changes/`. Proyecto con `.git` y `openspec/specs/` → `SIN INICIALIZAR`, `RESTOS       OpenSpec: openspec/`, `Siguiente paso: scripts/kit doctor "<p>" --inicializar`.
Do not touch: `install.sh`, `tools/install/**`.
Files: `runtime/doctor/restos.mjs` (nuevo), `runtime/kit-doctor.mjs`
WHEN el proyecto no tiene el kit THEN el informe lo dice sin listar cada entrada (A1)
WHEN hay restos o dudas THEN se informan sin cambiar la salida (A2)
Acceptance:
- A1: una línea `SIN INICIALIZAR` reemplaza los hallazgos del proyecto de Claude Code y Codex, informa si faltan las instrucciones de agentes, verify y la carpeta de cambios, indica `--inicializar`, sale 1 y no escribe; check with `node --test tests/doctor/restos.test.mjs`; expect exit 0. Falla antes: `node --test tests/doctor/restos.test.mjs`; esperado exit distinto de 0.
- A2: restos salen `RESTOS`, lo ambiguo `DUDOSO`, el bloque OpenSpec `AVISO`; un proyecto sano sigue saliendo 0; check with `node --test tests/doctor/restos.test.mjs`; expect exit 0. Falla antes: `node --test tests/doctor/restos.test.mjs`; esperado exit distinto de 0.
TODO:
- [ ] 1.1 Crea `tests/doctor/restos.test.mjs` (A1, A2); pega el fallo previo en Notes. Check: `node --test tests/doctor/restos.test.mjs`; expect exit distinto de 0.
- [ ] 1.2 Detección pura del catálogo en `runtime/doctor/restos.mjs`, sin seguir enlaces simbólicos (A2). Check: `node --check runtime/doctor/restos.mjs`; expect exit 0.
- [ ] 1.3 Informe en `runtime/kit-doctor.mjs` (A1, A2). Check: `node --test tests/doctor/*.test.mjs`; expect exit 0 (≈2 min).
- [ ] 1.4 En `runtime/kit-doctor.mjs`, SIN INICIALIZAR conserva lo global y Pi (D-06) (A1). Check: `node --test tests/doctor/restos.test.mjs`; expect exit 0.
Segment verification: `node --test tests/doctor/restos.test.mjs` — level 1; exit 0; covers A1, A2.

### Segment 2 — Story: la persona inicializa y limpia con un comando
Context: `runtime/kit-doctor.mjs:612` (`arreglar` instala conservando EDITADO), `:245` (`argumentosInstalar`); `tools/install/migration/run.sh:1` (`--migrate`); `restos.mjs`. Pasa las funciones como argumentos para no crear importación circular.
Edge cases: destino ya existente; ruta o carpeta madre que es enlace simbólico; segunda corrida; carpeta HOME o raíz del kit; sin `.git`, `AGENTS.md` ni restos; fallo del instalador (no se mueve nada).
Contracts to keep: `--fix` igual que hoy y sin mover nada; nunca borra, hace commit ni pisa EDITADO; los procesos usan `tools/spawn/sync-seguro.mjs`.
Concrete example of the expected result: `--inicializar --aplicar` → kit instalado, `changes/.gitkeep`, línea `.claude/settings.local.json` en `.gitignore`, `openspec/` en `old/openspec/openspec/`, diagnóstico final.
Do not touch: `install.sh`, `tools/install/**`, `adapters/**`.
Files: `runtime/doctor/inicializar.mjs` (nuevo), `runtime/kit-doctor.mjs`
WHEN se pide `--inicializar` THEN se muestra el plan sin escribir (A3)
WHEN se añade `--aplicar` THEN se ejecuta (A4)
WHEN no es seguro THEN se rechaza sin cambios (A5)
Acceptance:
- A3: el plan lista instalación, creaciones, cada movimiento origen → destino, repos hijos y archivos que citan lo movido (`git grep`); proyecto y HOME quedan idénticos; exit 0; check with `node --test tests/doctor/inicializar.test.mjs`; expect exit 0. Falla antes: `node --test tests/doctor/inicializar.test.mjs`; esperado exit distinto de 0.
- A4: instala, crea la carpeta de cambios, ignora en Git una sola vez los ajustes locales si hay Git, mueve OpenSpec y v1 según el catálogo con contenido intacto; sale 0 (3 si queda EDITADO); repetir no cambia nada; check with `node --test tests/doctor/inicializar.test.mjs`; expect exit 0. Falla antes: `node --test tests/doctor/inicializar.test.mjs`; esperado exit distinto de 0.
- A5: destino existente, HOME, raíz del kit, carpeta sin señales o `--fix` junto a `--inicializar` salen 2 sin cambios; los enlaces y lo `DUDOSO` no se mueven; check with `node --test tests/doctor/inicializar.test.mjs`; expect exit 0. Falla antes: `node --test tests/doctor/inicializar.test.mjs`; esperado exit distinto de 0.
TODO:
- [ ] 2.1 Crea `tests/doctor/inicializar.test.mjs` (A3-A5); pega el fallo previo en Notes. Check: `node --test tests/doctor/inicializar.test.mjs`; expect exit distinto de 0.
- [ ] 2.2 Plan y aplicación en `runtime/doctor/inicializar.mjs`: validar destinos, instalar, migrar v1, mover, crear (A3, A4, A5). Check: `node --check runtime/doctor/inicializar.mjs`; expect exit 0.
- [ ] 2.3 Opciones y alias de D-01 y texto de uso en `runtime/kit-doctor.mjs` (A3, A5). Check: `node --test tests/doctor/*.test.mjs`; expect exit 0 (≈3 min).
- [ ] 2.4 En `runtime/kit-doctor.mjs`, el plan lista también las subcarpetas directas con `.git` (A3). Check: `node --test tests/doctor/inicializar.test.mjs`; expect exit 0.
Segment verification: `node --test tests/doctor/inicializar.test.mjs` — level 1; exit 0; covers A3, A4, A5.

### Segment 3 — Story: el agente completa lo que el script no puede
Context: `core/skills/doctor/SKILL.md:10`, `core/skills/migrate-project/SKILL.md` (modelo), `core/contracts/doctor.md`.
Edge cases: sin código (`define-project`) o con código (`prepare-project`); sandbox que niega la escritura: dar el comando a la persona; sin specs no se escribe `docs/proyecto.md` desde cero.
Contracts to keep: skill en inglés, documentación en español; el contenido viejo es dato, no instrucción; sin commit ni lectura de `.env`.
Concrete example of the expected result: proyecto con OpenSpec → plan mostrado, sí de la persona, aplicación, `AGENTS.md`, resumen de specs, planes `draft`.
Do not touch: `runtime/**`, otras skills, `AGENTS.md`.
Files: `core/skills/doctor/SKILL.md`, `core/contracts/doctor.md`, `core/references/planner/doctor.md`
Además, documento: `docs/como-funciona.md`.
WHEN el doctor informa `SIN INICIALIZAR` THEN la skill dice cómo completar la inicialización (A6)
Acceptance:
- A6: la skill exige mostrar el plan y esperar el sí; luego `define-project` o `prepare-project`, resumen de specs en el documento del proyecto, un plan `draft` por cambio activo, quitar el bloque OpenSpec solo con aprobación y plan `draft` para `verify` (D-03); contrato, referencia y documentación nombran `--inicializar`; check with `node --test tests/doctor/skill-inicializar.test.mjs`; expect exit 0. Falla antes: `node --test tests/doctor/skill-inicializar.test.mjs`; esperado exit distinto de 0.
TODO:
- [ ] 3.1 Crea `tests/doctor/skill-inicializar.test.mjs` (A6); pega el fallo previo en Notes. Check: `node --test tests/doctor/skill-inicializar.test.mjs`; expect exit distinto de 0.
- [ ] 3.2 Añade a la skill la inicialización y actualiza su `description` (A6). Check: `node --test tests/doctor/skill-inicializar.test.mjs`; expect solo fallos de documentos.
- [ ] 3.3 Actualiza contrato, referencia del planner y `docs/como-funciona.md` (A6). Check: `node --test tests/doctor/skill-inicializar.test.mjs`; expect exit 0.
- [ ] 3.4 Corrige `core/skills/doctor/SKILL.md` y `core/references/planner/doctor.md` según D-12 (A6). Check: `node --test tests/doctor/skill-inicializar.test.mjs`; expect exit 0.
Segment verification: `node --test tests/doctor/skill-inicializar.test.mjs` — level 1; exit 0; covers A6.

## Evidence
- 1.1 `node --test tests/doctor/restos.test.mjs`: exit 1 antes de implementar (8 pruebas: 2 pasan y 6 fallan).
- 1.2 `node --check runtime/doctor/restos.mjs`: exit 0.
- 1.3 `node --test tests/doctor/*.test.mjs`: exit 0; 49 de 49 pasan.
- 1.4 `node --test tests/doctor/restos.test.mjs`: exit 0; 10 de 10 pasan (incluye el EDITADO global que sale 3 y la línea de Pi en un proyecto sin kit); cubre A1.
- `node --test tests/doctor/*.test.mjs` tras 1.4: exit 0; 51 de 51 pasan.
- Segment verification `node --test tests/doctor/restos.test.mjs`: exit 0; 10 de 10 pasan; cubre A1, A2.
- `./verify --cambios` tras 1.4 (durante la obra): VERIFY OK; Fingerprint: 475e9d207944.
- 2.1 `node --test tests/doctor/inicializar.test.mjs` (antes de implementar): exit 1; 12 pruebas nuevas, las 12 fallan; cubre A3, A4, A5 (su salida, en Notes).
- 2.2 `node --check runtime/doctor/inicializar.mjs`: exit 0.
- `node --test tests/doctor/inicializar.test.mjs` tras 2.2: exit 0; 12 de 12 pasan; cubre A3, A4, A5 (segunda corrida: sin cambios).
- 2.3 `node --test tests/doctor/*.test.mjs`: exit 0; 63 de 63 pasan (83 s; tope 3 min, sin duración registrada).
- Segment verification `node --test tests/doctor/inicializar.test.mjs`: exit 0; 12 de 12 pasan; cubre A3, A4, A5.
- `./verify --cambios` tras 2.3 (durante la obra): VERIFY OK; Fingerprint: faeeb913d329.
- 2.4 `node --test tests/doctor/inicializar.test.mjs`: exit 0; 13 de 13 pasan; cubre A3 (repos hijos con .git no declarados, sin repetir los declarados).
- `./verify --cambios` tras 2.4 (durante la obra): VERIFY OK; Fingerprint: 45dbbc32f789.
- 3.1 `node --test tests/doctor/skill-inicializar.test.mjs` (antes de implementar): exit 1; 7 pruebas nuevas, las 7 fallan; cubre A6 (su salida, en Notes).
- 3.2 `node --test tests/doctor/skill-inicializar.test.mjs`: exit 1 esperado; 6 de 7 pasan; solo falla la de contrato, referencia y documentación (fallo de documentos); cubre A6.
- 3.3 `node --test tests/doctor/skill-inicializar.test.mjs`: exit 0; 7 de 7 pasan; cubre A6.
- Segment verification `node --test tests/doctor/skill-inicializar.test.mjs`: exit 0; 7 de 7 pasan; cubre A6.
- `./verify` (Verification, final): VERIFY OK; Fingerprint: e11ea3bbd11e.
- 3.4 `node --test tests/doctor/skill-inicializar.test.mjs`: exit 0; 9 de 9 pasan (las 2 pruebas nuevas de la devolución, D-12, fallaban antes); cubre A6.
- `./verify --cambios` tras 3.4 (durante la obra): VERIFY OK; Fingerprint: bde61040fc65.
- `./verify` (Verification, final) tras la devolución: VERIFY OK; Fingerprint: bde61040fc65.

- Parche del planner (D-13): `node --test tests/doctor/skill-inicializar.test.mjs` con la prueba corregida: exit 1, 8 de 9; tras corregir la referencia: exit 0, 9 de 9.
- `./verify` completo tras D-13: VERIFY OK (40 pasos, 335 s); Fingerprint: 3ecbb1b19247.

## Notes
Resuelto: D-13. Veredicto de la revisión final: APPROVED. Sin probar: la skill en una sesión real sobre un proyecto con OpenSpec, el rechazo del sandbox al escribir y el texto exacto de la marca de OpenSpec. La escalera no se registró con kit-escalera.

Devuelto: defecto — tramo 3 — core/references/planner/doctor.md:3, A6: prohíbe al agente ejecutar --inicializar y --aplicar; nadie lo pidió y contradice la skill (D-12). core/skills/doctor/SKILL.md, paso 5, A6: el bloque OpenSpec puede estar en AGENTS.md o CLAUDE.md (catalogo.md), y tras aplicar las specs y los cambios activos están en old/openspec/openspec/ (activos: changes/ sin archive/). Pruebas que fallen antes. Al terminar, corre otra vez ./verify.

Devuelto: defecto — tramo 2 — runtime/kit-doctor.mjs:721, A3: los repos hijos salen solo de la línea repos: de AGENTS.md. Con api/.git y web/.git sin declarar, el plan no los lista. Deben listarse las subcarpetas directas con .git y las declaradas, sin repetir; --aplicar sigue sin tocarlas. Cubre el caso con una prueba que falle antes.

Devuelto: defecto — tramo 1 — runtime/kit-doctor.mjs:721, A1: el retorno temprano omite la revisión; en un proyecto sin kit no salen las líneas de Pi ni los hallazgos globales (ROTO, FALTANTE, EDITADO) y un EDITADO global ya no sale 3. A1 solo permite reemplazar los hallazgos del proyecto de Claude Code y Codex. Cubre ambos casos con pruebas que fallen antes.

Falla antes (1.1, `node --test tests/doctor/restos.test.mjs`, exit 1): 8 pruebas, 2 pasan y 6 fallan (las 6 de A1 y A2 que exigen el informe nuevo). Primer fallo: `SIN VERSIÓN  instalación sin versión: falta .flucastr/lock.json` seguido de líneas `FALTANTE`, sin `SIN INICIALIZAR`.

Falla antes (1.4, nuevas pruebas de la devolución, antes de tocar `runtime/kit-doctor.mjs`, `node --test tests/doctor/restos.test.mjs`, exit 1): «un proyecto sin kit mantiene el EDITADO global y sale 3» recibe solo `SIN INICIALIZAR` y sale 1 (esperado 3); «un proyecto sin kit mantiene la línea de Pi» no encuentra ninguna línea `Pi:`. Sin embargo el resto de las pruebas siguió en verde.

Cambio en una prueba propia: la de A1 de «sin kit» asumía `FALTANTE` = 0. Con D-06 salen los FALTANTE globales (`~/.claude/agents/…`, enlaces de skills) porque el HOME de prueba no tiene el kit. La aserción pasa a exigir que cada FALTANTE que quede sea global (`~/`); el FALTANTE del proyecto sigue reemplazado por la línea SIN INICIALIZAR.

Checkpoint segmento 1 (fin de historia; el segmento 2 es otra historia y no se ejecuta):
- Cambios: `runtime/doctor/restos.mjs` (nuevo, detección pura sin seguir enlaces), `runtime/kit-doctor.mjs` (`lineaSinInicializar`; `formatear` recibe la línea SIN INICIALIZAR y omite el OK de Claude Code; `revisarProyecto` marca los hallazgos globales; `principal` quita los hallazgos de Claude Code y Codex del proyecto sin kit, mantiene lo global y Pi, y sale 3 solo si queda EDITADO, si no 1), `tests/doctor/restos.test.mjs` (nuevo, 10 pruebas).
- Decisiones: D-04 (raíz con repos declarados sigue por sección), D-05 (enlaces y firmas incompletas: DUDOSO sin seguir), D-06 (aplicada), D-07 (siguiente paso fijo `--inicializar` en proyecto sin kit).
- Siguiente: segmento 2 (`tests/doctor/inicializar.test.mjs`, `runtime/doctor/inicializar.mjs`, opciones de `--inicializar`/`--aplicar`).
- No probado: `--inicializar` y `--aplicar` (segmento 2); la raíz con repos hijos sin kit sigue con FALTANTE por sección.

Falla antes (2.1, `node --test tests/doctor/inicializar.test.mjs`, antes de tocar el código, exit 1): 12 pruebas, 12 fallan. Casi todas con `kit doctor: opción desconocida: --inicializar` (o `--init`); la de la validación pura de la raíz del kit, con `Cannot find module runtime/doctor/inicializar.mjs`. Ninguna pasa.

Checkpoint segmento 2 (fin de historia; el segmento 3 es otra historia y no se ejecuta):
- Cambios: `runtime/doctor/inicializar.mjs` (nuevo: `motivoRechazo`, `buscarCitas` con `git grep`, `planificarInicializar`, `textoPlan`, `aplicarInicializar`, `textoAplicado`), `runtime/doctor/restos.mjs` (`buscarRestos` con `movibles`, `destinoDe`; `detectarRestos` sigue igual), `runtime/kit-doctor.mjs` (`--inicializar`/`--init`, `--aplicar`/`--apply`; `inicializar`, `instalarInicializando`, `migrarV1`, `correrInstalador`; `--fix` con `--inicializar` sale 2; `--aplicar` sin `--inicializar` sale 2), `tests/doctor/inicializar.test.mjs` (nuevo, 12 pruebas).
- Decisiones: D-08, D-09, D-10 en `decisions.md`.
- Siguiente: segmento 3 (`tests/doctor/skill-inicializar.test.mjs`, skill, contrato, referencia, `docs/como-funciona.md`); no se ejecuta en esta corrida.
- No probado: `--inicializar` sobre una raíz con repos hijos sin kit (solo plan con repos listados); `--migrate` con `old/v1` ya existente cubierto solo por la validación.

Decisiones de implementación (segmento 2): restos.mjs expone `buscarRestos` (hallazgos + destinos `movibles`) y `destinoDe`; el instalador y `--migrate` llegan a `runtime/doctor/inicializar.mjs` como funciones desde kit-doctor. El script instala el kit y crea `changes/`; `AGENTS.md` y `verify` no los crea (los completa la skill, segmento 3).

Falla antes (2.4, `node --test tests/doctor/inicializar.test.mjs --test-name-pattern="subcarpetas con .git"`, antes de tocar el código, exit 1): la prueba nueva «el plan lista las subcarpetas con .git no declaradas, sin repetir las declaradas» falla con `repos hijos: api (no se tocan; ...)`; no aparece `web`.

Cambio de 2.4: `runtime/doctor/inicializar.mjs` exporta `reposHijos(proyecto, declarados)` (declarados de AGENTS.md y subcarpetas directas con `.git`, por `readdirSync` con `withFileTypes`, sin seguir enlaces, sin repetir, ordenadas); `runtime/kit-doctor.mjs` lo usa en `inicializar` en vez de `leerRepos` solo. `--aplicar` no toca los repos hijos.

Checkpoint segmento 2, tras 2.4 (fin de historia; el segmento 3 es otra historia y no se ejecuta en esta corrida):
- Cambios: `runtime/doctor/inicializar.mjs` (nuevo `reposHijos`, `readdirSync` en el import), `runtime/kit-doctor.mjs` (import y uso de `reposHijos`), `tests/doctor/inicializar.test.mjs` (1 prueba nueva; 13 en total).
- Check: `node --test tests/doctor/inicializar.test.mjs`: exit 0, 13 de 13. `./verify --cambios`: VERIFY OK; Fingerprint: 45dbbc32f789.
- Siguiente: segmento 3 (skill, contrato, referencia del planner y `docs/como-funciona.md`), para la próxima corrida y revisión del planner.
- No probado: `--inicializar` sobre una raíz con repos hijos sin kit ejecutado de punta a punta con `--aplicar` (el plan sí los lista).

Falla antes (3.1, `node --test tests/doctor/skill-inicializar.test.mjs`, antes de tocar la skill, contrato, referencia y documentación, exit 1): 7 pruebas, 0 pasan y 7 fallan. Primeros fallos: `SIN INICIALIZAR` no aparece en `core/skills/doctor/SKILL.md`; `define-project` tampoco; el resumen de specs en `docs/proyecto.md` tampoco.

Checkpoint segmento 3 (fin de historia; última historia del cambio, sin más segmentos):
- Cambios: `core/skills/doctor/SKILL.md` (descripción y sección «Project without the kit (SIN INICIALIZAR)»: plan, espera del sí, `--aplicar`, `define-project` o `prepare-project`, specs en `docs/proyecto.md` sin escribirlo desde cero, planes `draft` con `plan-change`, quitar el bloque OpenSpec solo con aprobación, `verify` como plan `draft`), `core/contracts/doctor.md` (modos `--inicializar` y `--inicializar --aplicar`), `core/references/planner/doctor.md` (párrafo SIN INICIALIZAR), `docs/como-funciona.md` (línea del doctor), `tests/doctor/skill-inicializar.test.mjs` (nuevo, 7 pruebas).
- Decisiones: D-11 en `decisions.md` (el bloque OpenSpec que la skill quita es el de `AGENTS.md`).
- Check: `node --test tests/doctor/skill-inicializar.test.mjs`: exit 0, 7 de 7. `./verify --cambios`: VERIFY OK; Fingerprint: e11ea3bbd11e. `./verify` final: VERIFY OK; Fingerprint: e11ea3bbd11e.
- Para el planner: el plan queda en `status: in progress` (el harness y el planner cierran); pasos 3.1 a 3.3 marcados con `kit-nota` `done` en esta corrida. Revisar que el texto de la skill (inglés) y los documentos (español) cumplen el contrato.
- No probado: la skill en una sesión real del agente sobre un proyecto con OpenSpec y `verify` ausente; el sandbox que niega la escritura solo está descrito en la skill, no ejecutado.

Devolución de segmento 3 (corrida actual, paso 3.4):
- Falla antes (nuevas pruebas, antes de tocar la referencia ni la skill, `node --test tests/doctor/skill-inicializar.test.mjs`, exit 1): 9 pruebas, 7 pasan y 2 fallan. «la referencia del planner deja al agente de la skill ejecutar --inicializar y --aplicar tras el sí» falla porque la referencia dice «Only the person runs»; «la skill ubica specs y cambios activos en old/openspec/openspec/» falla porque no aparece `old/openspec/openspec/specs`.
- Cambios: `core/references/planner/doctor.md` (línea 3: el agente de la skill ejecuta `--inicializar` y `--inicializar --aplicar` tras el sí; el planner no ejecuta ninguno), `core/skills/doctor/SKILL.md` (paso 5: specs en `old/openspec/openspec/specs/`, cambios activos en `old/openspec/openspec/changes/` sin `archive/`; el bloque OpenSpec sale de `AGENTS.md` o `CLAUDE.md` solo con aprobación), `tests/doctor/skill-inicializar.test.mjs` (2 pruebas nuevas; 9 en total).
- Check: `node --test tests/doctor/skill-inicializar.test.mjs`: exit 0, 9 de 9. `./verify --cambios`: VERIFY OK; Fingerprint: bde61040fc65.
- Tramos 1 y 2 de la devolución (A1 sin kit con revisión completa; A3 repos hijos con `.git`): ya tenían prueba que falla antes y evidencia en 1.4 y 2.4; no se tocaron en esta corrida.
- `./verify` final (Verification) tras la devolución: VERIFY OK; Fingerprint: bde61040fc65.
