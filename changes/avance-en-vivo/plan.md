---
status: done
format: 2
cobertura: 1
prueba-primero: 1
branch: feature/avance-en-vivo
base: main
repos: [.]
executor: builder
segment: 3
type: code
approved_hash: 7a632fa4a7613194
---
# Avance en vivo del builder

## Goal
Mientras el builder trabaja, la persona abre `changes/<nombre>/avance.md` y ve cada tramo y paso con los mismos números del plan, distinguiendo lo declarado de lo verificado.

## Request
1. Ver en tiempo real cómo el builder va marcando el avance.
2. Que tareas, tramos y criterios conversen entre sí y se entienda.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1, A2: archivo de avance | done | segment 1 |
| 1 | A3: el builder informa cada paso | done | segment 2 |
| 2 | A4: numeración de pasos y A# | done | segment 3 |

## Exploration
Hoy el builder no marca casillas (R03), `state.json` cambia solo al registrar un intento y no hay una vista por paso. `kit-nota` ya anexa a `progress.jsonl` en las tres herramientas, sin hook. Los tipos `paso_iniciado` y `casilla_marcada` ya existen y los leen `estado.mjs` y `resumen.mjs`. `builder.md` más `execute-plan/SKILL.md` miden 5112 de 5120 B; la plantilla, 3056 de 3072 B, con tres copias idénticas.
Superficie:
- Cambia: `observability/progress/avance.mjs` (nuevo), `scripts/kit-nota.mjs`, `tools/run/estado.mjs`, `core/skills/execute-plan/SKILL.md`, `core/skills/execute-plan/references/detalle.md`, `.gitignore`, `scripts/review-plan.mjs`, las tres copias de la plantilla.
- Puede cambiar: `tests/progress/`, `tests/kit-run/estado.test.mjs`, `tests/builder-contract.mjs`, `tests/review-plan/`, `docs/como-funciona.md`, `tools/verify/areas.json`.
- No tocar: `planner.md`, `builder.md`, `AGENTS.md`, `kit-close`, hook de Claude, `linea.mjs` (`kit estado`), modo ticket.

## Decisions already taken
- D-01, D-02, D-03, D-04
- Executor: builder, porque requisitos, archivos y comprobaciones están definidos y no hay credenciales ni despliegue.

## Assumptions
- Los títulos del plan siguen siendo `### Segment N — Story:`; «Tramo» es lo que muestra `avance.md`. Si se quieren títulos en español, se suma un tramo que cambia los lectores.
- El modo ticket y `kit estado` quedan igual. Si deben mostrar lo mismo, es otro tramo.

## Scope
`observability/progress/avance.mjs`, `scripts/kit-nota.mjs`, `tools/run/estado.mjs`, `core/skills/execute-plan/SKILL.md`, `core/skills/execute-plan/references/detalle.md`, `.gitignore`, `scripts/review-plan.mjs`, `templates/plan.md`, `core/skills/plan-change/templates/plan.md`, `core/skills/plan-change/references/template.md` y la salida generada `avance.md`.
Scope ampliable para pruebas: `tests/progress/`, `tests/kit-run/estado.test.mjs`, `tests/builder-contract.mjs`, `tests/review-plan/`
Scope ampliable para inventarios: `tools/verify/areas.json`
Scope ampliable para documentación: `docs/como-funciona.md`
Scope ampliable para registros del cambio: `changes/avance-en-vivo/**`

## Verification
`./verify` — exit 0 (≈ varios minutos; sin medir).

