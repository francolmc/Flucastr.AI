## Steps
### Segment 10 — Story: medir resultados observados
Scope: `observability/runs-report/informe.mjs`, `docs/como-funciona.md`
Files: `observability/runs-report/informe.mjs`, `docs/como-funciona.md`
Acceptance:
- A6: diagnostico clasifica los eventos observables y declara causas desconocidas, con fuentes y comando reproducible; revisión manual.
- A9: report presenta fallas, primera señal y paso máximo, con denominador y desconocidos; check `scripts/kit report | grep -i primera`; expect exit 0.
- A11: guía compara los próximos tres tramos reales; revisión manual futura.
TODO:
- [x] Conciliar en `changes/P15-core-planner-builder/diagnostico.md` cada señal y devolución con Notes y runs; registrar fuentes y comando de conteo en diagnostico (A6). Check: revisión manual de registros; sin atribuciones sin respaldo.
- [x] Agregar en `observability/runs-report/informe.mjs` métricas agrupadas por plan y tramo, ignorando terminaciones y RECTIFICACION para esta línea base; normalizar `motivo=` y conservar `desconocida`; contar paso máximo observado sin interpretar ausencia como éxito; preservar informe previo y errores (A9). Check: `node --test tests/runs-report/run.mjs`; expect exit 0.
- [x] Documentar denominador, límites y seguimiento de tres tramos futuros (A11). Check: `grep -n 'tres tramos' docs/como-funciona.md`; esperar instrucción.
Segment verification: `node --test tests/runs-report/run.mjs` — level 1; exit 0; covers A6 A9 A11. A6 y A11 son revisión manual, no se acreditan por esa suite.

## Evidence

