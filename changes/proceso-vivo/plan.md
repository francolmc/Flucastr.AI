---
status: done
format: 2
cobertura: 1
tramo-listo: 1
branch: feature/proceso-vivo
base: main
repos: [.]
executor: builder
segment: 5
type: code
memoria: 1
approved_hash: d6da68be5e3ad51e
---
# Proceso vivo de exploración y ejecución

Excepción de tamaño: preservar la solicitud integral y sus tramos históricos; historias independientes con revisión por tramo, sin continuity.

## Goal
Hacer utilizable el proceso completo de exploración y ejecución, con fuentes vigentes, traspaso accionable, estado fiable y evaluación real sin imponer documentos innecesarios.

## Request
1. «detenerme en lo que respecta al proceso de exploracion, entendimiento y generacion de los documentos para que el builder pueda trabajar»; que «sean instrumentos vivos», claros y eviten atascos.
2. «necesito avanzar y una validacion pequeña no me servira»: mejorar el flujo completo y validarlo con trabajo real representativo.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | B15.4: A1, distinguir registro de aceptación en avance | done | tramo-1.md |
| 1 | B15.1: mapa de artefactos, fuentes y responsables | pending | mapa.md provisional; falta validar carencias y uso |
| 1 | B15.2 y B15.5: A2, fuente vigente y propuesta | done | tramo-2.md |
| 1 | B15.3: traspaso accionable y bloqueos evitables | pending | tramo posterior por definir |
| 1 | B15.4: A3, pasos sin inferir de comandos | done | tramo-3.md |
| 1 | B15.4: A4, total conocido o desconocido | done | tramo-4.md |
| 1 | B15.4: A5, estado de terminación y resumen coherentes | in segment | segment 5 |
| 1 | B15.4: registrar revisiones de subagentes y reconciliar historial con evidencia | pending | siguiente tramo por definir |
| 1 | B15.4: otros bloqueos y recuperación | pending | tramo posterior por definir |
| 2 | B15.6: evaluación real con B04 | pending | tramo posterior por definir |

## Exploration
- Un repositorio, backlog `TODO.md`, B15 Must; B04 acordado para evaluación posterior. `mapa.md` inventaría fuentes, sin validación real; el histórico íntegro previo está en `plan-tramo-4-historico.md`, `historial.md` y `tramo-1.md` a `tramo-4.md`.
- En este cambio `handoff.md` dice próximo tramo 1 y tramos 1 y 2 «en_curso» pese a sus revisiones APPROVED documentadas. `runs.jsonl` registra sus resultados como `terminacion.resultado`, sin cierre `resultado: DONE`; `tools/run/estado.mjs:33` trata esas filas como `en_curso`. Un DONE del builder no prueba revisión. Los tramos 3 y 4 tienen cierres explícitos tras revisión.
- `scripts/kit-status.mjs:99` muestra `tramos: 2/1` porque `resumenHecho` solo cuenta cabeceras del índice, sin `tramo-N.md`. `observability/progress/avance.mjs:38` ya combina tramos y sabe declarar desconocido el total incompleto. No inferir que los tramos 1 y 2 están aprobados a partir del retorno; la reconciliación explícita de su evidencia existente queda pendiente.
- `runtime/kit-escalera.mjs` ya permite `--resuelto --revision-aprobada` para el tramo activo, pero el procedimiento de revisión no indica inequívocamente usarlo en DONE sin fallos; resolver registro y reconciliación en tramo posterior, sin inventar revisiones ni borrar historia.
- Línea base: `node --test tests/kit-run/estado.test.mjs` 10/10 (≈57 s; la primera ejecución limitada a 30 s agotó el tiempo, no fue una falla de producto); `node tests/progress/run.mjs` 45 casos; `node --test tests/escalera/cli.test.mjs tests/escalera/reglas.test.mjs` 32/32. No prueban sesión real. La huella histórica f28f84a973d7 es del tramo 4, no constituye aceptación del cambio futuro.
- Superficie: `tools/run/estado.mjs`, `observability/progress/avance.mjs`, `scripts/kit-status.mjs`; consumidores `state.json`, `handoff.md`, `avance.md`, progress watcher y `kit-status`. Pruebas `tests/kit-run/estado.test.mjs`, `tests/progress/avance.test.mjs`, `tests/progress/run.mjs`. La semántica de `state.json` es una interfaz interna; conservar sus campos y compatibilidad de registros antiguos.

## Evaluation
Preferir una vista de terminación pendiente de revisión y un total desconocido cuando no se puede demostrar. Beneficio: deja de afirmar actividad y totales falsos; coste: una etiqueta nueva y pruebas de compatibilidad. No convertir automáticamente el DONE del builder en un cierre: eso mezclaría declaración con revisión. Se omite investigación de herramientas externas porque no aporta a este fallo local reproducido.