## Steps
### Segment 1 — Story: archivo de avance por paso
Files: `observability/progress/avance.mjs`, `scripts/kit-nota.mjs`, `tools/run/estado.mjs`
WHEN se corre `kit-nota <plan> start 1.1` o `done 1.1` THEN `avance.md` refleja ese paso (A1)
WHEN el harness registra un intento THEN `avance.md` muestra el estado del tramo (A2)
Contrato de `avance.md`: encabezado «generado, no editar»; por tramo `Tramo N de T — <título> · <estado>`, también desde `tramo-N.md`; por paso `[ ]`, `[>]` o `[x]`, número, acción sin `Check:`, A# y hora. Número: el escrito en el paso o, sin él, `N.posición`. `[x]` se rotula «declarado»; el tramo es «verificado» solo si `state.json` dice `hecho`. Muestra el último `bloqueo` posterior al último paso.
Acceptance:
- A1: `start`/`done` anexan `paso_iniciado`/`casilla_marcada` con `o: builder` y regeneran el archivo; un número inexistente sale 2 sin escribir; el plan no cambia; check `node --test tests/progress/avance.test.mjs`; expect exit 0. Falla antes: `node --test tests/progress/avance.test.mjs`; esperado exit distinto de 0.
- A2: `escribirEstado` regenera `avance.md`; `hecho` se ve «verificado», `pausado` y `devuelto` con su nombre; un fallo al escribirlo no lanza; check `node --test tests/progress/avance.test.mjs tests/kit-run/estado.test.mjs`; expect exit 0. Falla antes: `node --test tests/progress/avance.test.mjs`; esperado exit distinto de 0.
TODO:
- [ ] 1.1 Antes de editar, escribir `tests/progress/avance.test.mjs` (A1, A2). Check: `node --test tests/progress/avance.test.mjs`; expect fallo.
- [ ] 1.2 Crear `observability/progress/avance.mjs` según el contrato (A1, A2). Check: `node --check observability/progress/avance.mjs`; expect exit 0.
- [ ] 1.3 Añadir `start` y `done` en `scripts/kit-nota.mjs` (A1). Check: `node tests/progress/run.mjs`; expect exit 0.
- [ ] 1.4 Regenerar el avance desde `tools/run/estado.mjs` (A2). Check: `node --test tests/progress/avance.test.mjs tests/kit-run/estado.test.mjs`; expect exit 0.
Segment verification: `node --test tests/progress/avance.test.mjs tests/progress/run.mjs tests/kit-run/estado.test.mjs` — level 1; exit 0; covers A1, A2.

### Segment 2 — Story: el builder informa cada paso
Excepción de tamaño: cuatro archivos; el cuarto corrige el encabezado del avance.
Files: `core/skills/execute-plan/SKILL.md`, `core/skills/execute-plan/references/detalle.md`, `.gitignore`, `observability/progress/avance.mjs`
WHEN el builder ejecuta un paso THEN avisa al empezar y, con su comprobación en verde, al terminar, y su tramo se ve «en curso» (A3)
Contracts to keep: tope de 5120 B y frases que exigen las pruebas; no marca casillas ni edita el plan; un fallo de `kit-nota` no detiene el trabajo; en modo ticket no se usa.
Acceptance:
- A3: la instrucción está en la skill y el detalle; `changes/*/avance.md` se ignora en git; un tramo sin estado y con un paso declarado dice «en curso» (cambia esa aserción de «pendiente»); check `node --test tests/progress/avance.test.mjs tests/acceptance/builder-contract.test.mjs tests/context-size/sizes.test.mjs tests/contracts/coherence.test.mjs`; expect exit 0. Falla antes: `node --test tests/acceptance/builder-contract.test.mjs`; esperado exit distinto de 0.
TODO:
- [ ] 2.1 Antes de editar, añadir la aserción en `tests/builder-contract.mjs` (A3). Check: `node --test tests/acceptance/builder-contract.test.mjs`; expect fallo.
- [ ] 2.2 Añadir la instrucción en la skill, su detalle la línea en `.gitignore` y el encabezado «en curso» (A3). Check: `node --test tests/progress/avance.test.mjs tests/acceptance/builder-contract.test.mjs tests/context-size/sizes.test.mjs tests/contracts/coherence.test.mjs`; expect exit 0.
Segment verification: `node --test tests/progress/avance.test.mjs tests/acceptance/builder-contract.test.mjs tests/context-size/sizes.test.mjs tests/contracts/coherence.test.mjs` — level 1; exit 0; covers A3.

