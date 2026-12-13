---
status: done
format: 2
cobertura: 1
tramo-listo: 1
prueba-primero: 1
branch: feature/acceso-reglas-backlog
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: 4d26afc929aec4cf
memoria: 1
---
# Acceso a las reglas del backlog

## Goal
B01.9 — Precisar cómo el planner encuentra y aplica las reglas comunes del backlog en proyectos nuevos y existentes, y transmite al builder el contexto de la historia sin perder contenido.

## Request
1. Definir cómo conocen y aplican los agentes el formato y las reglas comunes en proyectos nuevos y existentes, sin perder contenido al adaptar un backlog; coordinar con B01.1 y B01.2.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: acceso, aplicación y traspaso de contexto; instalación y sesión real separadas por D-02 | done | segment 1 |

## Exploration
La persona confirmó este repositorio, D-01 y D-02. B01.9 y B01.1 siguen pendientes en `TODO.md`; B01.2 estableció la referencia compartida en `changes/done/formato-backlog/decisions.md` (decisión sobre referencia compartida). `core/agents/planner.md` remite a `planning.md` y enumera su ruta bajo `<kit-root>`, pero Exploration no explicita allí que se resuelve desde la raíz del kit cuando el proyecto es externo. `core/references/planner/planning.md:9` ya define identificación, formato, preservación, autorización y códigos en planes. `core/skills/define-project/SKILL.md` define el proyecto nuevo en dos etapas y luego devuelve el control al planner; no crea backlog automáticamente. `tests/kit/instalacion.test.mjs` comprueba copia de `core/` pero no una sesión real. Línea base `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/formato-minimo-backlog.test.mjs tests/planner-validation/reglas-moscow.test.mjs` 17/17; estáticas; no se ejecutó `./verify` ni instalación.
Superficie: Cambia `core/agents/planner.md`, `core/references/planner/planning.md` y una regresión nueva; `tests/context-size/sizes.test.mjs` protege el límite del planner (actualmente 8191/8192 bytes). Puede afectar cómo el planner de proyectos instalados encuentra y transmite reglas. No tocar instrucciones internas del builder, skills, instaladores, backlogs reales ni pruebas existentes.

## Evaluation
Referencia compartida frente a duplicar reglas en agentes o crear skill: menor duplicación y mantiene la fuente existente. Riesgo alto: instrucciones operativas; pruebas estáticas no acreditan instalación ni sesión real. Sin pantallas: no hay interfaz.

## Decisions already taken
- D-01, D-02
- Executor: builder, porque no es cambio pequeño; contexto, rutas y comprobaciones están disponibles sin credenciales ni despliegue.

## Scope
`core/agents/planner.md` (referencia explícita a raíz del kit y límite de tamaño), `core/references/planner/planning.md` (aplicación y contexto del backlog), `tests/planner-validation/acceso-reglas-backlog.test.mjs` (regresión nueva) y registros `changes/acceso-reglas-backlog/`. No modificar `TODO.md`, otros backlogs, instrucciones del builder, skills, instaladores, pruebas existentes ni `verify`. No instalar ni ejecutar sesión real; B01.1 queda pendiente.

## Verification
`node --test tests/planner-validation/acceso-reglas-backlog.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/formato-minimo-backlog.test.mjs tests/planner-validation/reglas-moscow.test.mjs tests/context-size/sizes.test.mjs && ./verify` — regresiones, límite de tamaño y aceptación completa; exit 0.

