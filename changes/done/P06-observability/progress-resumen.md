# Resumen de corrida

Plan: changes/P06-observability/plan.md

## Estado
PAUSED: motivo=verify

## Hecho
- [x] Trasladar `tools/observe/report.mjs` a `observability/observe/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A1). Check: `node tests/runs-report/run.mjs`; se espera exit 0.
- [x] Trasladar `tools/observe/diagnose.mjs` a `observability/observe/diagnose.mjs` y dejar envoltorio ESM con las mismas exportaciones (A2). Check: `node tests/runs-report/run.mjs`; se espera exit 0.
- [x] Trasladar `tools/observe/process.mjs` a `observability/observe/process.mjs` y dejar envoltorio ESM con las mismas exportaciones (A3). Check: `node tests/runs-report/run.mjs`; se espera exit 0.
- [x] Trasladar `tools/usage/jsonl.mjs` a `observability/usage/jsonl.mjs` y dejar envoltorio ESM con las mismas exportaciones (A4). Check: `node tests/usage/run.mjs`; se espera exit 0.
- [x] Trasladar `tools/usage/claude.mjs` a `observability/usage/claude.mjs` y dejar envoltorio ESM con las mismas exportaciones (A5). Check: `node tests/usage/run.mjs`; se espera exit 0.
- [x] Trasladar `tools/usage/report.mjs` a `observability/usage/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A6). Check: `node tests/usage/run.mjs`; se espera exit 0.
- [x] Trasladar `tools/usage/rates.mjs` a `observability/usage/rates.mjs` y dejar envoltorio ESM con las mismas exportaciones (A7). Check: `node tests/usage/run.mjs`; se espera exit 0.
- [x] Trasladar `tools/usage/codex.mjs` a `observability/usage/codex.mjs` y dejar envoltorio ESM con las mismas exportaciones (A8). Check: `node tests/usage/run.mjs`; se espera exit 0.
- [x] Trasladar `tools/usage/pi.mjs` a `observability/usage/pi.mjs` y dejar envoltorio ESM con las mismas exportaciones (A9). Check: `node tests/usage/run.mjs`; se espera exit 0.
- [x] Trasladar `tools/progress/eventos.mjs` a `observability/progress/eventos.mjs` y dejar envoltorio ESM con las mismas exportaciones (A10). Check: `node tests/progress/run.mjs`; se espera exit 0.
- [x] Trasladar `tools/progress/estado.mjs` a `observability/progress/estado.mjs` y dejar envoltorio ESM con las mismas exportaciones (A11). Check: `node tests/progress/run.mjs`; se espera exit 0.
- [x] Trasladar `tools/progress/lector-codex.mjs` a `observability/progress/lector-codex.mjs` y dejar envoltorio ESM con las mismas exportaciones (A12). Check: `node tests/progress/run.mjs`; se espera exit 0.
- [x] Trasladar `tools/progress/lector-pi.mjs` a `observability/progress/lector-pi.mjs` y dejar envoltorio ESM con las mismas exportaciones (A13). Check: `node tests/progress/run.mjs`; se espera exit 0.
- [x] Trasladar `tools/progress/captura.mjs` a `observability/progress/captura.mjs` y dejar envoltorio ESM con las mismas exportaciones (A14). Check: `node tests/progress/run.mjs`; se espera exit 0.
- [x] Trasladar `tools/progress/resumen.mjs` a `observability/progress/resumen.mjs` y dejar envoltorio ESM con las mismas exportaciones (A15). Check: `node tests/progress/run.mjs`; se espera exit 0.
- [x] Trasladar `tools/run/informe.mjs` a `observability/runs-report/informe.mjs` y dejar envoltorio ESM con las mismas exportaciones (A16). Check: `node tests/runs-report/run.mjs`; se espera exit 0.
- [x] Trasladar `scripts/observe.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A17). Check: `node tests/runs-report/run.mjs`; se espera exit 0.
- [x] Actualizar `tools/verify/docker-observer.sh` para copiar y mutar la implementación real, preservando la prueba negativa (A17). Check: `rg -n "observability" tools/verify/docker-observer.sh`; encontrar la ruta nueva.
- [x] Trasladar `scripts/usage.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A18). Check: `node tests/usage/run.mjs`; se espera exit 0.
- [x] Trasladar `scripts/runs-report.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A19). Check: `node tests/runs-report/run.mjs`; se espera exit 0.
- [x] Trasladar `scripts/progress-watch.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A20). Check: `node tests/progress/run.mjs`; se espera exit 0.
- [x] Añadir `ruta: "completa"` a todos los registros, incluso terminaciones y escalera (A21). Check: `node tests/kit-run/run.mjs`; se espera exit 0.
- [x] Crear CLI `node observability/registrar-ruta.mjs --archivo <runs.jsonl> --tipo <texto> --resultado <exito|fallo> --duracion-ms <entero>`; validar antes de escribir, usar fases y motivo null compatibles con lector existente, errores en stderr y exit no cero (A21). Check: `node tests/kit-run/run.mjs`; exit 0 con casos válidos e inválidos.
- [x] Extender validación y formato sin alterar agregados previos; excluir faltantes de mediana y no mezclar intentos con tareas como tasa de fallo comparable (A22). Check: `node tests/runs-report/run.mjs`; exit 0, incluso dato inválido.
- [x] Documentar el comando y límites de interpretación en `docs/como-funciona.md` (A22). Check: `rg -n 'registrar-ruta|sin especificar' docs`; encontrar ambos.
- [x] Corregir `evals/builder/lib/variante.mjs` para incluir `observability/` en la copia, preservando filtros y aislamiento (A23). Check: `node --test tests/evals-builder/correr.test.mjs`; se espera exit 0.

