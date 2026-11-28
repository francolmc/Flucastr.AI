---
status: done
format: 2
branch: feature/P05-guardrails
base: main
repos: [.]
executor: builder
segment: 5
continuity: continuous
type: code
---
# P05-guardrails

## Goal
Reunir la lógica de permisos y validación en `guardrails/`, manteniendo compatibles las rutas existentes y documentando los límites reales de la barrera.

## Exploration
La persona confirmó un solo repositorio y la solución D-01 y D-02. `scripts/resolver.mjs` importa los deny desde `adapters/`; el instalador de Claude invoca `scripts/permissions-hook.mjs`. El hook incorpora esa ruta al comando instalado y reconoce entradas existentes por ella; también expone funciones al importar. Las pruebas importan las rutas antiguas. La comprobación inicial indicada en A1 pasó 65 pruebas en aproximadamente 6 s en este host; `./verify` inicial: no verificado. No hay pantallas ni despliegue.

## Evaluation
Reunir implementaciones con envoltorios conserva consumidores y evita duplicar lógica; requiere cuidar imports relativos, ejecución directa y marcador instalado. Se mantiene el cableado de adaptadores. Riesgo alto: permisos. No se pretende ampliar ni reducir protección.

## Decisions already taken
- D-01, D-02
- Executor: builder, solicitado por la persona y necesario para un cambio no pequeño. Requisitos y dependencias accesibles, comprobaciones y errores definidos; sin credenciales ni despliegue.

## Validation
La persona confirmó la solución antes de redactar los tramos. Puerta 1: la persona aprobó el plan y sus criterios.

## Scope
`guardrails/`, los cinco archivos `scripts/permissions-hook.mjs`, `scripts/hook-shell.mjs`, `scripts/hook-decidir.mjs`, `adapters/claude-code/deny.mjs`, `adapters/codex/deny.mjs`, `docs/reglas-deny.md`, `evals/builder/lib/variante.mjs`, `tests/evals-builder/variante.test.mjs`, `tests/kit-run/run.mjs` y pruebas de permisos necesarias para comprobar compatibilidad. No tocar `old/`, `changes/done/` ni `pruebas/.temporales/` manualmente. No cambiar el cableado ni contratos públicos, decisiones de seguridad o cobertura existente. `./verify` puede escribir sus temporales habituales. Mantener salida estándar, error, códigos, exports, entrada estándar y comando instalado; errores siguen comportándose igual. Si una prueba exige texto literal, trasladar su comprobación sin debilitarla. No editar archivos con tope sin medir antes `wc -c` y respetar los límites de AGENTS.md.

## Verification
`./verify` — nivel 3, salida 0 (A2; duración no verificada). Ejecutar además A1 completo (≈6 s). Registrar resultados reales; cualquier aspecto no comprobado se declara «no verificado».

Excepción de tamaño: cinco módulos independientes, cada traslado requiere dos archivos de producto; cinco tramos conservan el máximo de tres por tramo sin dividir artificialmente un módulo.
Revisión: fin de historia

## Steps
### Segment 1 — Story: compatibilidad de permisos al reunir su lógica
Files: `scripts/hook-shell.mjs`, `guardrails/hook-shell.mjs`, `evals/builder/lib/variante.mjs`
Acceptance:
- A1: las rutas antiguas conservan su comportamiento y exports; comprobar con `node --test tests/permissions-v2.test.mjs tests/permissions-contract/*.test.mjs`; expect exit 0.
TODO:
- [x] Trasladar analizador y dejar reexportación compatible en `scripts/hook-shell.mjs` (A1). Check: `node --test tests/permissions-contract/hook-shell.test.mjs`; salida 0.
- [x] Incluir `guardrails/` al copiar la variante del kit para el banco; mantener las demás copias (A1, A2). Check: `node --test tests/evals-builder/correr.test.mjs`; salida 0 (≈9 s).
- [x] Actualizar el kit ficticio de `tests/evals-builder/variante.test.mjs` y comprobar que copia `guardrails/`, sin debilitar aserciones (A2). Check: `node --test tests/evals-builder/variante.test.mjs`; salida 0.
Segment verification: `node --test tests/permissions-contract/hook-shell.test.mjs` — level 1; exit 0; covers A1.

