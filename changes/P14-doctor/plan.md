---
status: approved
format: 2
branch: feature/P14-doctor
base: main
repos: [.]
executor: builder
segment: 1
continuity: continuous
type: code
---
# P14-doctor

## Goal
Diagnosticar y reparar de manera segura la instalación del kit en un proyecto, usando el instalador como fuente de verdad, sin tocar código de producto ni sobrescribir ediciones humanas.

## Exploration
- Repositorio único confirmado (D-01); solicitud explícita de ruta completa, builder y continuidad. Sin UI: se omite diseño de pantallas.
- Hallazgos y rutas inspeccionadas: `changes/P14-doctor/exploracion.md`. La reinstalación no es inocua; el manifiesto no describe todas las expectativas. `verify --help` no es seguro (D-05).
- Superficie: Cambia archivos de los tramos; Puede cambiar pruebas y envoltorios asociados. No tocar `old/`, `changes/done/`, dependencias, producto inspeccionado ni `pruebas/.temporales/` salvo `./verify`.

## Evaluation
Duplicar inventario es más barato pero arriesga divergencia y pérdida de datos. Confirmado: fuente instalador y barrera ante procedencia desconocida (D-02–D-05).

## Decisions already taken
- D-01, D-02, D-03, D-04, D-05
- Executor: builder, porque el usuario lo pidió y el cambio es grande; ejecutabilidad: requisitos y contexto accesibles, verificaciones y errores definidos, sin credenciales ni despliegue; la aceptación real queda manual.

## Scope
Inventario desde el instalador y su manifiesto, nunca lista duplicada: probar adición sintética sin cambiar doctor. Marca con hash, versión y procedencia; no atribuir desconocidos al kit. No generar ni sobrescribir `AGENTS.md` o `verify` del proyecto. Reportar dependencias sin instalarlas; admitir repos, espacios y valores inválidos sin escapar al ámbito declarado.
Scope ampliable para pruebas: `tests/**`.
Scope ampliable para inventarios: `tools/install/**`.
Scope ampliable para envoltorios: `scripts/**`, `adapters/**`.
Scope ampliable para documentación: `docs/**`.
Scope ampliable para registros del cambio: `changes/P14-doctor/**`.

## Verification
- `node --test tests/doctor/*.test.mjs` en cada tramo; fixtures aisladas en HOME temporal y limpieza incluso al fallar, sin tocar instalación real ni `pruebas/.temporales/`. Incluir controles negativos sensibles para edición, hook roto y efecto real.
- Final una sola vez: `./verify` (nivel 3, duración no medida); registrar salida y huella. `wc -c core/agents/planner.md AGENTS.md`: ≤8192 y ≤6144; también medir antes de tocar cualquier archivo con tope. `git diff --check`.
- A7: revisión manual por la persona en Don Financio y el kit; sin evidencia, «no verificado».

## Steps
Revisión: fin de historia
Excepción de tamaño: dos tramos grandes solicitados para conservar una sola historia y cubrir instalador, interfaz y documentación sin separar el flujo.

### Segment 1 — Story: instalación diagnosticable y reparable
Dependencies: P16, Node y Bash. Conservar ajustes ajenos y manifiesto; no mover rutas ni debilitar pruebas.
Files: `core/contracts/doctor.md`, `./install.sh`, `tools/install/doctor.mjs`, `scripts/kit.mjs`, `scripts/doctor.mjs`, `tests/doctor/doctor.test.mjs`.
WHEN se inspecciona un proyecto THEN se obtiene diagnóstico de solo lectura y priorización segura (A1, A2, A5).
Acceptance:
- A1: instalación sana versionada, salida 0 y ≤40 líneas; `node --test tests/doctor/*.test.mjs`, esperado exit 0.
- A2: hook inexistente primero ROTO, salida 1 y sin escrituras; `node --test tests/doctor/*.test.mjs` esperado exit 0.
- A5: informa cada repo declarado y detecta datos inválidos; `node --test tests/doctor/*.test.mjs` esperado exit 0.
TODO:
- [ ] Definir `core/contracts/doctor.md`: CLI, prioridad, códigos 3 > 1 > 0, uso 2 y ≤40 líneas; Check: `node --test tests/doctor/*.test.mjs` exit 0 (A1, A2, A5).
- [ ] Agregar marca desde `./install.sh` con inventario del instalador; preservar desconocidos (D-04), probar versión anterior y componente nuevo; Check: `node --test tests/doctor/*.test.mjs` exit 0 (A1).
- [ ] Conectar `scripts/kit.mjs` a diagnóstico de archivos, allow, sandbox, hooks, agente, marca y repos; Check: `node --test tests/doctor/*.test.mjs` exit 0 (A1, A2, A5).
- [ ] En `scripts/doctor.mjs` comprobar efectos de hook y rutas sin shell arbitrario; `verify` solo bajo D-05; si no puede comprobarse, informarlo; Check: `node --test tests/doctor/*.test.mjs` exit 0 (A1, A2).
- [ ] En `tests/doctor/doctor.test.mjs` probar prioridad ROTO, lectura sin escrituras, informe acotado y diff sin secretos; Check: `node --test tests/doctor/*.test.mjs` exit 0 (A1, A2).
Segment verification: `node --test tests/doctor/*.test.mjs` — level 1; exit 0; covers A1, A2, A5. Línea base: archivo aún inexistente; duración no medida.
Handoff: fixture con hook ausente muestra ROTO antes de otros hallazgos; registrar inventario, rutas y comprobación.