## Tiempo por paso
- Trasladar `tools/observe/report.mjs` a `observability/observe/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A1). Check: `node tests/runs-rep…: 60 s
- Trasladar `tools/observe/report.mjs` a `observability/observe/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A1). Check: `node tests/runs-rep…: 202 s
- Trasladar `tools/observe/report.mjs` a `observability/observe/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A1). Check: `node tests/runs-rep…: 60 s
- Trasladar `tools/observe/diagnose.mjs` a `observability/observe/diagnose.mjs` y dejar envoltorio ESM con las mismas exportaciones (A2). Check: `node tests/runs…: 0 s
- Trasladar `tools/observe/report.mjs` a `observability/observe/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A1). Check: `node tests/runs-rep…: 60 s
- Trasladar `tools/observe/diagnose.mjs` a `observability/observe/diagnose.mjs` y dejar envoltorio ESM con las mismas exportaciones (A2). Check: `node tests/runs…: 0 s
- Trasladar `tools/observe/process.mjs` a `observability/observe/process.mjs` y dejar envoltorio ESM con las mismas exportaciones (A3). Check: `node tests/runs-r…: 0 s
- Trasladar `tools/observe/report.mjs` a `observability/observe/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A1). Check: `node tests/runs-rep…: 60 s
- Trasladar `tools/observe/diagnose.mjs` a `observability/observe/diagnose.mjs` y dejar envoltorio ESM con las mismas exportaciones (A2). Check: `node tests/runs…: 0 s
- Trasladar `tools/observe/process.mjs` a `observability/observe/process.mjs` y dejar envoltorio ESM con las mismas exportaciones (A3). Check: `node tests/runs-r…: 0 s
- Trasladar `tools/usage/jsonl.mjs` a `observability/usage/jsonl.mjs` y dejar envoltorio ESM con las mismas exportaciones (A4). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/claude.mjs` a `observability/usage/claude.mjs` y dejar envoltorio ESM con las mismas exportaciones (A5). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/observe/report.mjs` a `observability/observe/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A1). Check: `node tests/runs-rep…: 60 s
- Trasladar `tools/observe/diagnose.mjs` a `observability/observe/diagnose.mjs` y dejar envoltorio ESM con las mismas exportaciones (A2). Check: `node tests/runs…: 0 s
- Trasladar `tools/observe/process.mjs` a `observability/observe/process.mjs` y dejar envoltorio ESM con las mismas exportaciones (A3). Check: `node tests/runs-r…: 0 s
- Trasladar `tools/usage/jsonl.mjs` a `observability/usage/jsonl.mjs` y dejar envoltorio ESM con las mismas exportaciones (A4). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/claude.mjs` a `observability/usage/claude.mjs` y dejar envoltorio ESM con las mismas exportaciones (A5). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/report.mjs` a `observability/usage/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A6). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/rates.mjs` a `observability/usage/rates.mjs` y dejar envoltorio ESM con las mismas exportaciones (A7). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/codex.mjs` a `observability/usage/codex.mjs` y dejar envoltorio ESM con las mismas exportaciones (A8). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/observe/report.mjs` a `observability/observe/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A1). Check: `node tests/runs-rep…: 60 s
- Trasladar `tools/observe/diagnose.mjs` a `observability/observe/diagnose.mjs` y dejar envoltorio ESM con las mismas exportaciones (A2). Check: `node tests/runs…: 0 s
- Trasladar `tools/observe/process.mjs` a `observability/observe/process.mjs` y dejar envoltorio ESM con las mismas exportaciones (A3). Check: `node tests/runs-r…: 0 s
- Trasladar `tools/usage/jsonl.mjs` a `observability/usage/jsonl.mjs` y dejar envoltorio ESM con las mismas exportaciones (A4). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/claude.mjs` a `observability/usage/claude.mjs` y dejar envoltorio ESM con las mismas exportaciones (A5). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/report.mjs` a `observability/usage/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A6). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/rates.mjs` a `observability/usage/rates.mjs` y dejar envoltorio ESM con las mismas exportaciones (A7). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/codex.mjs` a `observability/usage/codex.mjs` y dejar envoltorio ESM con las mismas exportaciones (A8). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/pi.mjs` a `observability/usage/pi.mjs` y dejar envoltorio ESM con las mismas exportaciones (A9). Check: `node tests/usage/run.mjs`; se e…: 0 s
- Trasladar `tools/observe/report.mjs` a `observability/observe/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A1). Check: `node tests/runs-rep…: 60 s
- Trasladar `tools/observe/diagnose.mjs` a `observability/observe/diagnose.mjs` y dejar envoltorio ESM con las mismas exportaciones (A2). Check: `node tests/runs…: 0 s
- Trasladar `tools/observe/process.mjs` a `observability/observe/process.mjs` y dejar envoltorio ESM con las mismas exportaciones (A3). Check: `node tests/runs-r…: 0 s
- Trasladar `tools/usage/jsonl.mjs` a `observability/usage/jsonl.mjs` y dejar envoltorio ESM con las mismas exportaciones (A4). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/claude.mjs` a `observability/usage/claude.mjs` y dejar envoltorio ESM con las mismas exportaciones (A5). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/report.mjs` a `observability/usage/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A6). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/rates.mjs` a `observability/usage/rates.mjs` y dejar envoltorio ESM con las mismas exportaciones (A7). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/codex.mjs` a `observability/usage/codex.mjs` y dejar envoltorio ESM con las mismas exportaciones (A8). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/pi.mjs` a `observability/usage/pi.mjs` y dejar envoltorio ESM con las mismas exportaciones (A9). Check: `node tests/usage/run.mjs`; se e…: 0 s
- Trasladar `tools/progress/eventos.mjs` a `observability/progress/eventos.mjs` y dejar envoltorio ESM con las mismas exportaciones (A10). Check: `node tests/pro…: 0 s
- Trasladar `tools/observe/report.mjs` a `observability/observe/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A1). Check: `node tests/runs-rep…: 60 s
- Trasladar `tools/observe/diagnose.mjs` a `observability/observe/diagnose.mjs` y dejar envoltorio ESM con las mismas exportaciones (A2). Check: `node tests/runs…: 0 s
- Trasladar `tools/observe/process.mjs` a `observability/observe/process.mjs` y dejar envoltorio ESM con las mismas exportaciones (A3). Check: `node tests/runs-r…: 0 s
- Trasladar `tools/usage/jsonl.mjs` a `observability/usage/jsonl.mjs` y dejar envoltorio ESM con las mismas exportaciones (A4). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/claude.mjs` a `observability/usage/claude.mjs` y dejar envoltorio ESM con las mismas exportaciones (A5). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/report.mjs` a `observability/usage/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A6). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/rates.mjs` a `observability/usage/rates.mjs` y dejar envoltorio ESM con las mismas exportaciones (A7). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/codex.mjs` a `observability/usage/codex.mjs` y dejar envoltorio ESM con las mismas exportaciones (A8). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/pi.mjs` a `observability/usage/pi.mjs` y dejar envoltorio ESM con las mismas exportaciones (A9). Check: `node tests/usage/run.mjs`; se e…: 0 s
- Trasladar `tools/progress/eventos.mjs` a `observability/progress/eventos.mjs` y dejar envoltorio ESM con las mismas exportaciones (A10). Check: `node tests/pro…: 0 s
- Trasladar `tools/progress/estado.mjs` a `observability/progress/estado.mjs` y dejar envoltorio ESM con las mismas exportaciones (A11). Check: `node tests/progr…: 0 s
- Trasladar `tools/progress/lector-codex.mjs` a `observability/progress/lector-codex.mjs` y dejar envoltorio ESM con las mismas exportaciones (A12). Check: `node…: 0 s
- Trasladar `tools/observe/report.mjs` a `observability/observe/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A1). Check: `node tests/runs-rep…: 60 s
- Trasladar `tools/observe/diagnose.mjs` a `observability/observe/diagnose.mjs` y dejar envoltorio ESM con las mismas exportaciones (A2). Check: `node tests/runs…: 0 s
- Trasladar `tools/observe/process.mjs` a `observability/observe/process.mjs` y dejar envoltorio ESM con las mismas exportaciones (A3). Check: `node tests/runs-r…: 0 s
- Trasladar `tools/usage/jsonl.mjs` a `observability/usage/jsonl.mjs` y dejar envoltorio ESM con las mismas exportaciones (A4). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/claude.mjs` a `observability/usage/claude.mjs` y dejar envoltorio ESM con las mismas exportaciones (A5). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/report.mjs` a `observability/usage/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A6). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/rates.mjs` a `observability/usage/rates.mjs` y dejar envoltorio ESM con las mismas exportaciones (A7). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/codex.mjs` a `observability/usage/codex.mjs` y dejar envoltorio ESM con las mismas exportaciones (A8). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/pi.mjs` a `observability/usage/pi.mjs` y dejar envoltorio ESM con las mismas exportaciones (A9). Check: `node tests/usage/run.mjs`; se e…: 0 s
- Trasladar `tools/progress/eventos.mjs` a `observability/progress/eventos.mjs` y dejar envoltorio ESM con las mismas exportaciones (A10). Check: `node tests/pro…: 0 s
- Trasladar `tools/progress/estado.mjs` a `observability/progress/estado.mjs` y dejar envoltorio ESM con las mismas exportaciones (A11). Check: `node tests/progr…: 0 s
- Trasladar `tools/progress/lector-codex.mjs` a `observability/progress/lector-codex.mjs` y dejar envoltorio ESM con las mismas exportaciones (A12). Check: `node…: 0 s
- Trasladar `tools/progress/lector-pi.mjs` a `observability/progress/lector-pi.mjs` y dejar envoltorio ESM con las mismas exportaciones (A13). Check: `node tests…: 0 s
- Trasladar `tools/progress/captura.mjs` a `observability/progress/captura.mjs` y dejar envoltorio ESM con las mismas exportaciones (A14). Check: `node tests/pro…: 0 s
- Trasladar `tools/observe/report.mjs` a `observability/observe/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A1). Check: `node tests/runs-rep…: 60 s
- Trasladar `tools/observe/diagnose.mjs` a `observability/observe/diagnose.mjs` y dejar envoltorio ESM con las mismas exportaciones (A2). Check: `node tests/runs…: 0 s
- Trasladar `tools/observe/process.mjs` a `observability/observe/process.mjs` y dejar envoltorio ESM con las mismas exportaciones (A3). Check: `node tests/runs-r…: 0 s
- Trasladar `tools/usage/jsonl.mjs` a `observability/usage/jsonl.mjs` y dejar envoltorio ESM con las mismas exportaciones (A4). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/claude.mjs` a `observability/usage/claude.mjs` y dejar envoltorio ESM con las mismas exportaciones (A5). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/report.mjs` a `observability/usage/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A6). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/rates.mjs` a `observability/usage/rates.mjs` y dejar envoltorio ESM con las mismas exportaciones (A7). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/codex.mjs` a `observability/usage/codex.mjs` y dejar envoltorio ESM con las mismas exportaciones (A8). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/pi.mjs` a `observability/usage/pi.mjs` y dejar envoltorio ESM con las mismas exportaciones (A9). Check: `node tests/usage/run.mjs`; se e…: 0 s
- Trasladar `tools/progress/eventos.mjs` a `observability/progress/eventos.mjs` y dejar envoltorio ESM con las mismas exportaciones (A10). Check: `node tests/pro…: 0 s
- Trasladar `tools/progress/estado.mjs` a `observability/progress/estado.mjs` y dejar envoltorio ESM con las mismas exportaciones (A11). Check: `node tests/progr…: 0 s
- Trasladar `tools/progress/lector-codex.mjs` a `observability/progress/lector-codex.mjs` y dejar envoltorio ESM con las mismas exportaciones (A12). Check: `node…: 0 s
- Trasladar `tools/progress/lector-pi.mjs` a `observability/progress/lector-pi.mjs` y dejar envoltorio ESM con las mismas exportaciones (A13). Check: `node tests…: 0 s
- Trasladar `tools/progress/captura.mjs` a `observability/progress/captura.mjs` y dejar envoltorio ESM con las mismas exportaciones (A14). Check: `node tests/pro…: 0 s
- Trasladar `tools/progress/resumen.mjs` a `observability/progress/resumen.mjs` y dejar envoltorio ESM con las mismas exportaciones (A15). Check: `node tests/pro…: 0 s
- Trasladar `tools/observe/report.mjs` a `observability/observe/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A1). Check: `node tests/runs-rep…: 60 s
- Trasladar `tools/observe/diagnose.mjs` a `observability/observe/diagnose.mjs` y dejar envoltorio ESM con las mismas exportaciones (A2). Check: `node tests/runs…: 0 s
- Trasladar `tools/observe/process.mjs` a `observability/observe/process.mjs` y dejar envoltorio ESM con las mismas exportaciones (A3). Check: `node tests/runs-r…: 0 s
- Trasladar `tools/usage/jsonl.mjs` a `observability/usage/jsonl.mjs` y dejar envoltorio ESM con las mismas exportaciones (A4). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/claude.mjs` a `observability/usage/claude.mjs` y dejar envoltorio ESM con las mismas exportaciones (A5). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/report.mjs` a `observability/usage/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A6). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/rates.mjs` a `observability/usage/rates.mjs` y dejar envoltorio ESM con las mismas exportaciones (A7). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/codex.mjs` a `observability/usage/codex.mjs` y dejar envoltorio ESM con las mismas exportaciones (A8). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/pi.mjs` a `observability/usage/pi.mjs` y dejar envoltorio ESM con las mismas exportaciones (A9). Check: `node tests/usage/run.mjs`; se e…: 0 s
- Trasladar `tools/progress/eventos.mjs` a `observability/progress/eventos.mjs` y dejar envoltorio ESM con las mismas exportaciones (A10). Check: `node tests/pro…: 0 s
- Trasladar `tools/progress/estado.mjs` a `observability/progress/estado.mjs` y dejar envoltorio ESM con las mismas exportaciones (A11). Check: `node tests/progr…: 0 s
- Trasladar `tools/progress/lector-codex.mjs` a `observability/progress/lector-codex.mjs` y dejar envoltorio ESM con las mismas exportaciones (A12). Check: `node…: 0 s
- Trasladar `tools/progress/lector-pi.mjs` a `observability/progress/lector-pi.mjs` y dejar envoltorio ESM con las mismas exportaciones (A13). Check: `node tests…: 0 s
- Trasladar `tools/progress/captura.mjs` a `observability/progress/captura.mjs` y dejar envoltorio ESM con las mismas exportaciones (A14). Check: `node tests/pro…: 0 s
- Trasladar `tools/progress/resumen.mjs` a `observability/progress/resumen.mjs` y dejar envoltorio ESM con las mismas exportaciones (A15). Check: `node tests/pro…: 0 s
- Trasladar `tools/run/informe.mjs` a `observability/runs-report/informe.mjs` y dejar envoltorio ESM con las mismas exportaciones (A16). Check: `node tests/runs-…: 0 s
- Trasladar `scripts/observe.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A17). Check: `node tests/runs-report/run.mjs…: 0 s
- Actualizar `tools/verify/docker-observer.sh` para copiar y mutar la implementación real, preservando la prueba negativa (A17). Check: `rg -n "observability" to…: 0 s
- Trasladar `tools/observe/report.mjs` a `observability/observe/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A1). Check: `node tests/runs-rep…: 60 s
- Trasladar `tools/observe/diagnose.mjs` a `observability/observe/diagnose.mjs` y dejar envoltorio ESM con las mismas exportaciones (A2). Check: `node tests/runs…: 0 s
- Trasladar `tools/observe/process.mjs` a `observability/observe/process.mjs` y dejar envoltorio ESM con las mismas exportaciones (A3). Check: `node tests/runs-r…: 0 s
- Trasladar `tools/usage/jsonl.mjs` a `observability/usage/jsonl.mjs` y dejar envoltorio ESM con las mismas exportaciones (A4). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/claude.mjs` a `observability/usage/claude.mjs` y dejar envoltorio ESM con las mismas exportaciones (A5). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/report.mjs` a `observability/usage/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A6). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/rates.mjs` a `observability/usage/rates.mjs` y dejar envoltorio ESM con las mismas exportaciones (A7). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/codex.mjs` a `observability/usage/codex.mjs` y dejar envoltorio ESM con las mismas exportaciones (A8). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/pi.mjs` a `observability/usage/pi.mjs` y dejar envoltorio ESM con las mismas exportaciones (A9). Check: `node tests/usage/run.mjs`; se e…: 0 s
- Trasladar `tools/progress/eventos.mjs` a `observability/progress/eventos.mjs` y dejar envoltorio ESM con las mismas exportaciones (A10). Check: `node tests/pro…: 0 s
- Trasladar `tools/progress/estado.mjs` a `observability/progress/estado.mjs` y dejar envoltorio ESM con las mismas exportaciones (A11). Check: `node tests/progr…: 0 s
- Trasladar `tools/progress/lector-codex.mjs` a `observability/progress/lector-codex.mjs` y dejar envoltorio ESM con las mismas exportaciones (A12). Check: `node…: 0 s
- Trasladar `tools/progress/lector-pi.mjs` a `observability/progress/lector-pi.mjs` y dejar envoltorio ESM con las mismas exportaciones (A13). Check: `node tests…: 0 s
- Trasladar `tools/progress/captura.mjs` a `observability/progress/captura.mjs` y dejar envoltorio ESM con las mismas exportaciones (A14). Check: `node tests/pro…: 0 s
- Trasladar `tools/progress/resumen.mjs` a `observability/progress/resumen.mjs` y dejar envoltorio ESM con las mismas exportaciones (A15). Check: `node tests/pro…: 0 s
- Trasladar `tools/run/informe.mjs` a `observability/runs-report/informe.mjs` y dejar envoltorio ESM con las mismas exportaciones (A16). Check: `node tests/runs-…: 0 s
- Trasladar `scripts/observe.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A17). Check: `node tests/runs-report/run.mjs…: 0 s
- Actualizar `tools/verify/docker-observer.sh` para copiar y mutar la implementación real, preservando la prueba negativa (A17). Check: `rg -n "observability" to…: 0 s
- Trasladar `scripts/usage.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A18). Check: `node tests/usage/run.mjs`; se es…: 0 s
- Trasladar `tools/observe/report.mjs` a `observability/observe/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A1). Check: `node tests/runs-rep…: 60 s
- Trasladar `tools/observe/diagnose.mjs` a `observability/observe/diagnose.mjs` y dejar envoltorio ESM con las mismas exportaciones (A2). Check: `node tests/runs…: 0 s
- Trasladar `tools/observe/process.mjs` a `observability/observe/process.mjs` y dejar envoltorio ESM con las mismas exportaciones (A3). Check: `node tests/runs-r…: 0 s
- Trasladar `tools/usage/jsonl.mjs` a `observability/usage/jsonl.mjs` y dejar envoltorio ESM con las mismas exportaciones (A4). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/claude.mjs` a `observability/usage/claude.mjs` y dejar envoltorio ESM con las mismas exportaciones (A5). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/report.mjs` a `observability/usage/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A6). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/rates.mjs` a `observability/usage/rates.mjs` y dejar envoltorio ESM con las mismas exportaciones (A7). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/codex.mjs` a `observability/usage/codex.mjs` y dejar envoltorio ESM con las mismas exportaciones (A8). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/pi.mjs` a `observability/usage/pi.mjs` y dejar envoltorio ESM con las mismas exportaciones (A9). Check: `node tests/usage/run.mjs`; se e…: 0 s
- Trasladar `tools/progress/eventos.mjs` a `observability/progress/eventos.mjs` y dejar envoltorio ESM con las mismas exportaciones (A10). Check: `node tests/pro…: 0 s
- Trasladar `tools/progress/estado.mjs` a `observability/progress/estado.mjs` y dejar envoltorio ESM con las mismas exportaciones (A11). Check: `node tests/progr…: 0 s
- Trasladar `tools/progress/lector-codex.mjs` a `observability/progress/lector-codex.mjs` y dejar envoltorio ESM con las mismas exportaciones (A12). Check: `node…: 0 s
- Trasladar `tools/progress/lector-pi.mjs` a `observability/progress/lector-pi.mjs` y dejar envoltorio ESM con las mismas exportaciones (A13). Check: `node tests…: 0 s
- Trasladar `tools/progress/captura.mjs` a `observability/progress/captura.mjs` y dejar envoltorio ESM con las mismas exportaciones (A14). Check: `node tests/pro…: 0 s
- Trasladar `tools/progress/resumen.mjs` a `observability/progress/resumen.mjs` y dejar envoltorio ESM con las mismas exportaciones (A15). Check: `node tests/pro…: 0 s
- Trasladar `tools/run/informe.mjs` a `observability/runs-report/informe.mjs` y dejar envoltorio ESM con las mismas exportaciones (A16). Check: `node tests/runs-…: 0 s
- Trasladar `scripts/observe.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A17). Check: `node tests/runs-report/run.mjs…: 0 s
- Actualizar `tools/verify/docker-observer.sh` para copiar y mutar la implementación real, preservando la prueba negativa (A17). Check: `rg -n "observability" to…: 0 s
- Trasladar `scripts/usage.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A18). Check: `node tests/usage/run.mjs`; se es…: 0 s
- Trasladar `scripts/runs-report.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A19). Check: `node tests/runs-report/run…: 0 s
- Trasladar `tools/observe/report.mjs` a `observability/observe/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A1). Check: `node tests/runs-rep…: 60 s
- Trasladar `tools/observe/diagnose.mjs` a `observability/observe/diagnose.mjs` y dejar envoltorio ESM con las mismas exportaciones (A2). Check: `node tests/runs…: 0 s
- Trasladar `tools/observe/process.mjs` a `observability/observe/process.mjs` y dejar envoltorio ESM con las mismas exportaciones (A3). Check: `node tests/runs-r…: 0 s
- Trasladar `tools/usage/jsonl.mjs` a `observability/usage/jsonl.mjs` y dejar envoltorio ESM con las mismas exportaciones (A4). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/claude.mjs` a `observability/usage/claude.mjs` y dejar envoltorio ESM con las mismas exportaciones (A5). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/report.mjs` a `observability/usage/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A6). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/rates.mjs` a `observability/usage/rates.mjs` y dejar envoltorio ESM con las mismas exportaciones (A7). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/codex.mjs` a `observability/usage/codex.mjs` y dejar envoltorio ESM con las mismas exportaciones (A8). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/pi.mjs` a `observability/usage/pi.mjs` y dejar envoltorio ESM con las mismas exportaciones (A9). Check: `node tests/usage/run.mjs`; se e…: 0 s
- Trasladar `tools/progress/eventos.mjs` a `observability/progress/eventos.mjs` y dejar envoltorio ESM con las mismas exportaciones (A10). Check: `node tests/pro…: 0 s
- Trasladar `tools/progress/estado.mjs` a `observability/progress/estado.mjs` y dejar envoltorio ESM con las mismas exportaciones (A11). Check: `node tests/progr…: 0 s
- Trasladar `tools/progress/lector-codex.mjs` a `observability/progress/lector-codex.mjs` y dejar envoltorio ESM con las mismas exportaciones (A12). Check: `node…: 0 s
- Trasladar `tools/progress/lector-pi.mjs` a `observability/progress/lector-pi.mjs` y dejar envoltorio ESM con las mismas exportaciones (A13). Check: `node tests…: 0 s
- Trasladar `tools/progress/captura.mjs` a `observability/progress/captura.mjs` y dejar envoltorio ESM con las mismas exportaciones (A14). Check: `node tests/pro…: 0 s
- Trasladar `tools/progress/resumen.mjs` a `observability/progress/resumen.mjs` y dejar envoltorio ESM con las mismas exportaciones (A15). Check: `node tests/pro…: 0 s
- Trasladar `tools/run/informe.mjs` a `observability/runs-report/informe.mjs` y dejar envoltorio ESM con las mismas exportaciones (A16). Check: `node tests/runs-…: 0 s
- Trasladar `scripts/observe.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A17). Check: `node tests/runs-report/run.mjs…: 0 s
- Actualizar `tools/verify/docker-observer.sh` para copiar y mutar la implementación real, preservando la prueba negativa (A17). Check: `rg -n "observability" to…: 0 s
- Trasladar `scripts/usage.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A18). Check: `node tests/usage/run.mjs`; se es…: 0 s
- Trasladar `scripts/runs-report.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A19). Check: `node tests/runs-report/run…: 0 s
- Trasladar `scripts/progress-watch.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A20). Check: `node tests/progress/run…: 0 s
- Trasladar `tools/observe/report.mjs` a `observability/observe/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A1). Check: `node tests/runs-rep…: 360 s
- Trasladar `tools/observe/diagnose.mjs` a `observability/observe/diagnose.mjs` y dejar envoltorio ESM con las mismas exportaciones (A2). Check: `node tests/runs…: 0 s
- Trasladar `tools/observe/process.mjs` a `observability/observe/process.mjs` y dejar envoltorio ESM con las mismas exportaciones (A3). Check: `node tests/runs-r…: 0 s
- Trasladar `tools/usage/jsonl.mjs` a `observability/usage/jsonl.mjs` y dejar envoltorio ESM con las mismas exportaciones (A4). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/claude.mjs` a `observability/usage/claude.mjs` y dejar envoltorio ESM con las mismas exportaciones (A5). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/report.mjs` a `observability/usage/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A6). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/rates.mjs` a `observability/usage/rates.mjs` y dejar envoltorio ESM con las mismas exportaciones (A7). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/codex.mjs` a `observability/usage/codex.mjs` y dejar envoltorio ESM con las mismas exportaciones (A8). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/pi.mjs` a `observability/usage/pi.mjs` y dejar envoltorio ESM con las mismas exportaciones (A9). Check: `node tests/usage/run.mjs`; se e…: 0 s
- Trasladar `tools/progress/eventos.mjs` a `observability/progress/eventos.mjs` y dejar envoltorio ESM con las mismas exportaciones (A10). Check: `node tests/pro…: 0 s
- Trasladar `tools/progress/estado.mjs` a `observability/progress/estado.mjs` y dejar envoltorio ESM con las mismas exportaciones (A11). Check: `node tests/progr…: 0 s
- Trasladar `tools/progress/lector-codex.mjs` a `observability/progress/lector-codex.mjs` y dejar envoltorio ESM con las mismas exportaciones (A12). Check: `node…: 0 s
- Trasladar `tools/progress/lector-pi.mjs` a `observability/progress/lector-pi.mjs` y dejar envoltorio ESM con las mismas exportaciones (A13). Check: `node tests…: 0 s
- Trasladar `tools/progress/captura.mjs` a `observability/progress/captura.mjs` y dejar envoltorio ESM con las mismas exportaciones (A14). Check: `node tests/pro…: 0 s
- Trasladar `tools/progress/resumen.mjs` a `observability/progress/resumen.mjs` y dejar envoltorio ESM con las mismas exportaciones (A15). Check: `node tests/pro…: 0 s
- Trasladar `tools/run/informe.mjs` a `observability/runs-report/informe.mjs` y dejar envoltorio ESM con las mismas exportaciones (A16). Check: `node tests/runs-…: 0 s
- Trasladar `scripts/observe.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A17). Check: `node tests/runs-report/run.mjs…: 0 s
- Actualizar `tools/verify/docker-observer.sh` para copiar y mutar la implementación real, preservando la prueba negativa (A17). Check: `rg -n "observability" to…: 0 s
- Trasladar `scripts/usage.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A18). Check: `node tests/usage/run.mjs`; se es…: 0 s
- Trasladar `scripts/runs-report.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A19). Check: `node tests/runs-report/run…: 0 s
- Trasladar `scripts/progress-watch.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A20). Check: `node tests/progress/run…: 0 s
- Añadir `ruta: "completa"` a todos los registros, incluso terminaciones y escalera (A21). Check: `node tests/kit-run/run.mjs`; se espera exit 0.: 0 s
- Crear CLI `node observability/registrar-ruta.mjs --archivo <runs.jsonl> --tipo <texto> --resultado <exito|fallo> --duracion-ms <entero>`; validar antes de escr…: 0 s
- Extender validación y formato sin alterar agregados previos; excluir faltantes de mediana y no mezclar intentos con tareas como tasa de fallo comparable (A22).…: 120 s
- Documentar el comando y límites de interpretación en `docs/como-funciona.md` (A22). Check: `rg -n 'registrar-ruta|sin especificar' docs`; encontrar ambos.: 0 s
- Trasladar `tools/observe/diagnose.mjs` a `observability/observe/diagnose.mjs` y dejar envoltorio ESM con las mismas exportaciones (A2). Check: `node tests/runs…: 467 s
- Trasladar `tools/observe/process.mjs` a `observability/observe/process.mjs` y dejar envoltorio ESM con las mismas exportaciones (A3). Check: `node tests/runs-r…: 0 s
- Trasladar `tools/usage/jsonl.mjs` a `observability/usage/jsonl.mjs` y dejar envoltorio ESM con las mismas exportaciones (A4). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/claude.mjs` a `observability/usage/claude.mjs` y dejar envoltorio ESM con las mismas exportaciones (A5). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/report.mjs` a `observability/usage/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A6). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/rates.mjs` a `observability/usage/rates.mjs` y dejar envoltorio ESM con las mismas exportaciones (A7). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/codex.mjs` a `observability/usage/codex.mjs` y dejar envoltorio ESM con las mismas exportaciones (A8). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/pi.mjs` a `observability/usage/pi.mjs` y dejar envoltorio ESM con las mismas exportaciones (A9). Check: `node tests/usage/run.mjs`; se e…: 0 s
- Trasladar `tools/progress/eventos.mjs` a `observability/progress/eventos.mjs` y dejar envoltorio ESM con las mismas exportaciones (A10). Check: `node tests/pro…: 0 s
- Trasladar `tools/progress/estado.mjs` a `observability/progress/estado.mjs` y dejar envoltorio ESM con las mismas exportaciones (A11). Check: `node tests/progr…: 0 s
- Trasladar `tools/progress/lector-codex.mjs` a `observability/progress/lector-codex.mjs` y dejar envoltorio ESM con las mismas exportaciones (A12). Check: `node…: 0 s
- Trasladar `tools/progress/lector-pi.mjs` a `observability/progress/lector-pi.mjs` y dejar envoltorio ESM con las mismas exportaciones (A13). Check: `node tests…: 0 s
- Trasladar `tools/progress/captura.mjs` a `observability/progress/captura.mjs` y dejar envoltorio ESM con las mismas exportaciones (A14). Check: `node tests/pro…: 0 s
- Trasladar `tools/progress/resumen.mjs` a `observability/progress/resumen.mjs` y dejar envoltorio ESM con las mismas exportaciones (A15). Check: `node tests/pro…: 0 s
- Trasladar `tools/run/informe.mjs` a `observability/runs-report/informe.mjs` y dejar envoltorio ESM con las mismas exportaciones (A16). Check: `node tests/runs-…: 0 s
- Trasladar `scripts/observe.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A17). Check: `node tests/runs-report/run.mjs…: 0 s
- Actualizar `tools/verify/docker-observer.sh` para copiar y mutar la implementación real, preservando la prueba negativa (A17). Check: `rg -n "observability" to…: 0 s
- Trasladar `scripts/usage.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A18). Check: `node tests/usage/run.mjs`; se es…: 0 s
- Trasladar `scripts/runs-report.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A19). Check: `node tests/runs-report/run…: 0 s
- Trasladar `scripts/progress-watch.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A20). Check: `node tests/progress/run…: 0 s
- Añadir `ruta: "completa"` a todos los registros, incluso terminaciones y escalera (A21). Check: `node tests/kit-run/run.mjs`; se espera exit 0.: 0 s
- Crear CLI `node observability/registrar-ruta.mjs --archivo <runs.jsonl> --tipo <texto> --resultado <exito|fallo> --duracion-ms <entero>`; validar antes de escr…: 0 s
- Extender validación y formato sin alterar agregados previos; excluir faltantes de mediana y no mezclar intentos con tareas como tasa de fallo comparable (A22).…: 0 s
- Documentar el comando y límites de interpretación en `docs/como-funciona.md` (A22). Check: `rg -n 'registrar-ruta|sin especificar' docs`; encontrar ambos.: 0 s
- Trasladar `tools/observe/report.mjs` a `observability/observe/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A1). Check: `node tests/runs-rep…: 418 s
- Trasladar `tools/observe/diagnose.mjs` a `observability/observe/diagnose.mjs` y dejar envoltorio ESM con las mismas exportaciones (A2). Check: `node tests/runs…: 0 s
- Trasladar `tools/observe/process.mjs` a `observability/observe/process.mjs` y dejar envoltorio ESM con las mismas exportaciones (A3). Check: `node tests/runs-r…: 0 s
- Trasladar `tools/usage/jsonl.mjs` a `observability/usage/jsonl.mjs` y dejar envoltorio ESM con las mismas exportaciones (A4). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/claude.mjs` a `observability/usage/claude.mjs` y dejar envoltorio ESM con las mismas exportaciones (A5). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/report.mjs` a `observability/usage/report.mjs` y dejar envoltorio ESM con las mismas exportaciones (A6). Check: `node tests/usage/run.mj…: 0 s
- Trasladar `tools/usage/rates.mjs` a `observability/usage/rates.mjs` y dejar envoltorio ESM con las mismas exportaciones (A7). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/codex.mjs` a `observability/usage/codex.mjs` y dejar envoltorio ESM con las mismas exportaciones (A8). Check: `node tests/usage/run.mjs`…: 0 s
- Trasladar `tools/usage/pi.mjs` a `observability/usage/pi.mjs` y dejar envoltorio ESM con las mismas exportaciones (A9). Check: `node tests/usage/run.mjs`; se e…: 0 s
- Trasladar `tools/progress/eventos.mjs` a `observability/progress/eventos.mjs` y dejar envoltorio ESM con las mismas exportaciones (A10). Check: `node tests/pro…: 0 s
- Trasladar `tools/progress/estado.mjs` a `observability/progress/estado.mjs` y dejar envoltorio ESM con las mismas exportaciones (A11). Check: `node tests/progr…: 0 s
- Trasladar `tools/progress/lector-codex.mjs` a `observability/progress/lector-codex.mjs` y dejar envoltorio ESM con las mismas exportaciones (A12). Check: `node…: 0 s
- Trasladar `tools/progress/lector-pi.mjs` a `observability/progress/lector-pi.mjs` y dejar envoltorio ESM con las mismas exportaciones (A13). Check: `node tests…: 0 s
- Trasladar `tools/progress/captura.mjs` a `observability/progress/captura.mjs` y dejar envoltorio ESM con las mismas exportaciones (A14). Check: `node tests/pro…: 0 s
- Trasladar `tools/progress/resumen.mjs` a `observability/progress/resumen.mjs` y dejar envoltorio ESM con las mismas exportaciones (A15). Check: `node tests/pro…: 0 s
- Trasladar `tools/run/informe.mjs` a `observability/runs-report/informe.mjs` y dejar envoltorio ESM con las mismas exportaciones (A16). Check: `node tests/runs-…: 0 s
- Trasladar `scripts/observe.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A17). Check: `node tests/runs-report/run.mjs…: 0 s
- Actualizar `tools/verify/docker-observer.sh` para copiar y mutar la implementación real, preservando la prueba negativa (A17). Check: `rg -n "observability" to…: 0 s
- Trasladar `scripts/usage.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A18). Check: `node tests/usage/run.mjs`; se es…: 0 s
- Trasladar `scripts/runs-report.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A19). Check: `node tests/runs-report/run…: 0 s
- Trasladar `scripts/progress-watch.mjs` y dejar envoltorio compatible con ejecución y exports; conservar rutas y procesos (A20). Check: `node tests/progress/run…: 0 s
- Añadir `ruta: "completa"` a todos los registros, incluso terminaciones y escalera (A21). Check: `node tests/kit-run/run.mjs`; se espera exit 0.: 0 s
- Crear CLI `node observability/registrar-ruta.mjs --archivo <runs.jsonl> --tipo <texto> --resultado <exito|fallo> --duracion-ms <entero>`; validar antes de escr…: 0 s
- Extender validación y formato sin alterar agregados previos; excluir faltantes de mediana y no mezclar intentos con tareas como tasa de fallo comparable (A22).…: 0 s
- Documentar el comando y límites de interpretación en `docs/como-funciona.md` (A22). Check: `rg -n 'registrar-ruta|sin especificar' docs`; encontrar ambos.: 0 s
- Corregir `evals/builder/lib/variante.mjs` para incluir `observability/` en la copia, preservando filtros y aislamiento (A23). Check: `node --test tests/evals-b…: 60 s

