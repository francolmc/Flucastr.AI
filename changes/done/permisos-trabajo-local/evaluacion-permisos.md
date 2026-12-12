# Evaluación de permisos: casos controlados

## Resultados observados
- Claude: el evaluador local `evaluar` de `guardrails/hook-decidir.mjs` devolvió `normal` para `ls`, `git status`, `./verify`, `VAR=1 ./verify`, una búsqueda `rg` literal y `node --test tests/*.mjs`; devolvió `ask` para `git $(printf status)`. `normal` deja la decisión a Claude, no demuestra ausencia de aviso ni evalúa `comandoSeguro` del hook completo. Los ensayos existentes `tests/permissions-contract/hook.test.mjs` cubren el hook completo en proyectos ficticios.
- Codex CLI 0.173.0: se generó un archivo temporal con `node scripts/resolver.mjs fijar-deny codex` y se evaluaron comandos con `codex execpolicy check`: `ls` obtuvo `allow`; `git commit`, `forbidden`; `git status`, `./verify` y `npm test` no obtuvieron una decisión de regla. Una ausencia de decisión no demuestra que aparezca una solicitud en sesión.
- Pi 1.9.1: este agente ejecutó comandos locales concretos con `functions.bash` sin un aviso visible en la sesión. No representa todas las instalaciones, extensiones ni comandos de Pi. El lanzador del kit no instala controles de permisos; otras extensiones pueden hacerlo.
- Línea base del conjunto de permisos: 74 pruebas aprobadas antes de los tramos; `./verify` pasó tras los tramos 1 y 2. CLI presentes: Claude Code 2.1.341, Codex 0.173.0, Pi 1.9.1.

## Límites
No se usaron credenciales ni sesiones con proveedores externos en estas comprobaciones. No se conoce todavía el origen de los avisos reales de la persona. `execpolicy check` no reproduce la política interactiva ni el sandbox; el evaluador aislado no reproduce la precedencia de Claude ni sus ajustes efectivos. No se puede asegurar una reducción de avisos basada en estos casos.

## Alternativas
1. Autorizar prefijos genéricos o desactivar confirmaciones: menor fricción, pero riesgo de ejecutar otros argumentos o scripts; descartado por D-01 y por el contrato existente.
2. Crear una matriz de diagnóstico reproducible y acotada en proyectos ficticios para las tres capas, mostrando qué está comprobado y qué no, sin tocar ajustes personales. Beneficio: evidencia y regresión; costo: mantenimiento y aún no elimina avisos de plataforma.
3. Esperar casos reales o ejecutar sesiones aisladas con autenticación y configuración controlada: puede identificar solicitudes reales; requiere condiciones y acceso que no se han establecido. No asumir que execpolicy o una prueba simulada son equivalentes.

Recomendación: matriz acotada primero, y después una corrección únicamente si un caso reproduce una solicitud evitable sin debilitar protecciones. Mantener el requisito de reducción como pendiente.
