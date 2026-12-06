# Investigación: cierre real de kit-run

## Criterios históricos y evidencia

| Criterio | Evidencia | Conclusión |
|---|---|---|
| A1 ciclo | `changes/kit-run/plan.md` registra ciclo simulado en el tramo 1; `tests/kit-run/run.mjs` mantiene un arnés con ejecutables falsos; `./verify --sin-cache` de limpieza pasó 40 pasos. | Cobertura simulada vigente; no extrapolar a todos los CLIs reales. |
| A2 relanzamientos | El plan original y `tests/kit-run/run.mjs` contienen casos de fallo y relanzamiento. | Cobertura simulada, con el contrato actual evolucionado; no comparar literalmente sin revisar límites y excepciones actuales. |
| A3 revisión de solo lectura | El arnés simula revisor; `tools/run/commands.mjs` establece sandbox Codex, modo plan Claude y herramientas de lectura Pi. | Comprobaciones de configuración/simulación; no demuestra aislamiento efectivo de todas las herramientas reales. |
| A4 piloto de coste | `docs/evaluaciones/costos.md:97`: Codex real, dos revisiones y dos corridas; 2,6292/0,3966 ≈6,6, umbral <3. | Falló en esa muestra; no hay evidencia aquí de una repetición comparable con implementación y modelos actuales. No se debe marcar cumplido. |
| A5 salida inválida | Arnés con respuesta inválida documentado en el plan histórico y suite vigente. | Cobertura simulada. |

## Qué ocurrió después

`changes/done/R06b-lanzador/plan.md` implementó el lanzamiento para Claude y Pi, con pruebas de ejecutables falsos (`tests/kit-run/lanzador.test.mjs`). Su nota dice que no probó Claude ni Pi reales y deja A6 manual. `docs/kit-run.md` mantiene la prueba real pendiente. Los subagentes Pi usados en la limpieza son un flujo distinto de `kit run --herramienta pi` y no satisfacen esa evidencia.

`changes/done/revisor-configurable/plan.md` permite configurar el revisor; esto podría afectar costes, pero no demuestra que la razón actual sea <3 ni la calidad de revisión. El plan histórico fijaba extender a Claude/Pi solo tras pasar A4; eso se hizo después mediante R06b. Se debe documentar la evolución sin reescribir esa condición como cumplida.

`tools/verify/pasos.mjs` usa la ruta exacta `changes/kit-run/runs.jsonl`; mover la carpeta haría que `informe` muestre cero registros si no se adapta. `scripts/kit-status.mjs` puede identificar este `approved` como plan activo. El plan y sus cuatro registros se conservan intactos.

## Propuesta técnica, pendiente de decisión

1. Determinar si el objetivo actual incluye eficiencia <3, con qué definición de créditos y condiciones; la comparación histórica es de un solo cambio documental y no prueba el valor actual. No prometer que un piloto por sí solo logrará el umbral.
2. Definir una medición real autorizada con un cambio representativo, herramientas, modelos, presupuesto, muestra y criterio de parada. Conservar un fallo como fallo; ningún modelo ni cuota se ejecutó en esta investigación.
3. Definir si se requieren sesiones reales separadas de `kit run --herramienta claude` y `--herramienta pi`; las simulaciones y subagentes no sustituyen esos recorridos. Indicar cómo se observan revisión, permisos, resultado, efectos y coste.
4. Comparar lo observado con criterios actuales y originales; corregir defectos reales con pruebas, sin debilitar aceptación. No cambiar estado ni archivar hasta que la persona decida con evidencias.
5. Para archivar, preservar las cuatro líneas y actualizar el consumidor de `tools/verify/pasos.mjs` con pruebas; no dejar el informe contando cero por una ruta ausente.

Ningún cambio a `changes/kit-run/` o a la ejecución real ha sido autorizado en esta investigación.
