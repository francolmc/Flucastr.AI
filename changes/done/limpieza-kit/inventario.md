# Inventario de limpieza — 2026-12-06

## Límites
Revisión estática focalizada; no se leyó `old/v1/registro/`, ni se borró o movió nada. No demuestra ausencia de consumidores externos. La verificación completa del árbol actual pasó en el tramo 3 (Fingerprint 325373da261c).

## Planes fuera de done

| Ruta | Evidencia | Recomendación provisional |
|---|---|---|
| `changes/prueba-informe/` | `status: done`; pasos marcados, evidencia histórica; notas dejan pendiente ensayo de consulta espontánea. Una ruta versionada. | Candidato a archivo, conservar nota pendiente; antes inventariar enlaces incluidos los históricos y decidir si el ensayo merece seguimiento. |
| `changes/h01a-registrar-corridas/` | `status: done`; Coverage todo `done`, evidencia y fingerprints; dos rutas versionadas. | Candidato a archivo tras comprobar referencias y cierre; no asumir que `done` por sí solo autoriza mover. |
| `changes/kit-run/` | `status: approved`, tramo 2; piloto A4 no cumplió umbral y tramo 3 condicionado; código actual soporta tres herramientas (`tools/run/commands.mjs`). `tools/verify/pasos.mjs` lee expresamente `changes/kit-run/runs.jsonl`. | No mover ni reanudar automáticamente. Conciliar condición histórica, implementación posterior y consumo del registro con la persona. |
| `changes/verificacion-general/` | `status: draft`; referencias de rutas antiguas y requisito obligatorio `Comprobación rápida` que no coincide necesariamente con contrato actual. | Conservar como borrador histórico; reevaluar necesidad y diseño antes de aprobar o retirar. |
| `changes/cola-docker/` | `status: draft`; justificación dice hipótesis no demostrada; ruta de skill antigua. | Conservar; decidir tras reproducir el problema, no imponer candado basándose solo en correlación. |

`changes/done/` tiene 830 archivos versionados; 154 planes, no necesariamente 154 cambios completos. `old/` tiene 524 archivos versionados; `du -sh old` informó 51 MB locales incluyendo archivos no necesariamente versionados. Mantener `old/` hasta decisión explícita según instrucciones del proyecto.

## Referencias de los dos candidatos

Búsqueda literal por nombre en `changes/`, `docs/`, `core/`, `tests/`, `tools/`, `scripts/`, `README.md`, `AGENTS.md`, `TODO.md` y `friction.md`, excluyendo este inventario y sin entrar en `old/`; no cubre referencias externas, nombres indirectos ni rutas en archivos ignorados.

- `prueba-informe`: `docs/implementacion.md:301` lo lista expresamente como terminado sin archivar y debe actualizarse si se mueve. `changes/done/informe-avance/plan.md`, `changes/done/estandarizar-ingles/plan.md` y `changes/done/estructura-repo/exploracion.md` contienen menciones históricas, no enlaces Markdown detectados; conservar su texto histórico. Su propio plan contiene rutas de la época. Destino `changes/done/prueba-informe/` libre; un archivo versionado. Pendiente histórico: no se observó una consulta espontánea durante la ejecución.
- `h01a-registrar-corridas`: la búsqueda encontró solo su propio `plan.md` y `runs.jsonl`; no es prueba de ausencia de consumidores externos. Destino `changes/done/h01a-registrar-corridas/` libre; dos archivos versionados. Conservar juntos plan y registro, sin reescribir evidencia ni `status`.
- Tras autorización de la persona, el planner movió ambas carpetas a `changes/done/`; los SHA-256 de los tres archivos son idénticos antes y después (evidencia D-04 en el plan). Queda pendiente el ajuste de documentación vigente; la nota del ensayo sigue en el plan archivado.

## Conciliación de kit-run

