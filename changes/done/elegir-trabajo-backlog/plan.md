---
status: done
format: 2
cobertura: 1
tramo-listo: 1
prueba-primero: 1
branch: feature/elegir-trabajo-backlog
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: 7ef2f5f0c602fe77
memoria: 1
---
# Acordar la tarea elegida del backlog

## Goal
B02.2 — Antes de planificar, acordar con la persona el resultado útil, límites y prioridad de la tarea elegida, sin repetir consultas ya resueltas.

## Request
1. Elegir una tarea del backlog y acordar su resultado útil, sus límites y su prioridad, según D-01 y D-02.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: acuerdo de resultado, límites y prioridad | done | segment 1 |

## Exploration
La persona eligió este repositorio, confirmó B02.2 y aprobó D-01 y D-02; dejó Don Financio para después. `core/references/planner/planning.md:9` exige elegir trabajo relevante según prioridad, mantener prioridades si hay desacuerdo y no editar backlog sin autorización; no explicita acordar resultado útil, límites y prioridad de la tarea concreta antes de planificar. `core/references/planner/planning.md:18` exige conocer resultado y alcance antes de planificar. `tests/planner-validation/backlog.test.mjs` y `reglas-moscow.test.mjs` cubren selección y prioridad existentes. Línea base: estas suites pasaron 14/14; `./verify` no se ejecutó durante exploración. No se comprueba sesión real.
Superficie: Cambia `core/references/planner/planning.md` y una prueba nueva. Puede cambiar la selección del planner y la interpretación de acuerdos previos; regresión en pruebas de backlog y MoSCoW. No tocar `core/agents/planner.md`, skills, runtime, pruebas existentes, backlog, otros proyectos ni `verify`.

## Evaluation
Una regla breve en la referencia ya usada evita preguntas repetidas y duplicar formatos; no cambia prioridades automáticamente ni exige un nuevo documento. Riesgo alto por instrucciones operativas; prueba estática no sustituye sesión real. UI no aplica; Don Financio y B02.3 quedan fuera.

## Decisions already taken
- D-01, D-02
- Executor: builder; instrucciones operativas requieren plan y regresión. Las dependencias son locales y no requieren credenciales ni producción.

## Scope
`core/references/planner/planning.md`, `tests/planner-validation/elegir-trabajo-backlog.test.mjs`, `changes/elegir-trabajo-backlog/`. No tocar `TODO.md`, `core/agents/planner.md`, skills, runtime, pruebas existentes, otros proyectos ni `verify`. No imponer formatos nuevos, reordenar backlog ni implementar B02.3.

## Verification
`node --test tests/planner-validation/elegir-trabajo-backlog.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-moscow.test.mjs && ./verify` — regresión focalizada y aceptación completa; exit 0.

## Steps
### Segment 1 — Story: acordar el trabajo concreto
Context: `core/references/planner/planning.md:9` propone trabajo prioritario y protege el backlog; `:18` exige claridad de resultado y alcance antes de planificar. La prueba nueva es separada de las existentes.
Edge cases: persona ya eligió tarea; resultado, límites o prioridad ya claros o acordados; alguno falta o es contradictorio; prioridad heredada visible; la persona propone otra prioridad; backlog sin prioridad confirmada. No presumir acuerdo cuando falta o hay contradicción ni preguntar de nuevo lo resuelto.
Contracts to keep: consultar solo lo que falta o necesita aclaración; no imponer pregunta por cada campo ni documento nuevo; no modificar prioridades sin autorización, ni imponer MoSCoW; conservar código, estado y reglas de backlog; no alterar B02.3 ni puertas de aprobación.
Concrete example of the expected result: la persona elige B02.2, acepta resultado y límites y la prioridad Must ya es conocida; el planner usa ese contexto y no vuelve a preguntar prioridad. Si el alcance es incierto, pregunta por él antes de planificar.
Do not touch: ver exclusiones en Scope.
Files: `core/references/planner/planning.md`, `tests/planner-validation/elegir-trabajo-backlog.test.mjs`.
WHEN se elige una tarea del backlog THEN el planner acuerda resultado útil, límites y prioridad antes de planificar, reutilizando acuerdos y aclarando lo desconocido (A1).
Acceptance:
- A1: la guía exige elegir una tarea relevante del backlog y acordar con la persona resultado útil, límites y prioridad antes de planificar; reutilizar información clara o ya acordada y preguntar solo datos faltantes o contradictorios; mantener prioridad vigente sin cambiarla sin autorización y no imponer formatos nuevos. Check with `node --test tests/planner-validation/elegir-trabajo-backlog.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-moscow.test.mjs`; expect exit 0. Falla antes: `node --test tests/planner-validation/elegir-trabajo-backlog.test.mjs`; esperado exit distinto de 0 tras crear prueba y antes de editar guía, por aserción sobre regla ausente (no por archivo inexistente o idioma).
TODO:
- [x] 1.1 Crear `tests/planner-validation/elegir-trabajo-backlog.test.mjs`; Check: `node --test tests/planner-validation/elegir-trabajo-backlog.test.mjs`; expect exit distinto de 0 por aserción de regla ausente.
- [x] 1.2 Incorporar acuerdo de tarea en `core/references/planner/planning.md`; Check: `node --test tests/planner-validation/elegir-trabajo-backlog.test.mjs`; expect exit 0.
- [x] 1.3 Verificar selección y prioridad sin editar pruebas existentes; Check: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-moscow.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/elegir-trabajo-backlog.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-moscow.test.mjs` — level 1; exit 0; covers A1.

## Evidence

$ node --test tests/planner-validation/elegir-trabajo-backlog.test.mjs
exit 1 (antes del cambio, aserciones en español sobre guía en inglés; no evidencia suficiente de sensibilidad)

$ node --test tests/planner-validation/elegir-trabajo-backlog.test.mjs
exit 0

$ node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-moscow.test.mjs
exit 0

$ node --test tests/planner-validation/elegir-trabajo-backlog.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-moscow.test.mjs
exit 0
A1: 17/17; D-01, D-02.

- 1.1: La primera prueba falló antes del cambio pero usaba aserciones en español contra una guía en inglés. La revisión verificó después, en un directorio temporal, que la prueba final en inglés falla contra la guía original de HEAD (3/3 fallos por reglas ausentes). Esto no demuestra que dicha versión final se corriera antes de editar la guía.
- 1.2: `node --test tests/planner-validation/elegir-trabajo-backlog.test.mjs` — exit 0; 3/3 pruebas.
- 1.3: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-moscow.test.mjs` — exit 0; 14/14 pruebas.
- A1: `node --test tests/planner-validation/elegir-trabajo-backlog.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-moscow.test.mjs` — exit 0; 17/17 pruebas.
- Verificación de cambios: `./verify --cambios` — exit 0 (`VERIFY OK`).
- Verificación declarada: `node --test tests/planner-validation/elegir-trabajo-backlog.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-moscow.test.mjs && ./verify` — exit 0; 17/17 pruebas y `VERIFY OK`.

## Notes
- Revisión APPROVED: A1 y alcance presentes, `kit-verificado` confirma aceptación bd342eed4a4e. La evidencia original de falla previa fue imprecisa: aclarada en Evidence; sensibilidad de prueba final verificada retrospectivamente. Aplicación en sesión real pendiente.

Segmento 1 implementado y verificado. Don Financio no fue consultado y no se hizo commit.
