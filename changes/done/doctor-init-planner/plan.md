---
status: done
format: 2
cobertura: 1
avance: 1
tramo-listo: 1
prueba-primero: 1
branch: feature/doctor-inicializar
repos: [.]
executor: builder
segment: 2
continuity: continuous
type: code
memoria: 1
approved_hash: 47f4cbf05be9e820
---
# Doctor: opciones en inglés y el planner lo usa

## Goal
El doctor inicializa con `--init` y `--apply`, y el planner lo usa solo en un proyecto sin el kit.

## Request
1. Que las opciones de inicializar estén en inglés, sin alias en español.
2. Que el planner use el doctor en proyectos sin el kit y pueda aplicar tras el sí.
3. Que la documentación deje de decir que las opciones van en español.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1, A2 | done | segments 1 y 2 |
| 2 | A3 | done | segment 2 |
| 3 | A2 | done | segment 2 |

## Exploration
Superficie:
- Cambia: `runtime/kit-doctor.mjs`, `runtime/doctor/inicializar.mjs`, tres pruebas de `tests/doctor/`, `core/skills/doctor/SKILL.md`, `core/references/planner/doctor.md`, `core/agents/planner.md` (7737 de 8192 bytes), `core/contracts/doctor.md`, `docs/como-funciona.md`.
- Puede cambiar: nada más.
- No tocar: `AGENTS.md`, `docs/memoria.md`, `changes/done/**`, `old/**`, otras opciones en español.

## Assumptions
- El árbol ya trae sin confirmar el trabajo aprobado de `doctor-inicializar` en esta misma rama: se conserva y no es motivo para bloquear.
- Si la persona no quiere inicializar, el planner sigue con su flujo normal.

## Decisions already taken
- D-01, D-02, D-03, D-04, D-05
- Executor: builder, porque requisitos, contexto y comprobaciones están en el plan.

## Scope
`runtime/kit-doctor.mjs`, `runtime/doctor/inicializar.mjs`, `tests/doctor/restos.test.mjs`, `tests/doctor/inicializar.test.mjs`, `tests/doctor/skill-inicializar.test.mjs`, `core/skills/doctor/SKILL.md`, `core/references/planner/doctor.md`, `core/agents/planner.md`, `core/contracts/doctor.md`, `docs/como-funciona.md`. En las tres pruebas (nuevas, sin confirmar) cambian nombres de opciones y se añaden casos; ninguna comprobación se debilita.

## Verification
`./verify` — exit 0.

## Steps
### Segment 1 — Story: el comando usa solo opciones en inglés
Context: `runtime/kit-doctor.mjs:753` (listas de opciones), `:756-761` (uso y errores), `:7`, `:419`, `:714`, `:733` (textos); `runtime/doctor/inicializar.mjs:95` y `:104`; `tests/doctor/restos.test.mjs:39` y `:74`.
Edge cases: `--inicializar` o `--aplicar` salen 2 con `opción desconocida` sin escribir; `--apply` sin `--init` sale 2; `--fix` con `--init` sale 2.
Contracts to keep: mensajes en español, estado `SIN INICIALIZAR`, códigos 0/1/2/3 y mismo comportamiento de plan y aplicación.
Concrete example of the expected result: `kit doctor <p> --init` muestra el plan, que termina pidiendo `--apply`.
Do not touch: `core/**`, `docs/**`, nombres de archivos y funciones.
Files: `runtime/kit-doctor.mjs`, `runtime/doctor/inicializar.mjs`
WHEN se usa un nombre en español THEN se rechaza (A1)
Acceptance:
- A1: solo `--init` y `--apply` funcionan; los textos que imprime el doctor nombran esas opciones; las españolas salen 2 sin escribir; check with `node --test tests/doctor/inicializar.test.mjs tests/doctor/restos.test.mjs`; expect exit 0. Falla antes: `! grep -n -- '--inicializar\|--aplicar' runtime/kit-doctor.mjs runtime/doctor/inicializar.mjs`; esperado exit distinto de 0.
TODO:
- [ ] 1.1 Pasa `tests/doctor/inicializar.test.mjs` y `tests/doctor/restos.test.mjs` a `--init`/`--apply` y añade el rechazo de las españolas; pega el fallo previo en Notes. Check: `node --test tests/doctor/inicializar.test.mjs tests/doctor/restos.test.mjs`; expect exit distinto de 0.
- [ ] 1.2 Quita los nombres españoles en `runtime/kit-doctor.mjs` y `runtime/doctor/inicializar.mjs` (A1). Check: `node --test tests/doctor/inicializar.test.mjs tests/doctor/restos.test.mjs`; expect exit 0.
Segment verification: `node --test tests/doctor/inicializar.test.mjs tests/doctor/restos.test.mjs` — level 1; exit 0; covers A1.

