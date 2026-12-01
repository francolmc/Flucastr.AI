---
status: done
format: 2
branch: feature/R00-linea-base
base: main
repos: [.]
executor: builder
type: code
---
# R00 — línea base de corridas

## Goal
`kit report` entrega, por cambio y por tramo, DONE al primer intento, intentos, minutos de reloj y quién devolvió, para medir antes de cambiar el flujo. Sin tocar agentes ni skills.

## Exploration
Superficie: Cambia: `observability/runs-report/informe.mjs` (agregación y texto), `observability/runs-report.mjs` (opción `--cambio`, carpeta de origen). Puede cambiar: `tests/runs-report/run.mjs` y `tests/runs-report/fixtures/`, `docs/como-funciona.md` (líneas 17–18, 24 KB hoy), `changes/R00-linea-base/`. No tocar: `core/agents/`, `core/skills/`, validador `validarRegistro` y vocabulario de motivos (D-02), `tools/run/informe.mjs` y `scripts/runs-report.mjs` (envoltorios de una línea), `changes/done/`.

Evidencia: P15 tiene 32 filas válidas, 12 DONE; la fila 31 no trae `ruta` ni `senal`. P16: 3 de 16 líneas legibles (13 terminaciones sueltas rechazadas hoy). P14 no existe (D-01). Señales vistas: verify, `motivo=verify`, puerta, RETURNED, `motivo=ambiguous|design|scope|access`, tope, desconocida. `resumirFallas` ya agrupa por plan y tramo; el plan de P15 apunta a `changes/P15…` aunque la carpeta esté en `changes/done/`, por eso «cambio» = carpeta del `runs.jsonl`.

## Decisions already taken
- D-01, D-02, D-03, D-04, D-05

## Scope
`observability/runs-report/informe.mjs`, `observability/runs-report.mjs`, `tests/runs-report/run.mjs`, `docs/como-funciona.md`, `changes/R00-linea-base/medicion.md`, `changes/R00-linea-base/notes.md`.
Scope ampliable para registros del cambio: `changes/R00-linea-base/**`
Scope ampliable para pruebas: `tests/runs-report/fixtures/**`
Scope ampliable para documentación: `docs/como-funciona.md`
Scope ampliable para envoltorios: `scripts/runs-report.mjs` (solo se ejecuta, no se edita)

## Verification
`./verify` — una vez; segundo fallo: pausa. En el sandbox de Claude puede caer en el paso 5 (`EACCES`): si es eso, PAUSED `verify` y lo corre la persona fuera. Antes: `node tests/runs-report/run.mjs` y `node --test tests/kit/*.test.mjs`.

## Steps
Excepción de tamaño: Evidence y Notes del builder, con la devolución del tramo, superan 8 KB; el plan sin ellos mide 5 KB.
### Segment 1 — Story: línea base medible por cambio y tramo
Files: `observability/runs-report/informe.mjs`, `observability/runs-report.mjs`, `tests/runs-report/run.mjs`, `docs/como-funciona.md`
WHEN `node scripts/runs-report.mjs --cambio P15-core-planner-builder` corre sobre el historial real THEN muestra «DONE 12 en 32 filas», la definición de primer intento en una línea y el detalle de cada tramo (A1)
WHEN las pruebas de la carpeta corren THEN pasan, con fixture de cifras conocidas por señal y minutos (A2)
WHEN se corre el informe sobre P15 y P16 THEN `changes/R00-linea-base/medicion.md` trae la tabla de P14, P15 y P16 en 2048 bytes o menos (A3)
Acceptance:
- A1: por cambio: DONE en N filas, tramos, DONE al primer intento y devolvieron por clase; por tramo (con `--cambio`): intentos, primer intento sí/no, minutos y devolvieron por clase; check `node scripts/runs-report.mjs --cambio P15-core-planner-builder | grep -E "DONE 12 en 32 filas|primer intento"`; expect ambas líneas; la definición ocupa una línea.
- A2: check `node tests/runs-report/run.mjs && node --test tests/runs-report/run.mjs 2>&1 | tail -3`; expect exit 0; los casos viejos siguen verdes.
- A3: check `wc -c changes/R00-linea-base/medicion.md`; expect ≤ 2048 y filas P14 «sin registro (plan retirado)», P15 y P16 con «N de M filas leídas».
TODO:
- [x] En `observability/runs-report/informe.mjs` añade `resumirTramos` y `clasificarDevolucion` (D-03, D-04, orden: revisor, puerta, verify, regla del prompt, otro) (A1). Check: `node tests/runs-report/run.mjs`; expect exit 0.
- [x] En `observability/runs-report.mjs` marca cada fila con `cambio` (carpeta de su registro) y acepta `--cambio <carpeta>` que filtra; opción sin valor sale 2 (A1). Check: `node scripts/runs-report.mjs --cambio`; expect exit 2.
- [x] En `observability/runs-report/informe.mjs` imprime resumen por cambio y, con `--cambio`, una línea por tramo; añade la línea de definición (A1). Check: comando de A1; expect 12 DONE en 32 filas.
- [x] Añade fixture mínimo en `tests/runs-report/fixtures/` y casos en `tests/runs-report/run.mjs`: primer intento, minutos (0 con una fila), cada clase de devolución y fila sin `fecha` (A2). Check: `node tests/runs-report/run.mjs`; expect exit 0.
- [x] Corre el informe con `--cambio` para P15 y P16 y escribe `changes/R00-linea-base/medicion.md` con la tabla (A3). Check: `wc -c changes/R00-linea-base/medicion.md`; expect ≤ 2048.
- [x] Actualiza `docs/como-funciona.md` (una frase tras la línea 18) con la opción y las definiciones (A1). Check: `grep -c -- "--cambio" docs/como-funciona.md`; expect ≥ 1.
Segment verification: `node tests/runs-report/run.mjs && node --test tests/kit/*.test.mjs` — level 1; exit 0; covers A1 A2 A3.
Handoff: ejemplo: tramo 3 de P15 → 7 filas, primer intento no, devolvieron: verify 3, puerta 1, regla del prompt 1, revisor 1, otro 0; 0 minutos con una sola fila. Salida final: 3 líneas con los números (DONE/filas, primer intento, minutos P15).