A9 — suite del informe: fallas por tramo, primera señal, paso máximo y exclusiones (fixtures en tests/runs-report)
$ node --test tests/runs-report/run.mjs
ok funciones puras: mediana y percentil por rango más cercano
ok A6: fixture con 4 intentos da mediana 25, p90 100, tasa 25 % y motivo verify 1
ok A22: desglose ruta/tipo conserva el informe previo, separa intentos de tareas y omite duraciones faltantes
ok A7: log vacío dice «sin registros» y sale con 0
ok A8: línea corrupta sale con 1, da archivo:línea en stderr y estadísticas de las válidas
ok A9: devoluciones manuales cuentan 2 defecto y 1 omision; Evidence no cuenta; mal formada se avisa
ok A9 fallas por tramo: denominador, primera señal normalizada, paso máximo sin dato y exclusiones
ok A9 fallas por tramo sin eventos: el informe lo dice y no falla
ok lectura de Devuelto: solo cuenta dentro de ## Notes y rechaza categorías inventadas
ok sin changes/ sale con 2
10 casos ok
✔ tests/runs-report/run.mjs (320.992275ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 327.560144
exit 0

A9 — kit report: línea de primera señal (salida guardada de scripts/kit report)
$ grep -i primera /tmp/claude-1000/kitreport.out
Primera señal (sobre 39 tramos con falla): puerta 11, verify 10, desconocida 9, access 4, scope 3, ambiguous 1, RETURNED 1.
Desconocidos: 9 tramo(s) con primera señal desconocida; 10 evento(s) de falla sin señal; 0 tramo(s) sin paso numérico.
exit 0

A9 — kit report: código de salida real (1 por 41 líneas corruptas ya presentes en changes/)
$ node scripts/kit.mjs report
a: changes/done/P12-tests/runs.jsonl:6: builder_ms debe ser un número no negativo o null
corrupta: changes/done/P12-tests/runs.jsonl:8: builder_ms debe ser un número no negativo o null
corrupta: changes/done/P12-tests/runs.jsonl:10: motivo_relanzamiento debe ser verify, revisor, puerta, infra o null
corrupta: changes/done/P12-tests/runs.jsonl:11: builder_ms debe ser un número no negativo o null
corrupta: changes/done/P12-tests/runs.jsonl:12: builder_ms debe ser un número no negativo o null
corrupta: changes/done/P12-tests/runs.jsonl:13: motivo_relanzamiento debe ser verify, revisor, puerta, infra o null
corrupta: changes/done/P12-tests/runs.jsonl:14: builder_ms debe ser un número no negativo o null
corrupta: changes/done/P12-tests/runs.jsonl:15: motivo_relanzamiento debe ser verify, revisor, puerta, infra o null
corrupta: changes/done/P12-tests/runs.jsonl:16: builder_ms debe ser un número no negativo o null
corrupta: changes/done/P12-tests/runs.jsonl:17: builder_ms debe ser un número no negativo o null
corrupta: changes/done/P12-tests/runs.jsonl:19: builder_ms debe ser un número no negativo o null
corrupta: changes/done/P12-tests/runs.jsonl:21: builder_ms debe ser un número no negativo o null
corrupta: changes/done/evals-builder/runs.jsonl:2: motivo_relanzamiento debe ser verify, revisor, puerta, infra o null
corrupta: changes/done/ritmo/runs.jsonl:1: motivo_relanzamiento debe ser verify, revisor, puerta, infra o null
41 línea(s) corrupta(s) no contadas; ver arriba
exit 1

A6 — conteo reproducible de diagnostico.md (resumen)
$ node changes/P15-core-planner-builder/contar.mjs
{
  "carpetas_con_runs": 14,
  "tramos": 27,
  "falla": 24,
  "primera": {
    "verify": 9,
    "puerta": 10,
    "scope": 2,
    "access": 2,
    "desconocida": 1
  },
  "paso_maximo": {
    "0": 5,
    "1": 8,
    "2": 6,
    "3": 5,
    "4": 3,
    "sin_dato": 0
  },
  "eventos_contados": 86,
  "eventos_falla": 68,
  "senales_en_eventos_falla": {
    "verify": 24,
    "tope": 1,
    "puerta": 20,
    "RETURNED": 10,
    "scope": 6,
    "access": 5,
    "desconocida": 2
  },
  "excluidas": {
    "terminaciones": 25,
    "rectificaciones": 1
  },
  "lineas_no_validas_por_informe": 8,
  "de_ellas_eventos_falla": 8,
  "devueltos_en_notes": {
    "total": 17,
    "defecto": 15,
    "omision": 2,
    "verify": 0,
    "otro": 0
  }
}
exit 0

A6 — conteo reproducible de diagnostico.md (eventos de falla)
$ node changes/P15-core-planner-builder/contar.mjs --eventos
puerta	3	tarea	si
P07-memory	1	1	PAUSED	scope	0	plan	si
P07-memory	7	2	PAUSED	scope	0	plan	si
P07-memory	8	3	devuelto	puerta	0	tarea	si
P07-memory	8	4	PAUSED	verify	1	tarea	si
P07-memory	8	5	PAUSED	RETURNED	2	tarea	si
P07-memory	8	6	PAUSED	verify	3	tarea	si
P08b-adapters-codex	1	1	devuelto	puerta	0	tarea	si
P08b-adapters-codex	1	2	PAUSED	scope	1	plan	si
P08b-adapters-codex	1	3	PAUSED	puerta	1	tarea	si
P08b-adapters-codex	2	5	PAUSED	access	0	entorno	si
P08b-adapters-codex	2	6	PAUSED	access	0	entorno	si
P08b-adapters-codex	2	7	devuelto	puerta	0	tarea	si
P08b-adapters-codex	2	8	PAUSED	RETURNED	1	tarea	si
P08c-adapters-pi	1	2	PAUSED	access	0	entorno	si
P08c-adapters-pi	1	4	devuelto	verify	1	tarea	no
P08c-adapters-pi	1	6	devuelto	verify	2	tarea	no
P08c-adapters-pi	1	8	PAUSED	access	2	entorno	si
P08c-adapters-pi	2	14	devuelto	verify	1	tarea	no
P09-templates	1	1	devuelto	puerta	0	tarea	si
P09-templates	1	2	PAUSED	puerta	1	tarea	si
P09-templates	2	3	devuelto	puerta	0	tarea	si
P09-templates	2	4	PAUSED	puerta	1	tarea	si
P09-templates	4	5	devuelto	puerta	0	tarea	si
P09-templates	4	6	PAUSED	RETURNED	1	tarea	si
P09-templates	4	7	PAUSED	RETURNED	2	tarea	si
P11-docs	1	3	devuelto	verify	1	tarea	no
P12-tests	2	3	PAUSED	desconocida	0	entorno	si
P12-tests	2	5	devuelto	verify	1	tarea	no
P12-tests	2	7	PAUSED	desconocida	1	entorno	si
P12-tests	2	10	devuelto	verify	1	tarea	no
P12-tests	3	13	devuelto	verify	1	tarea	no
P12-tests	3	15	devuelto	verify	2	tarea	no
P12-tests	3	18	PAUSED	verify	2	tarea	si
exit 0

A11 — docs/como-funciona.md: denominador, límites y seguimiento de tres tramos (pendiente, no hecho)
$ grep -n 'tres tramos' docs/como-funciona.md
18:- Fallas por tramo (línea base P15, A9): tras las cifras anteriores, `node scripts/runs-report.mjs` (o `scripts/kit report`) añade tramos con eventos, tramos con falla, primera señal, paso máximo y desconocidos, cada uno con su denominador. Tramo = plan y número. Cuenta eventos `devuelto`, `PAUSED` y `DONE` de ruta completa o sin ruta; excluye ruta corta, RECTIFICACION y terminaciones. «motivo=» se quita de la señal; señal ausente cuenta como `desconocida` y paso ausente como `sin dato` (nunca éxito ni 0). Límites: el validador rechaza las líneas con formato no vigente, incluidas terminaciones y RECTIFICACION; esas líneas no entran en ninguna cifra y salen solo en stderr (`archivo:línea`), con código de salida 1. Las cifras cubren todo `changes/`, no solo P00–P12, así que no reproducen la línea base de `diagnostico.md`, que se cuenta con `changes/P15-core-planner-builder/contar.mjs`. Las metas (puerta <15 %, paso ≥3 <10 %, alguna falla <60 %) son provisionales (D-04); el informe no las evalúa. Seguimiento: comparar los próximos tres tramos reales con esta línea base (A11) es pendiente y manual; todavía no se ha hecho.
exit 0

A4 — kit check del plan, segmento 10
$ node scripts/kit.mjs check changes/P15-core-planner-builder/plan.md --segment 10
A# | estado | comando ejecutado | motivo/cola
A6 | no-automatizable | (sin comando) | sin comando
A9 | no-automatizable | (sin comando) | sin comando
A11 | no-automatizable | (sin comando) | sin comando
kit-check: pasa=0 falla=0 bloqueado=0 no-automatizable=3 revisado=0
exit 3

A4 — alcance del cambio (kit scope)
$ node scripts/kit.mjs scope changes/P15-core-planner-builder/plan.md
         scripts/kit.mjs              dentro de Scope
ok               scripts/review-plan.mjs      dentro de Scope
ok               templates/plan.md            dentro de Scope
ok               tests/README.md              dentro de Scope
ok               tests/contracts/antes-de-done.test.mjs dentro de Scope
ok               tests/contracts/coherence.test.mjs dentro de Scope
ok               tests/escalera/cli.test.mjs  dentro de Scope
ok               tests/escalera/pasos12.test.mjs dentro de Scope
ok               tests/escalera/pasos34.test.mjs dentro de Scope
ok               tests/kit-evidence/evidencia.test.mjs dentro de Scope
ok               tests/kit-run/run.mjs        dentro de Scope
ok               tests/kit-scope/alcance.test.mjs dentro de Scope
ok               tests/kit-scope/run.mjs      dentro de Scope
ok               tests/kit/kit.test.mjs       dentro de Scope
ok               tests/luna-reviewer/measure.mjs dentro de Scope
ok               tests/review-plan/review-plan.test.mjs dentro de Scope
ok               tests/runs-report/fixtures/fallas/changes/fallas/runs.jsonl dentro de Scope
ok               tests/runs-report/run.mjs    dentro de Scope
ok               tools/check/alcance.mjs      dentro de Scope
ok               tools/run/escalera.mjs       dentro de Scope
ok               tools/run/prompts.mjs        dentro de Scope
ok               tools/verify/agent-contracts.sh dentro de Scope

resumen: ok 55, aviso 0, error 0, no verificable 1
codigo: 3
exit 3

A4 — cierre sin cerrar el plan (kit close, DONE)
$ node scripts/kit.mjs close changes/P15-core-planner-builder/plan.md --resultado DONE
evidencia con exit 0
ok               paso: Exigir antes de DONE tres comandos, corrección con evidencia con exit 0
ok               paso: Omitir en `runtime/kit-scope.mjs` los archivos de  evidencia con exit 0
ok               paso: Corregir en `core/contracts/return.md` la regla pr evidencia con exit 0
ok               paso: Implementar en `runtime/kit-evidence.mjs` ejecució evidencia con exit 0
ok               paso: Registrar subcomando en `scripts/kit.mjs` y método evidencia con exit 0
ok               paso: Implementar preguntas en `runtime/kit-escalera.mjs evidencia con exit 0
ok               paso: Documentar corrección de plan, handoff de puerta,  evidencia con exit 0
ok               paso: Investigar Pi y probar subagente real solo si está evidencia con exit 0
ok               paso: Hacer que la línea `$` de `runtime/kit-evidence.mj evidencia con exit 0
ok               paso: Redactar la sección Pi de `core/references/planner evidencia con exit 0
ok               paso: Redactar en `runtime/kit-evidence.mjs` antes de ci evidencia con exit 0
ok               paso: Aplicar el mismo diagnóstico de cinco preguntas y  evidencia con exit 0
ok               paso: Poner al día `tests/escalera/pasos12.test.mjs` y ` evidencia con exit 0
ok               paso: Ajustar `tools/run/prompts.mjs` y formato compatib evidencia con exit 0
ok               status                       status: done coherente con DONE

resumen: ok 23, aviso 0, error 0, no verificable 1
codigo: 3
exit 3

## Notes
- Punto de control segmento 10 (story: medir resultados observados).
  - Archivos cambiados: `observability/runs-report/informe.mjs` (funciones `senalDe`, `resumirFallas`, `lineasFallas`; `formatear` añade el bloque tras «Ruta y tipo», la salida previa no cambia); `tests/runs-report/run.mjs` (dos casos A9 nuevos; los casos previos sin cambios); `tests/runs-report/fixtures/fallas/changes/fallas/runs.jsonl` (nuevo, 9 líneas); `docs/como-funciona.md` (línea de fallas por tramo, denominador, límites y seguimiento pendiente); `changes/P15-core-planner-builder/contar.mjs` (nuevo, conteo A6); `changes/P15-core-planner-builder/diagnostico.md` (reescrito con fuentes, comando y tabla por tramo); `plan.md` (solo `status`).
  - Revertido dentro del segmento: `observability/runs-report.mjs` tenía una línea (pasar `corruptas`) fuera de *Scope*; se volvió a la versión del HEAD, y el validador `leerRegistro` no cambió. El aviso de líneas rechazadas sale solo en stderr.
  - Resultado de `kit scope`: exit 3 sin filas `error` (solo «plan sin versión previa en la base», no verificable). `--segment` no es opción de `scope`; se usa `scope <plan>`.
  - Verificación del segmento: `node --test tests/runs-report/run.mjs` exit 0 (10 casos). `node tests/kit/kit.test.mjs` 22/22; `tests/observability/compat.test.mjs` 22/22; `tests/observability/registrar-ruta.test.mjs` 1/1; `tests/kit-run/run.mjs` 58 casos (corrida antes de revertir la línea de `observability/runs-report.mjs`, que solo quitó el argumento `corruptas`). `node --test tests/observability/` (directorio) falló a nivel de directorio sin caso; por archivo pasa, así que no es regresión del informe.
  - `scripts/kit report` sale 1 por 41 líneas corruptas que ya estaban en `changes/` (34 en P00–P12, 5 en P15, 2 en evals-builder y ritmo); no lo causó este segmento. Lo muestran las pruebas de A9 con fixtures.
  - D-11: los 11 dotfiles de la raíz (`.bash_profile` … `.zshrc`) siguen sin seguimiento y sin tocar; no aparecen en `kit scope`.
  - A6 revisión manual: `changes/P15-core-planner-builder/diagnostico.md:3` (fuentes y comando), `:12` (cifras reproducidas), `:29` (tabla por tramo; sin atribuciones sin respaldo), `:67` (diferencias con el borrador: «16 señales» y «36 líneas» retirados, columna «Prevención» quitada), `:75` (límites), `:81` (hipótesis no probadas).
  - A9: `observability/runs-report/informe.mjs:131` (`resumirFallas`), `:174` (`lineasFallas`); `tests/runs-report/run.mjs:115` (caso de cifras con fixture `fallas`) y `:127` (caso sin eventos).
  - A11 revisión manual: `docs/como-funciona.md:18`: denominador (tramos con eventos), límites (validador, stderr, real frente a línea base), seguimiento de tres tramos marcado como pendiente y no hecho. No se acredita con la suite.
  - Revisar: la salida real de `scripts/kit report` seguirá en exit 1 hasta que se corrijan o archiven las 41 líneas corruptas. Eso es decisión del planner.