### Segment 2 — Story: el planner inicializa y los documentos dicen lo mismo
Context: `core/agents/planner.md:19` (regla de solo lectura) y `:37` (paso 1); `core/skills/doctor/SKILL.md`; `core/references/planner/doctor.md`; `core/contracts/doctor.md:46-47`; `docs/como-funciona.md:44` y `:56`; `tests/doctor/skill-inicializar.test.mjs`.
Edge cases: proyecto con `.flucastr/lock.json` sigue igual; la persona dice que no; sandbox que niega la escritura: dar el comando completo.
Contracts to keep: instrucciones en inglés, documentación en español, `planner.md` ≤ 8192 bytes, frases que ya exigen `./verify` y las pruebas.
Concrete example of the expected result: textos exactos. (a) Al final de la regla `Read-only commands` de `planner.md`: «After the person's yes, the `doctor` skill may run `--init --apply`.» (b) Tras «1. Explore. »: «No `.flucastr/lock.json`: load `doctor` first; on `SIN INICIALIZAR`, offer to initialize; if declined, continue.» (c) En `docs/como-funciona.md:44`, en lugar de la frase de los comandos públicos: «Las opciones nuevas de los comandos van en inglés, sin alias en español; algunas anteriores siguen en español.» (d) La skill y la referencia escriben los comandos como `"<kit-root>/scripts/kit" doctor …`; la skill dice una vez que `<kit-root>` está en `~/.flucastr-ai/raiz`.
Do not touch: `runtime/**`, otras skills, `AGENTS.md`.
Files: `core/agents/planner.md`, `core/skills/doctor/SKILL.md`, `core/references/planner/doctor.md`
Además, documentos: `core/contracts/doctor.md`, `docs/como-funciona.md`.
WHEN el proyecto no tiene la marca del kit THEN el planner carga el doctor antes de definirlo o prepararlo (A3)
Acceptance:
- A2: la skill, la referencia, el contrato y la documentación nombran `--init` y `--apply` y ninguno nombra las opciones españolas ni dice que las opciones van en español; check with `node --test tests/doctor/skill-inicializar.test.mjs`; expect exit 0. Falla antes: `! grep -n -- '--inicializar\|--aplicar' core/skills/doctor/SKILL.md core/references/planner/doctor.md core/contracts/doctor.md docs/como-funciona.md`; esperado exit distinto de 0.
- A3: `core/agents/planner.md` contiene los textos (a) y (b) sin pasar su límite, y la skill invoca por `<kit-root>` y entrega el comando completo si el sandbox niega; check with `node --test tests/doctor/skill-inicializar.test.mjs tests/context-size/*.test.mjs`; expect exit 0. Falla antes: `grep -q 'flucastr/lock.json' core/agents/planner.md`; esperado exit distinto de 0.
TODO:
- [ ] 2.1 Actualiza `tests/doctor/skill-inicializar.test.mjs` (A2, A3); pega el fallo previo en Notes. Check: `node --test tests/doctor/skill-inicializar.test.mjs`; expect exit distinto de 0.
- [ ] 2.2 Edita `core/agents/planner.md`, la skill y la referencia (A2, A3). Check: `node --test tests/context-size/*.test.mjs`; expect exit 0.
- [ ] 2.3 Edita `core/contracts/doctor.md` y `docs/como-funciona.md` (A2). Check: `node --test tests/doctor/skill-inicializar.test.mjs`; expect exit 0.
Segment verification: `node --test tests/doctor/skill-inicializar.test.mjs tests/context-size/*.test.mjs` — level 1; exit 0; covers A2, A3.