## Decisions already taken
- Resuelto: proyecto de un repositorio; B15 es Must en etapa propia; B04 será la evaluación real posterior.
- Resuelto: reutilizar fuentes existentes, sin exigir PRD ni spec; declaraciones no prueban aceptación.
- Resuelto: la persona aprobó abordar reconstrucción de estado, revisión explícita e historial sin borrar registros ni inventar aceptación.
- Resuelto: autónoma: aclarar orden de prueba primero sin cambiar A5: añadir pruebas y comprobar sintaxis; después ejecutar la suite nueva y registrar su fallo previo antes de editar producto. El verde de la suite antigua no impide añadir regresiones.
- Executor: builder porque la corrección de estado y la compatibilidad de consumidores no es un cambio pequeño; el tramo tiene alcance, referencias y comprobaciones accesibles.

## Scope
Tramo 5: `tools/run/estado.mjs`, `observability/progress/avance.mjs`, `scripts/kit-status.mjs`, `tests/kit-run/estado.test.mjs`, `tests/progress/avance.test.mjs`, `tests/progress/run.mjs` y registros de `changes/proceso-vivo/`. Solo se pueden adaptar aserciones existentes que afirmen una conducta sustituida por A5; no eliminar ni debilitar aceptación. No tocar registros históricos, captura, esquemas de eventos, escalera, builder, backlog ni `verify`. Reconciliar cierres históricos y registrar revisiones futuras requiere tramo posterior.

## Verification
`TMPDIR=/tmp ./verify` — aceptación final del plan; el resultado no sustituye la evaluación real B15.6.

## Steps
Tramos completados: [1](tramo-1.md), [2](tramo-2.md), [3](tramo-3.md), [4](tramo-4.md).

### Segment 5 — Story: reconstrucción y totales sin datos inventados
Context: `tools/run/estado.mjs:33` reconstruye registros; `observability/progress/avance.mjs:38` combina y valida tramos; `scripts/kit-status.mjs:99` presenta el resumen.
Edge cases: terminación DONE sin revisión, PAUSED, cierre revisado posterior, devolución posterior, registros antiguos, filas corruptas, huecos, índice con archivos `tramo-N.md`, tramos de estado no identificados en plan y plan sin segmentos. Una terminación no autoriza cierre ni reinicia intentos.
Contracts to keep: registros `resultado: DONE` existentes siguen siendo «hecho (registrado)», no aceptación independiente; reconstrucción desde `runs.jsonl`, privacidad, límite de handoff, nombres de campos y contratos de captura. Los registros de terminación no se editan.
Do not touch: escalera, eventos de captura, instrucciones del builder, backlog y `verify`.
Concrete example of the expected result: terminación DONE sin cierre produce «pendiente de revisión», no «en curso» ni «hecho»; un plan con tramos 1–4 y dos cierres muestra 2/4, no 2/1; con numeración incompleta se informa total sin dato.
Files: `tools/run/estado.mjs`, `observability/progress/avance.mjs`, `scripts/kit-status.mjs`, `tests/kit-run/estado.test.mjs`, `tests/progress/avance.test.mjs`, `tests/progress/run.mjs`.
WHEN se reconstruye y consulta estado THEN la terminación del builder queda diferenciada de la revisión y el total no contradice las secciones identificables (A5).
Acceptance:
- A5: `DONE` de terminación sin cierre es pendiente de revisión, PAUSED no es actividad, un cierre explícito posterior es hecho registrado; el resumen usa plan y archivos de tramo y expresa incertidumbre si faltan datos; reconstrucción y contratos vecinos se conservan; check with `node --test tests/kit-run/estado.test.mjs tests/progress/avance.test.mjs && node tests/progress/run.mjs`; expect exit 0.
TODO:
- [ ] 5.1 Añadir regresiones de reconstrucción, orden de eventos y salidas reales `kit-status`, con archivos de tramo y huecos (A5); Check: `node --check tests/kit-run/estado.test.mjs && node --check tests/progress/avance.test.mjs && node --check tests/progress/run.mjs`; expect exit 0.
Después de añadir las regresiones y antes de editar producto, ejecutar `node --test tests/kit-run/estado.test.mjs tests/progress/avance.test.mjs && node tests/progress/run.mjs`: debe fallar por las nuevas aserciones A5; registrar comando y fallo en Notes. Si no falla por A5, detenerse sin editar producto.
- [ ] 5.2 Reconstruir terminaciones y cierres sin confundirlos; presentar pendiente de revisión en handoff y avance (A5); Check: `node --test tests/kit-run/estado.test.mjs tests/progress/avance.test.mjs`; expect exit 0 (≈1 min).
- [ ] 5.3 Obtener total coherente del plan y archivos; presentar desconocido cuando no sea demostrable (A5); Check: `node tests/progress/run.mjs`; expect exit 0.
Segment verification: `node --test tests/kit-run/estado.test.mjs tests/progress/avance.test.mjs && node tests/progress/run.mjs` — level 1; exit 0; covers A5 (≈1 min).

