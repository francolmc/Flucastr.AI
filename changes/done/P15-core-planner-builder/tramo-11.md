## Steps
### Segment 11 — Story: medición sin huecos
Scope: `runtime/kit-escalera.mjs`, `observability/runs-report/informe.mjs`, `docs/como-funciona.md`
Files: `runtime/kit-escalera.mjs`, `observability/runs-report/informe.mjs`, `docs/como-funciona.md`
Acceptance:
- A9: el informe cuenta las fallas que registra la escalera por subagente, incluidas las ya escritas con `motivo=verify`; check `node --test tests/runs-report/run.mjs`; expect exit 0.
- A6: el comando de conteo sigue corriendo cuando el cambio pasa a `changes/done/`; revisión manual.
TODO:
- [x] Escribir en `runtime/kit-escalera.mjs` `motivo_relanzamiento` dentro del vocabulario del informe (`verify`, `revisor`, `infra`), sin cambiar `senal` ni la conducta de la escalera (A9). Check: `node --test tests/escalera/*.test.mjs`; expect exit 0, con un caso cuyo registro el informe acepte.
- [x] Leer en `observability/runs-report/informe.mjs` el valor ya escrito `motivo=verify` como `verify` y seguir rechazando cualquier otro fuera del vocabulario (A9). Check: `node --test tests/runs-report/run.mjs`; expect exit 0, con caso positivo y negativo.
- [x] Hacer que `changes/P15-core-planner-builder/contar.mjs` encuentre la raíz del repo desde cualquier carpeta bajo él, y poner al día las cifras afectadas en `changes/P15-core-planner-builder/diagnostico.md` y en `docs/como-funciona.md` si cambian sus límites (A6). Check: `node changes/P15-core-planner-builder/contar.mjs`; expect exit 0.
Segment verification: `node --test tests/runs-report/run.mjs` — level 1; exit 0; covers A6 A9.

## Evidence