- `changes/kit-run/plan.md` sigue `approved`, tramo 2; su evidencia dice que el piloto A4 no cumplió (razón 6,6 frente al umbral 3), confirmado en `docs/evaluaciones/costos.md:97`; tramo 3 tiene tres pasos sin completar. Esto no autoriza marcarlo `done` ni presumir que el objetivo histórico se cumplió.
- `tools/run/commands.mjs` ya construye comandos para Codex, Claude y Pi, y `docs/kit-run.md` documenta esas opciones. Eso demuestra implementación posterior, no que el piloto histórico, sus pruebas reales o las condiciones originales se hayan cumplido.
- `changes/kit-run/runs.jsonl` contiene cuatro líneas; `tools/verify/pasos.mjs:223` lo lee por ruta exacta en `informe`. Mover la carpeta sin adaptar ese consumidor haría que el informe cuente cero, aunque el historial siga existiendo.
- `scripts/kit-status.mjs` selecciona automáticamente planes `approved` o `in progress`; el estado histórico `approved` puede hacer que este plan aparezca activo. Recomendación: con autorización explícita, pasar solo su status a `partial`, preservar tramo, casillas, evidencia y archivos en su ubicación, y anotar por qué; no ejecutar ni archivar el plan. El objetivo histórico pendiente y la posible retirada futura del consumidor requieren otra decisión.

## Compatibilidad y estructura

- `scripts/kit` delega en `scripts/kit.mjs`; `scripts/kit-check.mjs` importa la implementación de `runtime/`. Otros scripts de 3–5 líneas son candidatos a envoltorio, pero no todos los `kit-*.mjs` lo son: `kit-status.mjs` tiene 216 líneas y `kit-verificado.mjs` 168.
- Las rutas antiguas son interfaz real: `tests/kit/kit.test.mjs` compara rutas antiguas con entrada única; `tests/kit/instalacion.test.mjs` las prueba instaladas. `tools/install/kit-run-launcher.sh` genera un lanzador que llama `scripts/kit-run.mjs`; `docs/kit-run.md` y otras guías lo documentan. Retirarlas rompería consumidores salvo migración coordinada; no se conocen consumidores externos.
- El mapa `docs/decisions/estructura-objetivo.md` es un documento de objetivo y declara faltantes varias carpetas que hoy existen; `README.md` ya advierte que describe destino propuesto. Antes de actualizarlo, decidir si se mantiene como foto histórica o se añade fecha y enlace a estado actual.
- `TODO.md` mezcla pendientes, hipótesis y datos históricos: por ejemplo describe como pendiente probar Pi en un plan de varios archivos, lo que requiere contrastar evidencia de sesiones, no inferirlo de este único cambio. `friction.md` conserva incidencias históricas sin clasificación de resolución. Recomendación: clasificar cada entrada con evidencia y fecha, sin borrar historia en bloque.

## Propuesta de tramos posteriores, sin autorización de ejecución
1. Inventario exhaustivo de referencias a los dos candidatos `done`, incluidos planes históricos y enlaces relativos; presentar migración de enlaces y destino de ensayo pendiente. Decisión humana antes de mover.
2. Conciliar `changes/kit-run/` y su registro de corridas; conservar ruta mientras `tools/verify/pasos.mjs` dependa de ella; decidir si el plan se cierra, se mantiene o se sustituye con trazabilidad.
3. Clasificar borradores, `TODO.md`, `friction.md` y mapa objetivo; separar histórico de vigente con evidencia. No cambiar el comportamiento del kit por hipótesis.
4. Elaborar mapa de consumidores internos y política de compatibilidad para envoltorios; sin retirada hasta decisión sobre consumidores externos y transición. No borrar `old/` en este trabajo.

## Riesgos y decisiones pendientes
- Archivar puede romper rutas de referencias o alterar informes; el conteo de búsquedas no cubre consumidores externos.
- `kit-run` tiene una condición histórica incumplida y desarrollo posterior: no equivale sin más a trabajo terminado.
- Los registros históricos contienen decisiones y pruebas; no convertir su contenido en instrucciones actuales ni reescribir hechos para aparentar cierre.