### Segment 2 — Story: compatibilidad de permisos al reunir su lógica
Files: `scripts/hook-decidir.mjs`, `guardrails/hook-decidir.mjs`
Acceptance:
- A1: la decisión conserva su comportamiento y exports; comprobar con `node --test tests/permissions-contract/hook-decision.test.mjs`; expect exit 0.
TODO:
- [x] Trasladar decisión y dejar reexportación compatible, ajustando imports (A1). Check: `node --test tests/permissions-contract/hook-decision.test.mjs`; salida 0.
Segment verification: `node --test tests/permissions-contract/hook-decision.test.mjs` — level 1; exit 0; covers A1.

### Segment 3 — Story: compatibilidad de permisos al reunir su lógica
Files: `scripts/permissions-hook.mjs`, `guardrails/permissions-hook.mjs`, `docs/reglas-deny.md`
Acceptance:
- A1: ejecución e importación antiguas conservan comportamiento, incluido marcador y comando instalado; comprobar con `node --test tests/permissions-contract/hook.test.mjs`; expect exit 0.
TODO:
- [x] Trasladar hook y crear envoltorio ejecutable e importable, conservando la ruta histórica instalada (A1). Check: `node --test tests/permissions-contract/hook.test.mjs`; salida 0.
- [x] Documentar rutas reales y límites de barrera en `docs/reglas-deny.md`, sin afirmar protección no verificada (A1). Check: `git diff --check`; salida 0.
Segment verification: `node --test tests/permissions-contract/hook.test.mjs` — level 1; exit 0; covers A1.

### Segment 4 — Story: compatibilidad de permisos al reunir su lógica
Files: `adapters/claude-code/deny.mjs`, `guardrails/deny-claude.mjs`
Acceptance:
- A1: el deny de Claude mantiene exports y resultados; comprobar con `node --test tests/permissions-v2.test.mjs tests/permissions-contract/*.test.mjs`; expect exit 0.
TODO:
- [x] Trasladar lógica deny Claude y reexportar desde el adaptador, ajustando imports (A1). Check: `node --test tests/permissions-v2.test.mjs tests/permissions-contract/*.test.mjs`; salida 0.
Segment verification: `node --test tests/permissions-v2.test.mjs tests/permissions-contract/*.test.mjs` — level 1; exit 0; covers A1.

### Segment 5 — Story: compatibilidad de permisos al reunir su lógica
Files: `adapters/codex/deny.mjs`, `guardrails/deny-codex.mjs`
Acceptance:
- A1: las cinco rutas antiguas conservan salida, códigos y exports; comprobar con `node --test tests/permissions-v2.test.mjs tests/permissions-contract/*.test.mjs`; expect exit 0.
- A2: `./verify` pasa; comprobar con `./verify`; expect exit 0.
TODO:
- [x] Trasladar lógica deny Codex y reexportar desde el adaptador, ajustando imports (A1). Check: `node --test tests/permissions-v2.test.mjs tests/permissions-contract/*.test.mjs`; salida 0.
- [x] Añadir pruebas de compatibilidad faltantes para CLI, errores, configuración instalada y exports, sin debilitar pruebas existentes (A1). Check: `node --test tests/permissions-v2.test.mjs tests/permissions-contract/*.test.mjs`; salida 0; comprobar sensibilidad con entrada inválida o mutación aislada y registrar resultado.
- [x] En `tests/kit-run/run.mjs`, incluir `guardrails/` en el kit ficticio de puerta-preflight sin debilitar sus aserciones (A2). Check: `node tests/kit-run/run.mjs`; salida 0.
- [x] Ejecutar verificación final (A2). Check: `./verify`; salida 0.
Segment verification: `node --test tests/permissions-v2.test.mjs tests/permissions-contract/*.test.mjs` — level 1; exit 0; covers A1.

## Evidence

- Revisión del planner A1 (D-02): rutas históricas reexportan los cinco módulos; el hook conserva la ruta instalada. Suite A1: exit 0, registrada abajo.
- Revisión del planner A2 (D-01, D-02): `node scripts/kit-verificado.mjs estado --nivel aceptacion` exit 0; Fingerprint: 4294c33cf26a; verify aprobado para la huella actual.