## Steps
### Segment 1 — Story: reglas compartidas y traspaso suficiente
Context: `core/agents/planner.md:37` remite a `planning.md`; `core/references/planner/planning.md:9` contiene formato, permisos y códigos; `core/skills/define-project/SKILL.md:26` devuelve el control al planner tras definir un proyecto.
Edge cases: proyecto externo con otra raíz, proyecto nuevo sin backlog, backlog existente no conforme, autorización ausente, prioridades propias y subelementos; no crear ni migrar automáticamente ni inventar evidencia.
Contracts to keep: workflow de definición y aprobación previo, referencia común, límite 8192 bytes del planner, contenido preservado, permisos existentes, MoSCoW opcional, herencia de prioridad y códigos estables; el plan lleva códigos y nombres cubiertos sin duplicar reglas internas del builder.
Concrete example of the expected result: en un proyecto externo se consulta la referencia en la raíz del kit; si no hay backlog se propone crearlo y se espera autorización; si existe otro formato se propone adaptación sin pérdida y sin editar antes del permiso; el plan transmite códigos, nombres, resultado y límites pertinentes.
Do not touch: ver exclusiones en Scope.
Files: `core/agents/planner.md`, `core/references/planner/planning.md`, `tests/planner-validation/acceso-reglas-backlog.test.mjs`.
WHEN el planner inicia o retoma trabajo en proyecto nuevo o existente THEN consulta reglas del kit y transmite el contexto pertinente al plan sin adaptar backlogs sin permiso (A1).
Acceptance:
- A1: el planner identifica `core/references/planner/planning.md` bajo `<kit-root>` para Exploration también desde un proyecto externo; tras el flujo de definición de proyecto nuevo aplica las mismas reglas de backlog; en existente preserva tareas, prioridades y demás contenido y solicita autorización antes de crear o adaptar; al planificar transmite códigos y nombres cubiertos y el contexto pertinente para el builder, sin copiarle todas las reglas ni modificarlo. No excede 8192 bytes; check with `node --test tests/planner-validation/acceso-reglas-backlog.test.mjs tests/context-size/sizes.test.mjs`; expect exit 0. Falla antes: `node --test tests/planner-validation/acceso-reglas-backlog.test.mjs`; esperado exit distinto de 0 tras crear la prueba y antes de editar instrucciones.
TODO:
- [ ] 1.1 Crear regresión de A1; Check: `node --test tests/planner-validation/acceso-reglas-backlog.test.mjs`; expect exit distinto de 0 antes de editar instrucciones.
- [ ] 1.2 Precisar acceso en el planner sin exceder el límite; Check: `node --test tests/context-size/sizes.test.mjs`; expect exit 0.
- [ ] 1.3 Precisar aplicación y traspaso en la referencia; Check: `node --test tests/planner-validation/acceso-reglas-backlog.test.mjs`; expect exit 0.
- [ ] 1.4 Comprobar regresiones existentes; Check: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/formato-minimo-backlog.test.mjs tests/planner-validation/reglas-moscow.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/acceso-reglas-backlog.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/formato-minimo-backlog.test.mjs tests/planner-validation/reglas-moscow.test.mjs tests/context-size/sizes.test.mjs` — level 1; exit 0; covers A1.

## Evidence
- 1.1 — regresión creada; falla antes de corregir las instrucciones: `node --test tests/planner-validation/acceso-reglas-backlog.test.mjs`, exit 1; la prueba detectó que faltaba precisar el contenido de `~/.flucastr-ai/raiz` y seguir todas las reglas de `atascos.md`.
- 1.2 — `node --test tests/context-size/sizes.test.mjs`: exit 0; 9/9 pruebas. El planner mide 8191 bytes, bajo el límite de 8192.
- 1.3 — `node --test tests/planner-validation/acceso-reglas-backlog.test.mjs`: exit 0; 4/4 pruebas, incluyendo referencia a atascos, raíz del kit y contexto del backlog.
- 1.4 — `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/formato-minimo-backlog.test.mjs tests/planner-validation/reglas-moscow.test.mjs`: exit 0; 17/17 regresiones existentes.
- `./verify --cambios`: exit 0; Fingerprint: 668356ba0765.
- Segment verification: `node --test tests/planner-validation/acceso-reglas-backlog.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/formato-minimo-backlog.test.mjs tests/planner-validation/reglas-moscow.test.mjs tests/context-size/sizes.test.mjs`: exit 0; 30/30 pruebas.
- Verification completa: `node --test tests/planner-validation/acceso-reglas-backlog.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/formato-minimo-backlog.test.mjs tests/planner-validation/reglas-moscow.test.mjs tests/context-size/sizes.test.mjs && ./verify`: exit 0; 30/30 pruebas y `./verify` OK. Fingerprint: 668356ba0765.

## Notes
- Revisión APPROVED: A1 cumple D-01 y D-02; corrección de raíz del kit y referencia completa a atascos revisada, alcance y garantías conservados. Pruebas estáticas; sesión real pendiente en B01.1.
- Devuelto: defecto — tramo 1 — `core/agents/planner.md:12`, A1: `root=~/.flucastr-ai/raiz` identifica el archivo como directorio en vez de su contenido; precisar que contiene la ruta. Además, la sustitución eliminó la instrucción explícita de seguir `atascos.md` completa; restaurarla sin exceder 8192 bytes ni debilitar otras reglas.
- Falla antes (1.1): `node --test tests/planner-validation/acceso-reglas-backlog.test.mjs` devolvió exit 1 porque aún no existía el archivo (mensaje: Could not find `tests/planner-validation/acceso-reglas-backlog.test.mjs`). Tras crearlo falló 2/4 aserciones inicialmente, como esperaba antes de precisar las instrucciones; luego las cuatro pasaron.
- 1.2: el primer check detectó `planner.md` en 8238 bytes; se compactó la referencia añadida y el check pasó en 8192 bytes o menos.
- Checkpoint, segundo intento tramo 1: se actualizó `core/agents/planner.md` para decir que el archivo `~/.flucastr-ai/raiz` contiene la ruta de `<kit-root>`, restaurar la instrucción explícita de seguir todas las reglas de `atascos.md` y conservar las reglas vecinas. Se actualizó la regresión para ambos defectos; `planning.md` conserva el contexto del builder. Tamaño medido: 8191 bytes.
- Verificación de regresión antes de esta corrección: `node --test tests/planner-validation/acceso-reglas-backlog.test.mjs` falló 1/4 (ubicación de la ruta); tras restaurar literales requeridos por contratos 8m y superar el límite temporalmente, se ajustó el texto compacto; `./verify --cambios` y Verification completa pasan con Fingerprint 668356ba0765. Cierre del tramo 1: planner 8191/8192 bytes; no se instaló el kit ni se hizo sesión real (pendiente de B01.1).