### Segment 3 — Story: numeración que conversa
Excepción de tamaño: cuatro archivos de producto, porque tres son copias idénticas de la plantilla.
Files: `scripts/review-plan.mjs`, `templates/plan.md`, `core/skills/plan-change/templates/plan.md`, `core/skills/plan-change/references/template.md`
WHEN un plan nuevo declara `avance: 1` THEN `review-plan` avisa pasos mal numerados y A# desordenados, sin tomar números como rutas (A4)
Contracts to keep: planes sin la marca no reciben avisos nuevos; plantillas idénticas y ≤ 3072 B.
Acceptance:
- A4: la plantilla trae `avance: 1` y pasos `1.1`; avisa si un paso no es `<tramo>.<posición>` o si los A# definidos no crecen en orden de aparición; un número `1.1` no cuenta como ruta; check `node --test tests/review-plan/avance.test.mjs tests/context-size/sizes.test.mjs tests/kit-scope/alcance.test.mjs`; expect exit 0. Falla antes: `node --test tests/review-plan/avance.test.mjs`; esperado exit distinto de 0.
TODO:
- [ ] 3.1 Antes de editar, escribir `tests/review-plan/avance.test.mjs` (A4). Check: `node --test tests/review-plan/avance.test.mjs`; expect fallo.
- [ ] 3.2 Añadir los avisos en `scripts/review-plan.mjs` (A4). Check: `node --test tests/review-plan/*.test.mjs`; expect exit 0.
- [ ] 3.3 Actualizar las tres plantillas y describir `avance.md` en `docs/como-funciona.md` (A4). Check: `node --test tests/review-plan/avance.test.mjs tests/context-size/sizes.test.mjs tests/kit-scope/alcance.test.mjs`; expect exit 0.
Segment verification: `node --test tests/review-plan/*.test.mjs tests/context-size/sizes.test.mjs tests/kit-scope/alcance.test.mjs` — level 1; exit 0; covers A4.

## Evidence
- 1.1 `node --test tests/progress/avance.test.mjs` → exit 1 (falla esperada: módulo ausente).
- 1.2 `node --check observability/progress/avance.mjs` → exit 0.
- 1.3 `node tests/progress/run.mjs` → exit 0.
- 1.4 `node --test tests/progress/avance.test.mjs tests/kit-run/estado.test.mjs` → exit 0.
- Segment verification `node --test tests/progress/avance.test.mjs tests/progress/run.mjs tests/kit-run/estado.test.mjs` → exit 0 (21 pruebas pasan, 0 fallan).

$ node --test tests/progress/avance.test.mjs tests/acceptance/builder-contract.test.mjs tests/context-size/sizes.test.mjs tests/contracts/coherence.test.mjs
ℹ pass 21
ℹ fail 0
ℹ duration_ms 383.042271
exit 0

$ ./verify --cambios
verify: 40 pasos; detalle en pruebas/.temporales/verify.log; 106 s; corrieron 14, reutilizados 2, no afectados 24; los más lentos: 5 (21 s), 6b (21 s), 6 (18 s)
resultado registrado: Fingerprint: ab527b95b778
VERIFY OK
exit 0