### Segment 2 — Story: instalación diagnosticable y reparable
Dependencies: Segment 1 — inventario y diagnóstico. Conservar EDITADO, hooks y ajustes ajenos; no mover rutas.
Files: `scripts/doctor.mjs`, `tools/install/doctor.mjs`, `adapters/claude-code/install-permission-hook.sh`, `tools/uninstall/project.sh`, `guardrails/permissions-hook.mjs`, `core/skills/doctor/SKILL.md`, `core/references/planner/planning.md`, `docs/como-funciona.md`, `tests/doctor/doctor.test.mjs`, `changes/P14-doctor/plan.md`, `./verify`, `core/agents/planner.md`. Los dos últimos solo lectura.
WHEN se pide reparación THEN solo se aplican cambios seguros y se describe lo pendiente (A3, A4, A6, A7).
Acceptance:
- A3: faltantes allow, sandbox y progreso se detectan y reparan; `node --test tests/doctor/*.test.mjs`, esperado exit 0.
- A4: `--fix` previsualiza, conserva EDITADO y no duplica; segunda corrida sana sale 0; si quedan editados o desconocidos sale 3 (D-03). `node --test tests/doctor/*.test.mjs` esperado exit 0.
- A6: `./verify` esperado exit 0 y `wc -c core/agents/planner.md AGENTS.md` dentro de límites.
- A7: revisión manual por la persona en proyectos reales; sin evidencia, no verificado.
TODO:
- [ ] Asegurar `tools/install/doctor.mjs` y `adapters/claude-code/install-permission-hook.sh` contra borrados y sobrescrituras ajenas; si no es demostrable devolver 3; Check: `node --test tests/doctor/*.test.mjs` exit 0 (A4).
- [ ] Implementar `--fix` en `scripts/doctor.mjs`: previsualizar y reinstalar idempotentemente, reparar solo entradas propias y registrar cambios; Check: `node --test tests/doctor/*.test.mjs` exit 0 (A3, A4).
- [ ] En `tools/install/doctor.mjs` crear marca inicial solo para contenido demostrablemente intacto (D-03, D-04); Check: `node --test tests/doctor/*.test.mjs` exit 0 (A4).
- [ ] Cubrir en `tests/doctor/doctor.test.mjs` doble corrida, duplicados, EDITADO, hooks ajenos, repos y fallos parciales; Check: `node --test tests/doctor/*.test.mjs` exit 0 (A3, A4).
- [ ] Documentar `core/skills/doctor/SKILL.md`, `core/references/planner/planning.md` y `docs/como-funciona.md`, sin editar el planner; Check: `test -f core/skills/doctor/SKILL.md` exit 0 (A7).
- [ ] Ejecutar `./verify` una vez, medir tamaños y registrar huella; Check: `./verify` exit 0 y `wc -c core/agents/planner.md AGENTS.md` dentro de límites (A6).
- [ ] Registrar en `changes/P14-doctor/plan.md` revisión manual o «no verificado»; Check: revisión manual por la persona (A7).
Segment verification: `node --test tests/doctor/*.test.mjs` — level 1; exit 0; covers A3, A4; A6 nivel 3 y A7 manual arriba. Línea base: archivo aún inexistente; duración no medida.

## Evidence

## Notes