## Evidence

A2 — pruebas del informe (pasos 1 y 4)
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
ok línea base por cambio: DONE, filas, tramos, DONE al primer intento y devoluciones; la corta no entra
ok --cambio da una línea por tramo: primer intento, minutos (0 con una fila, fila sin fecha fuera) y devoluciones por clase
ok --cambio sin valor, con valor que empieza por -- o con un cambio sin runs.jsonl sale con 2
ok clasificación de devoluciones: revisor, puerta, verify, regla del prompt solo en PAUSED, otro en el resto
15 casos ok
exit 0

A1 — opción --cambio sin valor sale con 2 (paso 2)
$ node scripts/runs-report.mjs --cambio
opción desconocida o sin valor: --cambio
exit 2

Segmento — pruebas de kit (verificación de tramo)
$ node --test tests/kit/*.test.mjs
1ms)
✔ kit close caso 8: igual que scripts/kit-close.mjs y código 2 (73.823397ms)
✔ kit close caso 9: igual que scripts/kit-close.mjs y código 3 (81.054592ms)
✔ kit escalera caso 10: igual que scripts/kit-escalera.mjs y código 2 (96.490833ms)
✔ kit escalera caso 11: igual que scripts/kit-escalera.mjs y código 0 (95.175527ms)
✔ kit report caso 12: igual que scripts/runs-report.mjs y código 2 (69.414131ms)
✔ kit report caso 13: igual que scripts/runs-report.mjs y código 0 (71.167942ms)
✔ kit ventanas caso 14: igual que scripts/resolver.mjs ventanas y código 2 (83.372509ms)
✔ kit ventanas caso 15: igual que scripts/resolver.mjs ventanas y código 1 (87.390833ms)
✔ sin subcomando o con uno desconocido: uso en stderr y código 2 (45.825257ms)
✔ --help lista los nueve subcomandos, uno por línea, y sale 0 (A1) (23.192145ms)
✔ scripts/kit es ejecutable y --help equivale a kit.mjs (58.597247ms)
✔ SIGTERM a kit termina también el hijo: kit sale por SIGTERM y el hijo cierra sus salidas (A3) (816.150929ms)
✔ una copia de kit sin reenvío de señales es detectada: el hijo sigue vivo tras SIGTERM (A3) (6628.730759ms)
✔ scripts/kit resuelve enlaces (absoluto, relativo y en cadena) con rutas con espacios antes de buscar kit.mjs (A1) (160.570368ms)
✔ una copia mutada que devuelve siempre 0 es detectada por la comparación (104.413356ms)
ℹ tests 25
ℹ suites 0
ℹ pass 25
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11292.480108
exit 0

A3 — tamaño de medicion.md (paso 5)
$ wc -c changes/R00-linea-base/medicion.md
827 changes/R00-linea-base/medicion.md
exit 0

A1 — paso 6 y definición en docs
$ grep -c -- --cambio docs/como-funciona.md
1
exit 0

A1 — por cambio y tramo (paso 3)
$ node scripts/runs-report.mjs --cambio P15-core-planner-builder | grep -E "DONE 12 en 32 filas|primer intento"
P15-core-planner-builder: DONE 12 en 32 filas; tramos 10; DONE al primer intento 3 de 10; devolvieron: revisor 0, puerta 4, verify 9, regla del prompt 3, otro 4.
  tramo 1: 6 filas; primer intento no; minutos 29; devolvieron: revisor 0, puerta 2, verify 2, regla del prompt 0, otro 0.
  (tramos 2 a 11 con la misma forma; salida completa de esa corrida)
exit 0

Verificación final (Verification, una corrida; la única ejecución completa de este tramo)
$ ./verify
verify: 38 pasos; detalle en pruebas/.temporales/verify.log
resultado registrado: Fingerprint: b875f7cd9765
VERIFY OK
exit 0

Relanzamiento (builder), verificación final tras corregir «Devuelto: defecto — tramo 1»:
$ ./verify
verify: 38 pasos; detalle en pruebas/.temporales/verify.log
resultado registrado: Fingerprint: ab16588c2726
VERIFY OK
exit 0

## Notes
- Relanzamiento (builder): `clasificarDevolucion` manda a revisor `RETURNED` o `motivo_relanzamiento: revisor`; P15 pasa a revisor 4, otro 0 (antes revisor 0, otro 4); `medicion.md` regenerado; `tests/runs-report/run.mjs` 15 casos ok; `./verify` VERIFY OK, Fingerprint ab16588c2726.
- Punto de control, segmento único (todos los pasos 1 a 6 con su check en verde): archivos cambiados: `observability/runs-report/informe.mjs` (resumirTramos, resumirCambio, clasificarDevolucion, formatearCambios), `observability/runs-report.mjs` (`--cambio`, campo `cambio`, filtro también del informe general y de `plan.md`), `tests/runs-report/run.mjs` (4 casos nuevos), `tests/runs-report/fixtures/cambios/` (nuevo, en scope ampliable de pruebas), `docs/como-funciona.md` (una viñeta tras la 18), `changes/R00-linea-base/medicion.md` (nuevo), `plan.md`, `notes.md`. Diff (git diff --stat, código, pruebas y docs): 140 inserciones y 9 borradas en 4 archivos; más los archivos nuevos de fixtures y medicion.md. Checks: `tests/runs-report/run.mjs` 15 casos ok; `node --test tests/kit/*.test.mjs` 25 pass.
- Decisiones menores (sin ID nuevo): «cambio» = nombre de la carpeta de su `runs.jsonl`; `--cambio` sin runs.jsonl sale 2; filas sin `fecha` no cuentan para los minutos (se usan la primera y la última con fecha); filas de ruta corta fuera de intentos, como en el resto del informe.
- Handoff de ejemplo no literal: en P15 tramo 3 salen revisor 0 y otro 1 (no hay señal de revisor en el historial; `RETURNED` cae en otro). Las demás cifras del ejemplo coinciden.
- D-02 aplicado: P16 queda en 3 de 16 filas leídas; medicion.md lo dice. P14 sin registro (D-01).
- Pendiente: `./verify` (paso final), una sola corrida; luego estado de la sección Evidence y el cierre queda al planner.
- Devuelto: defecto — tramo 1 — observability/runs-report/informe.mjs:253-259 y tests/runs-report/run.mjs:206, A1/D-03: `clasificarDevolucion` manda `senal: RETURNED` a «otro»; D-03 dice revisor = motivo `revisor` o señal `RETURNED`. En P15 hay 4 filas RETURNED/revisor y el informe da «revisor 0». Corregir: RETURNED o motivo_relanzamiento `revisor` → revisor (la señal RETURNED gana sobre `motivo=design`), cambiar el assert de run.mjs, regenerar `medicion.md` y correr `./verify` una vez. `./verify` previo ya no vale (kit-verificado: huella_distinta).
- Relanzamiento (builder): corregido «Devuelto: defecto — tramo 1». `clasificarDevolucion` devuelve `revisor` si la señal es `RETURNED` o `motivo_relanzamiento` es `revisor`, antes que cualquier motivo. Cambiado el assert de `RETURNED` en `tests/runs-report/run.mjs` a `revisor` y añadido un caso con `motivo_relanzamiento: design`. P15 con `--cambio`: revisor 4, puerta 4, verify 9, regla del prompt 3, otro 0 (antes revisor 0, otro 4); la fila de tramo 3 coincide ahora con el Handoff (revisor 1, puerta 1, verify 3, regla 1, otro 0). `changes/R00-linea-base/medicion.md` regenerado (827 bytes). Pruebas: `tests/runs-report/run.mjs` 15 casos ok; `node --test tests/kit/*.test.mjs` 25 pass. Pendiente: `./verify` una vez.