$ node --test tests/review-plan/*.test.mjs
ℹ pass 82
ℹ fail 0
exit 0

$ node --test tests/review-plan/avance.test.mjs tests/context-size/sizes.test.mjs tests/kit-scope/alcance.test.mjs
ℹ pass 65
ℹ fail 0
exit 0

$ node --test tests/review-plan/*.test.mjs tests/context-size/sizes.test.mjs tests/kit-scope/alcance.test.mjs
ℹ pass 141
ℹ fail 0
exit 0

$ ./verify
verify: 40 pasos; detalle en pruebas/.temporales/verify.log; 199 s; corrieron 23, reutilizados 17, no afectados 0; los más lentos: 13 (80 s), 5 (22 s), 6b (21 s)
resultado registrado: Fingerprint: 43c38ec5a5a7
VERIFY OK
exit 0

## Notes
- Revisión final (planner): APPROVED. 153 pruebas, exit 0; `./verify` ya registrado (Fingerprint 43c38ec5a5a7). A3 probada en real: el tramo 3 avisó 3.1–3.3 sin pedírselo en el lanzamiento. Único error de `kit-scope`: `.gitignore`, falso (*Scope* lo nombra).
- Revisión del tramo 2 (planner): APPROVED; 21 pruebas, exit 0. `kit-scope` marca `.gitignore` aunque *Scope* lo nombra (falla de la herramienta). Menor: al hacer sitio, `SKILL.md` perdió «capture the starting state… smallest in-scope change» (sigue en `detalle.md`). Sin probar: avisos en otro proyecto (`node scripts/kit-nota.mjs` es relativo al kit).
- Tramo 1 registrado con `--resuelto --revision-aprobada` (2026-12-07, con el sí de la persona). Antes, la puerta falló: sin modo ticket exige Coverage, A# y casillas de todo el plan, y no lee `check` sin `with` ni evidencia sin `$ comando`/`exit`. Marcó 1.1–1.4 aun fallando; se desmarcaron.
- Revisión del tramo 1 (planner, 2026-12-07): A1 y A2 cumplen (21 pruebas, exit 0, y flujo probado sobre una copia). Sin registrar en `runs.jsonl`: `kit-scope` marca 3 archivos porque *Scope* no los nombraba (error del plan, corregido; espera aprobación).
- Hallazgo menor: el encabezado dice «pendiente» mientras hay pasos en curso; propuesto en el tramo 2.
- Ajeno al cambio: `tests/kit-run/retorno-invalido.test.mjs` falla igual en `main`.
- Falla antes (A1 y A2, antes de cambiar nada) `node --test tests/progress/avance.test.mjs` → exit 1: «Could not find 'tests/progress/avance.test.mjs'».
- `./verify --cambios` tras el tramo 1 → exit 0 («VERIFY OK»; 8 pasos corrieron, 1 reutilizado). Demo de salida en scratchpad con un plan copiado (no en esta carpeta).
- Tramo 1 completo; tramos 2 y 3 quedan pendientes para su propia aprobación (sin `continuity`, no se avanza `segment:`).
- Tramo 2, paso 2.1 (fallo esperado, antes de implementar): `node --test tests/acceptance/builder-contract.test.mjs` → exit 1; cola: «A3 avisos por paso: condiciones sin cumplir: SKILL.md: start antes del paso | SKILL.md: done al pasar la comprobación | SKILL.md: un fallo de kit-nota no detiene el trabajo | detalle: el modo ticket no usa kit-nota | .gitignore: changes/*/avance.md ignorado» (`ERR_ASSERTION`). Es el registro previo de «Falla antes» de A3.
- Checkpoint tramo 1: nuevos `tests/progress/avance.test.mjs`, `observability/progress/avance.mjs`; cambiados `scripts/kit-nota.mjs` (start/done, regenera avance.md), `tools/run/estado.mjs` (escribirEstado llama a escribirAvance). Decisión D-05 en decisions.md.
- Checkpoint tramo 2: cambiados `core/skills/execute-plan/SKILL.md` (paso con kit-nota start/done; `type: docs` pasa a detalle para caber en 5120 B: builder.md + SKILL.md = 5086 B), `core/skills/execute-plan/references/detalle.md` (secciones «Type docs» y «Step reports»), `.gitignore` (`changes/*/avance.md`), `observability/progress/avance.mjs` (tramo sin estado con paso reportado → «en curso»), `tests/builder-contract.mjs` (aserción A3), `tests/progress/avance.test.mjs` (aserción «en curso»). Sin cambios en builder.md ni en el modo ticket. Decisiones D-06 y D-07 en decisions.md. Check segmento: exit 0 (21 pruebas).
- Tramo 2 reporta cada paso con kit-nota: 2.1 y 2.2 registrados en progress.jsonl. El tramo 3 sigue pendiente para su propia aprobación.
- Tramo 3, paso 3.1 (falla esperada, antes de implementar; registrado en Notes como «Falla antes»): `node --test tests/review-plan/avance.test.mjs` → exit 1; «Could not find 'tests/review-plan/avance.test.mjs'» antes de crear el archivo. Tras crearlo, exit 1: faltan los avisos A4 y `1.1` se toma como ruta («ruta de A# fuera de Files: «1.1»»).
- Tramo 3 checkpoint: nuevos `tests/review-plan/avance.test.mjs`; cambiados `scripts/review-plan.mjs` (`avanceWarnings`, filtro de `1.1` en `criterionPaths`), `templates/plan.md` (`avance: 1`, pasos `1.1`/`1.2`; «exige » quitado del comentario de `prueba-primero`; 3068 B), `core/skills/plan-change/references/template.md` (copia idéntica; `core/skills/plan-change/templates/plan.md` es un enlace simbólico a `templates/plan.md`), `docs/como-funciona.md` (párrafo «Avance en vivo»). Decisiones D-08 y D-09 en decisions.md. Checks: 3.2 exit 0 (82 pruebas); 3.3 exit 0 (65); verificación del tramo exit 0 (141).
- Tramo 3 es el final; sin `continuity`, completar el tramo activo deja `status: done`. `TMPDIR` sin definir: `./verify` corrió tal cual (sin `TMPDIR=/tmp`). Fingerprint 43c38ec5a5a7.
- Pendiente de la persona: commit y, si corresponde, merge a `main` (no hecho por el builder).