## Dónde esperó
- const r = await tools.write_stdin({session_id:93156,chars:"",yield_time_ms:1800000,max_output_tokens:[redactado] text(r.output);
: 81 s
- const r = await tools.write_stdin({session_id:45825,chars:"",yield_time_ms:1800000,max_output_tokens:[redactado] text(r.output);
: 80 s
- const r = await tools.write_stdin({session_id:99537,chars:"",yield_time_ms:1800000,max_output_tokens:[redactado] text(r.output);
: 133 s
- const r = await tools.exec_command({cmd:"./verify","workdir":"/home/franco/Codes/flucastr/Flucastr.AI","yield_time_ms":30000,"max_output_tokens":3000});
text(JSON.stringify(r));
: 30 s
- const r = await tools.write_stdin({session_id:22256,chars:"",yield_time_ms:30000,max_output_tokens:[redactado]
text(JSON.stringify(r));
: 30 s
- const r = await tools.write_stdin({session_id:22256,chars:"",yield_time_ms:30000,max_output_tokens:[redactado]
text(JSON.stringify(r));
: 30 s
- const r = await tools.write_stdin({session_id:22256,chars:"",yield_time_ms:30000,max_output_tokens:[redactado]
text(JSON.stringify(r));
: 30 s
- const r = await tools.exec_command({cmd:"./verify",workdir:"/home/franco/Codes/flucastr/Flucastr.AI",yield_time_ms:30000,max_output_tokens:[redactado] text(JSON.stringify(r))
: 30 s
- const r = await tools.write_stdin({session_id:34685,chars:"",yield_time_ms:1800000,max_output_tokens:[redactado] text(JSON.stringify(r))
: 161 s
- const r = await tools.write_stdin({session_id:13821,chars:"",yield_time_ms:60000,max_output_tokens:[redactado] text(JSON.stringify(r));
: 60 s
- const r = await tools.write_stdin({session_id:13821,chars:"",yield_time_ms:60000,max_output_tokens:[redactado] text(JSON.stringify(r));
: 60 s
- const r = await tools.write_stdin({session_id:13821,chars:"",yield_time_ms:60000,max_output_tokens:[redactado] text(JSON.stringify(r));
: 60 s

## Dónde reintentó
- const r = await tools.exec_command({cmd:"node --input-type=module -e 'await import(\"./tests/observability/compat.test.mjs\")' ",workdir:"/home/franco/Codes/flucastr/Flucastr.AI",yield_time_ms:10000,… ×2
- const r = await tools.write_stdin({session_id:22256,chars:"",yield_time_ms:30000,max_output_tokens:[redactado]
text(JSON.stringify(r));
 ×4
- const r = await tools.write_stdin({session_id:13821,chars:"",yield_time_ms:60000,max_output_tokens:[redactado] text(JSON.stringify(r));
 ×4

## Falta
- (ninguno)