## Evidence
Paso 1.2 (A1), check `node --test tests/doctor/inicializar.test.mjs tests/doctor/restos.test.mjs`:
$ node --test tests/doctor/inicializar.test.mjs tests/doctor/restos.test.mjs
ℹ tests 24
ℹ pass 24
ℹ fail 0
exit 0

Paso 1.2 (A1), búsqueda de nombres españoles en `runtime/kit-doctor.mjs` y `runtime/doctor/inicializar.mjs`:
$ ! grep -n -- '--inicializar\|--aplicar' runtime/kit-doctor.mjs runtime/doctor/inicializar.mjs
(sin coincidencias)
exit 0

Paso 2.2 (A3), check `node --test tests/context-size/*.test.mjs`:
$ node --test tests/context-size/*.test.mjs
ℹ tests 14
ℹ pass 14
ℹ fail 0
exit 0

Paso 2.3 (A2), check `node --test tests/doctor/skill-inicializar.test.mjs`:
$ node --test tests/doctor/skill-inicializar.test.mjs
ℹ tests 11
ℹ pass 11
ℹ fail 0
exit 0

Verificación de segmento 2 (A2, A3), `node --test tests/doctor/skill-inicializar.test.mjs tests/context-size/*.test.mjs`:
$ node --test tests/doctor/skill-inicializar.test.mjs tests/context-size/*.test.mjs
ℹ tests 25
ℹ pass 25
ℹ fail 0
exit 0

Verificación final (*Verification*), `./verify`:
$ ./verify
verify: 40 pasos; 106 s; corrieron 13, reutilizados 27, no afectados 0
Fingerprint: 2055707edc07
VERIFY OK
exit 0

## Notes
- Segmento 1, «Falla antes» (antes de cambiar nada): `node --test tests/doctor/inicializar.test.mjs tests/doctor/restos.test.mjs` salió 0 (23 pruebas, 23 pasan, 0 fallan). El plan esperaba exit distinto de 0; no hay registro previo de fallo en Notes.
- Relanzamiento (D-05): «Falla antes» de A1 antes de editar: `! grep -n -- '--inicializar\|--aplicar' runtime/kit-doctor.mjs runtime/doctor/inicializar.mjs` salió 1 (coincidencias en `runtime/kit-doctor.mjs:7,419,714,733,753,754,756,760,761` y `runtime/doctor/inicializar.mjs:95,104`). Falla como se esperaba.
- Paso 1.1: se pasaron `tests/doctor/inicializar.test.mjs` y `tests/doctor/restos.test.mjs` a `--init`/`--apply` (incluido el texto esperado «--- después de --apply ---») y se añadió la prueba «A1: --inicializar y --aplicar salen 2 con opción desconocida sin escribir». Check `node --test tests/doctor/inicializar.test.mjs tests/doctor/restos.test.mjs`: exit 1, 24 pruebas, 20 pasan, 4 fallan (la nueva y las tres que esperan `--init`/`--apply` en la salida; el código aún imprime `--inicializar`/`--aplicar`). Esperado en 1.1.
- Paso 1.2: `runtime/kit-doctor.mjs` (opciones `--init`/`--apply` únicas, textos de uso, error y «Siguiente paso», comentarios y línea «--- después de --apply ---») y `runtime/doctor/inicializar.mjs` (textos del plan). Check: exit 0, 24/24. Sin coincidencias de `--inicializar`/`--aplicar` en esos dos archivos.
- Checkpoint segmento 1 (A1 cumplido): archivos cambiados `runtime/kit-doctor.mjs`, `runtime/doctor/inicializar.mjs`, `tests/doctor/inicializar.test.mjs`, `tests/doctor/restos.test.mjs`. Segment verification `node --test tests/doctor/inicializar.test.mjs tests/doctor/restos.test.mjs`: exit 0. `./verify --cambios`: exit 0, `Fingerprint: e1c5f028b377` (solo cambios; la verificación final es del último segmento).
- Segmento 2, «Falla antes» (antes de cambiar nada): A2 `! grep -n -- '--inicializar\|--aplicar' core/skills/doctor/SKILL.md core/references/planner/doctor.md core/contracts/doctor.md docs/como-funciona.md` salió 1 (coincidencias en las cuatro). A3 `grep -q 'flucastr/lock.json' core/agents/planner.md` salió 1 (sin coincidencia). Ambos fallan como se esperaba.
- Paso 2.1 (A2, A3): `tests/doctor/skill-inicializar.test.mjs` actualizado a `--init`/`--apply` y con pruebas nuevas A2 y A3. Fallo previo: `node --test tests/doctor/skill-inicializar.test.mjs` salió 1, 11 pruebas, 6 pasan, 5 fallan: A6 de `--init` en la skill (`SKILL.md` no nombra `--init`), A6 de la referencia (`doctor` skill --init --apply), A6 de `--init` en contrato, referencia y docs, A2 (`SKILL.md no nombra --init`) y A3 (`falta el texto del sí en Read-only commands`).
- Resumen para el planner: la historia «el comando usa solo opciones en inglés» terminó. Segmento 2 (otra historia, documentos y planner) no se ejecutó por pedido de la persona. `segment:` queda en 1 y `status` en `in progress`; el planner revisa y reaprueba antes del segmento 2.
- Sobre el árbol de trabajo: los cambios no confirmados de `doctor-inicializar` (en `changes/done/`) se conservaron sin tocarlos, como indica el plan.
- Bloqueo AMBIGUOUS anterior: la comprobación previa pasa con el árbol actual, así que no distingue el cambio. Las pruebas actuales ya usan el nombre viejo `--inicializar` y el alias `--init`, y el plan pide que `--init`/`--apply` sean las únicas opciones. No se editó código ni pruebas en este intento.
- Checkpoint segmento 2 (A2 y A3 cumplidos): archivos cambiados `tests/doctor/skill-inicializar.test.mjs` (pruebas A2 y A3 nuevas; `--init`/`--apply`), `core/agents/planner.md` (texto (a) al final de «Read-only commands» y texto (b) tras «1. Explore.»; 7919 de 8192 bytes), `core/skills/doctor/SKILL.md` y `core/references/planner/doctor.md` (opciones `--init`/`--apply`; comandos como `"<kit-root>/scripts/kit"`; `<kit-root>` en `~/.flucastr-ai/raiz`; comando completo si el sandbox niega la escritura), `core/contracts/doctor.md` (sin alias en español) y `docs/como-funciona.md` (frase de opciones nuevas en inglés y comandos `--init`/`--init --apply`). Verificación de segmento: `node --test tests/doctor/skill-inicializar.test.mjs tests/context-size/*.test.mjs` salió 0 (25/25). `./verify --cambios`: exit 0, `Fingerprint: 2055707edc07`.
- Verificación final: `./verify` salió 0, `Fingerprint: 2055707edc07` (corrieron 13, reutilizados 27).
- Resumen para el planner: la historia 2 («el planner inicializa y los documentos dicen lo mismo») terminó; el segmento 2 es el último del plan. `segment:` queda en 2 y `status` en `in progress` (`continuity: continuous`); el planner revisa y cierra. Nombres españoles que quedan a propósito: la prueba A1 de `tests/doctor/inicializar.test.mjs` (las rechaza) y `docs/memoria.md:31` (fuera de Scope, sin tocar). Carpetas `changes/done/**` y `old/**` sin tocar; el trabajo no confirmado de `doctor-inicializar` se conserva.
- Commit: no se hizo; lo decide la persona usuaria.
- Veredicto de la revisión final: APPROVED. A1, A2, A3 cumplidos (D-01 a D-05). Huella 2055707edc07 confirmada con kit-verificado.
- Prueba real en un proyecto sintético con HOME aislado: diagnóstico SIN INICIALIZAR, --inicializar sale 2, --init no escribe, --init --apply sale 0 y crea .flucastr/lock.json, diagnóstico posterior sano.
- Menores, cerrados sin devolver: la skill dice «stop» si no hay sí (detiene la inicialización; el planner sigue); quitar el bloque OpenSpec de CLAUDE.md no está en la lista de archivos que el planner edita.