## Evidence
Tramos 1–4 y huellas históricas en `plan-tramo-4-historico.md`, `historial.md` y sus documentos. La evidencia nueva corresponde solo al árbol que la produjo.
- 5.1: `node --check tests/kit-run/estado.test.mjs && node --check tests/progress/avance.test.mjs && node --check tests/progress/run.mjs` — pasa.
- 5.2: `node --test tests/kit-run/estado.test.mjs tests/progress/avance.test.mjs` — 25/25 pasan; reconstrucción y salida diferencian terminación pendiente de revisión de cierre explícito, incluidos handoff y avance.
- 5.3: `node tests/progress/run.mjs` — 46 casos pasan; `kit-status` cuenta archivos de tramo y expresa total sin dato ante huecos.
- Verificación del tramo: `node --test tests/kit-run/estado.test.mjs tests/progress/avance.test.mjs && node tests/progress/run.mjs` — 25/25 pruebas y 46 casos pasan.
- `git diff --check` — pasa.
- `./verify --cambios` — VERIFY OK; Fingerprint: 09da6ede608b.
- `TMPDIR=/tmp ./verify` — VERIFY OK; Fingerprint: 09da6ede608b.

## Notes
El plan sigue abierto con cobertura pendiente; no actualizar backlog ni declarar mejora general antes de evaluación real. Dos rechazos en el tramo 4 se resolvieron con rescate mínimo 3a y verify; no reiniciar su historial.
- Bloqueo tramo 5.1: antes de cambios ejecuté exactamente `node --test tests/kit-run/estado.test.mjs tests/progress/avance.test.mjs && node tests/progress/run.mjs`; salió 0 (23 pruebas y 45 casos). Sin regresiones nuevas, no existe fallo previo de A5 que satisfaga el requisito; por el procedimiento Falla antes, no añadí tests ni producto. `kit-nota start 5.1` y `kit-nota blocked` registrados. Comprobación inicial no equivale a aceptación A5.
- Resolución: se aclaró el orden sin variar aceptación ni alcance; añadir las pruebas primero, comprobar sintaxis y después demostrar fallo previo. `git status`: solo registros de changes; `git diff --stat`: solo plan y registros; producto intacto. No se descartaron registros.
- Tramo 5.1 reanudado: añadí regresiones de reconstrucción/orden, avance y salida de kit-status con tramo-N y hueco; `node --check tests/kit-run/estado.test.mjs && node --check tests/progress/avance.test.mjs && node --check tests/progress/run.mjs` pasó (sin salida). Antes de producto, `node --test tests/kit-run/estado.test.mjs tests/progress/avance.test.mjs && node tests/progress/run.mjs` falló en las dos regresiones nuevas de A5: la terminación DONE reconstruye como `en_curso` y avance también la muestra `en curso`; detectado `actual en_curso` frente a `esperado pendiente_revision`. La cadena `&&` no ejecutó `tests/progress/run.mjs`.
- Checkpoint tramo 5: cambios en `tools/run/estado.mjs`, `observability/progress/avance.mjs`, `scripts/kit-status.mjs` y pruebas `tests/kit-run/estado.test.mjs`, `tests/progress/avance.test.mjs`, `tests/progress/run.mjs`; termina DONE sin cierre => pendiente de revisión, y resumen combina secciones/archivos con incertidumbre ante huecos. Check de tramo, `./verify --cambios`, `TMPDIR=/tmp ./verify` y `git diff --check` pasan (09da6ede608b). Se preservaron Coverage y registros históricos; B15.1, B15.3, resto de B15.4 y evaluación real B15.6 siguen pendientes fuera de este tramo.
- Devuelto: defecto — tramo 5 — A5: con plan que identifica solo segmento 1 y registros DONE de segmentos 1 y 2, `resumenHecho` devuelve `{hechos:2,total:1}`; debe declarar total desconocido. Caso de tramos de estado no identificados expresamente previsto. Reproducción independiente; 25/25 y 46 casos verdes no cubren este borde.
- Dos corridas del builder consumidas: una bloqueada por ambigüedad y una devuelta por A5. La escalera indica relanzar porque la primera se clasificó como decisión, pero el límite de dos corridas automáticas también cuenta esa primera; no se lanza una tercera automáticamente. Tiempo acumulado de builder no verificable desde los registros. Pendiente base limpia y decidir rescate permitido sin reiniciar historial.