A9 — TODO 1: la escalera escribe motivo en el vocabulario y conserva la señal; el informe lo acepta
$ node --test tests/escalera/*.test.mjs
 estimación de créditos y nota paso 4 (1267.835582ms)
▶ core/agents/planner.md (A9)
  ✔ la línea de PAUSED y caída remite a la escalera (0.699068ms)
  ✔ no ofrece ejecutar tras dos PAUSED (0.181839ms)
  ✔ conserva el límite de dos relanzamientos (0.127394ms)
✔ core/agents/planner.md (A9) (2.078151ms)
▶ referencia de la escalera (A9)
  ✔ los cuatro pasos (0.311038ms)
  ✔ las clases de falla con sus nombres de kit run (0.124495ms)
  ✔ el relevo exige respuesta explícita con estimación (0.110645ms)
  ✔ el paso 3 exige el sí cada vez y el nivel se sube según la herramienta (0.108813ms)
  ✔ el consejo tiene el límite de 500 tokens y 2000 caracteres (0.119899ms)
  ✔ explica scripts/kit-escalera.mjs, sus opciones y la devolución de la revisión (0.166236ms)
  ✔ el comando de la referencia tiene la forma de kit-escalera con <kit-root> (0.134911ms)
  ✔ docs/kit-run.md muestra el comando completo y la decisión de Pi (0.094985ms)
  ✔ infra, entorno, plan y decisión nunca llevan relevo (0.195159ms)
  ✔ conserva la limpieza de Docker y la reconstrucción por git status (0.169353ms)
  ✔ ya no sugiere subir agents.builder.level (0.126978ms)
✔ referencia de la escalera (A9) (3.063599ms)
▶ docs/kit-run.md (A9)
  ✔ describe la escalera, sus pasos y los campos del registro (0.143965ms)
✔ docs/kit-run.md (A9) (0.235399ms)
ℹ tests 101
ℹ suites 16
ℹ pass 101
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 9013.144644
exit 0

A9 — TODO 2: motivo=verify legado se lee como verify; otro valor fuera de vocabulario se rechaza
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
ok A9 legado: motivo=verify escrito antes se lee como verify; otro valor fuera de vocabulario se rechaza
ok sin changes/ sale con 2
11 casos ok
✔ tests/runs-report/run.mjs (353.304426ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 359.887296
exit 0

A9 — casos del informe (node tests/runs-report/run.mjs)
$ node tests/runs-report/run.mjs
ok funciones puras: mediana y percentil por rango más cercano
ok A6: fixture con 4 intentos da mediana 25, p90 100, tasa 25 % y motivo verify 1
ok A22: desglose ruta/tipo conserva el informe previo, separa intentos de tareas y omite duraciones faltantes
ok A7: log vacío dice «sin registros» y sale con 0
ok A8: línea corrupta sale con 1, da archivo:línea en stderr y estadísticas de las válidas
ok A9: devoluciones manuales cuentan 2 defecto y 1 omision; Evidence no cuenta; mal formada se avisa
ok A9 fallas por tramo: denominador, primera señal normalizada, paso máximo sin dato y exclusiones
ok A9 fallas por tramo sin eventos: el informe lo dice y no falla
ok lectura de Devuelto: solo cuenta dentro de ## Notes y rechaza categorías inventadas
ok A9 legado: motivo=verify escrito antes se lee como verify; otro valor fuera de vocabulario se rechaza
ok sin changes/ sale con 2
11 casos ok
exit 0

A6 — contar.mjs desde su carpeta actual: sale 0 y da las cifras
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
  "lineas_no_validas_por_informe": 0,
  "de_ellas_eventos_falla": 0,
  "devueltos_en_notes": {
    "total": 17,
    "defecto": 15,
    "omision": 2,
    "verify": 0,
    "otro": 0
  }
}
exit 0

A6 — contar.mjs desde una copia una carpeta más profunda (temporal; se borra después)
$ node changes/P15-core-planner-builder/profundidad-temporal/contar.mjs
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
  "lineas_no_validas_por_informe": 0,
  "de_ellas_eventos_falla": 0,
  "devueltos_en_notes": {
    "total": 17,
    "defecto": 15,
    "omision": 2,
    "verify": 0,
    "otro": 0
  }
}
exit 0

A9 — regresión: kit run con escalera real (builder, revisor y verify falsos)
$ node tests/kit-run/run.mjs
a herramienta de la puerta el kit sale con 2 antes de tocar el plan
ok puerta-verde-revisor: con la puerta en verde el revisor recibe su resultado
ok puerta-roja-relanza: A# en rojo no llega al revisor y el builder recibe la lista exacta y el resumen
ok puerta-fuera-de-alcance: un archivo fuera de Scope bloquea sin revisor y la segunda falla pide consejo con motivo scope
ok puerta-tercer-fallo: la segunda corrida con la puerta en rojo pide consejo con exit 1 y sin revisor
ok runs-report-puerta: el informe acepta el motivo puerta y los campos nuevos
ok D1 progreso normal: con avance cada 100 ms no hay corte aunque el modo sea cortar
ok D2 cortar: bucle de sondeos sin avance deja PAUSED motivo=access, partial, nota y casillas intactas
ok D3 observar: el bucle de sondeos no corta y queda registrado en runs.jsonl y progress.jsonl
ok D4 comando declarado largo: ./verify en curso sin escribir no se corta
ok D5 KIT_RUN_PEGADO=0: no se evalúa nada aunque haya bucle de sondeos
ok M2 mutación sensible: sin la compuerta de la puerta la roja-relanza falla
ok A7 sin diagnóstico de capacidad, --paso 3 se rechaza sin correr el builder
ok A7 sin diagnóstico, la escalera agotada no propone el paso 3 y pide el diagnóstico
ok A7 con diagnóstico escrito, --paso 3 corre el builder una vez y cierra DONE
ok A7 sin diagnóstico, la corrida que agota la escalera no propone el paso 3
ok A7 con diagnóstico escrito, la corrida que agota la escalera sí propone el paso 3
kit-run: 58 casos pasaron
exit 0

A9 — regresión: pruebas que importan el informe o la escalera
$ node --test tests/observability/*.test.mjs tests/kit/*.test.mjs tests/kit-scope/*.test.mjs tests/kit-await/contract.test.mjs
ciones de usage/claude (0.147849ms)
✔ A6: la ruta antigua conserva las exportaciones de usage/report (0.110875ms)
✔ A7: la ruta antigua conserva las exportaciones de usage/rates (0.147246ms)
✔ A8: la ruta antigua conserva las exportaciones de usage/codex (0.18838ms)
✔ A9: la ruta antigua conserva las exportaciones de usage/pi (0.729121ms)
✔ A10: la ruta antigua conserva las exportaciones de progress/eventos (0.114063ms)
✔ A11: la ruta antigua conserva las exportaciones de progress/estado (0.098411ms)
✔ A12: la ruta antigua conserva las exportaciones de progress/lector-codex (0.128423ms)
✔ A13: la ruta antigua conserva las exportaciones de progress/lector-pi (0.112864ms)
✔ A14: la ruta antigua conserva las exportaciones de progress/captura (0.131188ms)
✔ A15: la ruta antigua conserva las exportaciones de progress/resumen (0.075742ms)
✔ A16: la ruta antigua conserva las exportaciones de runs-report/informe (0.091528ms)
✔ A18: los CLI antigua y nueva conservan salida, error y código (129.582398ms)
✔ A19: los CLI antigua y nueva conservan salida, error y código (156.302656ms)
✔ A20: el envoltorio conserva las exportaciones de progress-watch (0.158003ms)
✔ A20: los CLI antigua y nueva conservan error, salida y código (68.966134ms)
✔ A21: registra rutas cortas compatibles y valida todos los campos antes de escribir (147.939555ms)
ℹ tests 72
ℹ suites 0
ℹ pass 72
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11375.871285
exit 0

A4 — check del plan en el segmento 11
$ node scripts/kit.mjs check changes/P15-core-planner-builder/plan.md --segment 11
A# | estado | comando ejecutado | motivo/cola
A9 | no-automatizable | (sin comando) | sin comando
A6 | no-automatizable | (sin comando) | sin comando
kit-check: pasa=0 falla=0 bloqueado=0 no-automatizable=2 revisado=0
exit 3

A4 — scope del plan (archivos cambiados dentro de Scope)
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

resumen: ok 56, aviso 0, error 0, no verificable 1
codigo: 3
exit 3

A4 — close con resultado DONE (no cierra el plan)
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

resumen: ok 26, aviso 0, error 0, no verificable 1
codigo: 3
exit 3

## Notes

Checkpoint del segmento 11 (historia «medición sin huecos»):
- Cambios: `runtime/kit-escalera.mjs` (`motivo_relanzamiento` en el vocabulario; `senal` y la conducta sin cambios); `observability/runs-report/informe.mjs` (lectura de `motivo=verify` como `verify`; resto rechazado); `tests/escalera/cli.test.mjs` (bloque A9, casos verify e infra); `tests/runs-report/run.mjs` (caso A9 legado, positivo y negativo); `changes/P15-core-planner-builder/contar.mjs` (raíz por ancestro); `changes/P15-core-planner-builder/diagnostico.md` (rechazos 8 → 0 y corrección A9); `docs/como-funciona.md` (límites de las líneas legado).
- Checks: ver Evidence. Todos en exit 0: `tests/runs-report/run.mjs` (11 casos), `tests/escalera/*.test.mjs` (101), `tests/kit-run/run.mjs` (58), pruebas dependientes (72 y 173 tests), `contar.mjs`. `./verify` no se ejecutó (sandbox, según el lanzamiento).
- Hallazgo: la rama `revisor` (RETURNED) de `motivoDeRelanzamiento` (`runtime/kit-escalera.mjs:32`) no es alcanzable. El retorno del builder que lee la escalera solo acepta DONE y PAUSED, así que RETURNED cae en proceso muerto y no relanza. La rama queda por coherencia con `clasificar`; no se añadió caso que la pruebe, porque fracasaría. Registrado como D-23.
- A6, revisión manual: `contar.mjs` se copió a `changes/P15-core-planner-builder/profundidad-temporal/` (tres niveles bajo la raíz del repo) y dio las mismas cifras que desde su carpeta. La copia se borró después; `ls` confirma que no existe.
- Otras carpetas de `changes/`: `git status` solo muestra `changes/P15-core-planner-builder/` como no rastreado. No apareció ningún archivo ajeno; no se borró nada.
- Fuera de alcance, anotado: `scripts/runs-report.mjs` sigue rechazando 26 líneas `builder_ms` de terminaciones en `changes/done` (P08c 10, P12 12, P11 3, P10 1). Lo que el segmento 11 corrigió son las líneas `motivo_relanzamiento` legado.

Autoevaluación (A#):
- A9: `runtime/kit-escalera.mjs:32` y `:209` (motivo en vocabulario, `senal` intacta); `observability/runs-report/informe.mjs:12-13`, `:39` y `:63` (legado y rechazo); `tests/runs-report/run.mjs:141` (caso positivo y negativo).
- A6: `changes/P15-core-planner-builder/contar.mjs:16-28` (raíz por ancestro e importación con `pathToFileURL`); revisión manual en el punto anterior; `diagnostico.md` (filas de rechazo) y `docs/como-funciona.md` línea 18.

No verificables de A4 (exit 3 sin filas `error` ni `falla`, según `core/contracts/return.md`):
- `check`: A9 y A6 son `no-automatizable`. Comprobación manual: A9, con `node tests/runs-report/run.mjs` y `node --test 'tests/escalera/*.test.mjs'` (exit 0 en Evidence); A6, con la copia de profundidad descrita arriba.
- `scope`: `changes/P15-core-planner-builder/plan.md` no tiene versión previa en la base, porque la carpeta del cambio no está commiteada. Revisado a mano: ningún archivo de producto fuera de Scope.
- `close`: un paso de otro tramo, «Conciliar en `changes/P15-core-planner-builder/diagnostico.md` …», no tiene comando entre acentos graves en su Check. No se edita aquí, porque su Check es del planner; se lleva a *Notes* del plan.