Reanudación del segmento 5, con los cinco módulos en el índice:
$ node --test tests/permissions-v2.test.mjs tests/permissions-contract/*.test.mjs
ℹ tests 6
ℹ pass 6
ℹ fail 0
ℹ duration_ms 7734.9479
exit 0
Fingerprint: no emitido por `node --test`.

$ ./verify
verify: 37 pasos; detalle en pruebas/.temporales/verify.log
resultado registrado: Fingerprint: 4294c33cf26a
VERIFY OK
exit 0
Fingerprint: 4294c33cf26a

$ node --test tests/permissions-contract/hook-shell.test.mjs
✔ tests/permissions-contract/hook-shell.test.mjs
ℹ pass 1
ℹ fail 0
exit 0

$ node tests/kit-run/run.mjs
ok puerta-preflight: sin una herramienta de la puerta el kit sale con 2 antes de tocar el plan
kit-run: 52 casos pasaron
exit 0

$ node --test tests/permissions-v2.test.mjs tests/permissions-contract/*.test.mjs
ℹ tests 6
ℹ pass 6
ℹ fail 0
ℹ duration_ms 7474.312755
exit 0

$ ./verify
verify: 37 pasos; detalle en pruebas/.temporales/verify.log
resultado registrado: Fingerprint: d0e8e1cbd848
VERIFY OK
exit 0

$ node --test tests/permissions-v2.test.mjs tests/permissions-contract/*.test.mjs
✔ tests/permissions-contract/generation.test.mjs
✔ tests/permissions-contract/hook-decision.test.mjs
✔ tests/permissions-contract/hook-shell.test.mjs
✔ tests/permissions-contract/hook.test.mjs
✔ tests/permissions-contract/structure.test.mjs
✔ tests/permissions-v2.test.mjs
ℹ pass 6
ℹ fail 0
exit 0

$ node --test tests/evals-builder/correr.test.mjs
✔ tests/evals-builder/correr.test.mjs
ℹ pass 1
ℹ fail 0
exit 0
Fingerprint: no emitido por `node --test`.

$ node --test tests/permissions-v2.test.mjs tests/permissions-contract/*.test.mjs
✔ tests/permissions-contract/generation.test.mjs
✔ tests/permissions-contract/hook-decision.test.mjs
✔ tests/permissions-contract/hook-shell.test.mjs
✔ tests/permissions-contract/hook.test.mjs
✔ tests/permissions-contract/structure.test.mjs
✔ tests/permissions-v2.test.mjs
ℹ pass 6
ℹ fail 0
exit 0
Fingerprint: no emitido por `node --test`.
Sensibilidad: `hook.test.mjs` entrega JSON inválido (`{`) al CLI y exige exit 1; la prueba pasó.

$ node --test tests/permissions-v2.test.mjs tests/permissions-contract/*.test.mjs
✔ tests/permissions-contract/generation.test.mjs
✔ tests/permissions-contract/hook-decision.test.mjs
✔ tests/permissions-contract/hook-shell.test.mjs
✔ tests/permissions-contract/hook.test.mjs
✔ tests/permissions-contract/structure.test.mjs
✔ tests/permissions-v2.test.mjs
ℹ pass 6
ℹ fail 0
exit 0
Fingerprint: no emitido por `node --test`.

$ node --test tests/permissions-contract/hook.test.mjs
✔ tests/permissions-contract/hook.test.mjs
ℹ pass 1
ℹ fail 0
exit 0
Fingerprint: no emitido por `node --test`.

$ git diff --check
exit 0

$ node --test tests/permissions-contract/hook-decision.test.mjs
✔ tests/permissions-contract/hook-decision.test.mjs
ℹ pass 1
ℹ fail 0
exit 0
Fingerprint: no emitido por `node --test`.

$ node --test tests/evals-builder/variante.test.mjs
✔ tests/evals-builder/variante.test.mjs
ℹ pass 1
ℹ fail 0
exit 0
Fingerprint: no emitido por `node --test`.

$ node --test tests/permissions-contract/hook-shell.test.mjs
✔ tests/permissions-contract/hook-shell.test.mjs
ℹ pass 1
ℹ fail 0
exit 0
Fingerprint: no emitido por `node --test`.

$ ./verify
FALLO: 13: pruebas de kit run (scripts/kit-run.mjs) no pasaron
resultado registrado: Fingerprint: 82d1b7e23226
VERIFY FALLO: paso 13 (exit 1); detalle en pruebas/.temporales/verify.log
exit 1

A1 — compatibilidad completa del segmento 5:
$ node --test tests/permissions-v2.test.mjs tests/permissions-contract/*.test.mjs
✔ tests/permissions-contract/generation.test.mjs
✔ tests/permissions-contract/hook-decision.test.mjs
✔ tests/permissions-contract/hook-shell.test.mjs
✔ tests/permissions-contract/hook.test.mjs
✔ tests/permissions-contract/structure.test.mjs
✔ tests/permissions-v2.test.mjs
ℹ tests 6
ℹ pass 6
ℹ fail 0
ℹ duration_ms 7556.11454
exit 0
Fingerprint: no emitido por `node --test`.

A2 — verificación final después de retirar el archivo fuera de alcance:
$ ./verify
verify: 37 pasos; detalle en pruebas/.temporales/verify.log
resultado registrado: Fingerprint: 8c3917cc7825
VERIFY OK
exit 0
Fingerprint: 8c3917cc7825

## Notes

- Reanudación: inspeccionados los cinco módulos presentes en el índice y sus envoltorios; `git diff --check` y `git diff --cached --check` pasaron. A1 pasó (6 suites); `./verify` pasó en aproximadamente 3 min 9 s. Pendientes: 0. Revisión final del planner pendiente.

- Checkpoint segmento 5: actualizado `tests/kit-run/run.mjs` para copiar `guardrails/` en puerta-preflight; `node tests/kit-run/run.mjs` pasó (52 casos), la verificación del segmento pasó (6 suites) y `./verify` pasó (37 pasos; Fingerprint `d0e8e1cbd848`).
- Cambio total del segmento: una línea añadida al fixture; los casos de ausencia de `kit-close` conservan sus aserciones y alcanzan el error previsto.
- Corrección de devolución: revertidos únicamente los cambios fuera de alcance en `tests/permissions-contract/hook.test.mjs`; la suite A1 pasó de nuevo (6 pruebas, exit 0). `./verify` pasó tras el cambio (37 pasos; Fingerprint `8c3917cc7825`).
- Conteo de pendientes tras completar el segmento: 0.
- kit run: PAUSED (design): paso 2: escribe «Consejo (tramo 5): …» y vuelve a lanzar. Fallo: revisión devuelta tras 2 corridas: [{"archivo":"scripts/permissions-hook.mjs","linea":2,"criterio":"A1 (D-02)","descripcion":"El diff reemplaza las cinco implementaciones por envoltorios que importan archivos de guardrails/, pero no incluye ninguno de esos archivos nuevos. Aplicado tal como está, los imports fallan y el hook instalado deja de ejecutarse. Incluye los cinco módulos de guardrails/ en el diff."}]; revisor=gpt-6.1-terra:low.

- Consejo (tramo 5): Los cinco módulos de guardrails/ existen sin seguimiento, por eso git diff no los muestra; inspeccionar con git status y leerlos directamente. No usar git add: solo la persona gestiona el índice. A1 pasó y verify pasó con Fingerprint 8c3917cc7825.
- Pausa reanudable: la revisión no ve los cinco archivos sin seguimiento `guardrails/permissions-hook.mjs`, `guardrails/deny-codex.mjs`, `guardrails/deny-claude.mjs`, `guardrails/hook-shell.mjs` y `guardrails/hook-decidir.mjs` en `git diff`. Están presentes y los adaptadores los importan; A1 pasó y `./verify` pasó con Fingerprint `8c3917cc7825`. No se puede hacer que Git los incluya en el diff sin modificar el índice; el handoff prohíbe `git add` y el builder no tiene permiso para escribir en el índice. Siguiente: planner/revisor debe inspeccionar los cinco archivos del árbol de trabajo directamente o la persona debe gestionar su inclusión en el índice; después reanudar la revisión. Sin cambios de código pendientes.
- kit run: PAUSED (access): PAUSED: plan=changes/P05-guardrails/plan.md; segment=5; motivo=access; hecho=4/4; siguiente=que el planner/revisor inspeccione directamente los cinco módulos de guardrails/; no_intentado=incluirlos en git diff exigiría modificar el índice, prohibido por el handoff.; revisor=gpt-6.1-terra:low.
- kit run: Diagnóstico: clase=entorno; señal=motivo=access; qué hacer=corregir el entorno (espacio, Docker, permisos, navegador, límite de uso o red) y volver a correr kit run; no se gastó ninguna corrida extra

- La persona añadió los cinco módulos de guardrails/ al índice; revisar tanto git diff --cached como git diff.

- Intento de reanudar rechazado: la escalera de kit run agotó dos relanzamientos; pendiente elección explícita del paso 3 o mantener partial.

- La persona aprobó el relanzamiento con --paso 3.
- kit run: revisión APPROVED tras 4 corrida(s) del builder; verify pasó; revisor=gpt-6.1-terra:low.

- APPROVED: A1 y A2 cumplidos; cambios revisados dentro del Scope, incluidas pruebas de fixtures sin aserciones debilitadas. Puerta 2 pendiente.
