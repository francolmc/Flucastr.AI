# Glosario

Términos del flujo de trabajo del kit. Para los estados y el registro terminal, véase también el [contrato de término](decisions/terminacion.md).

- **DONE**: en la definición solicitada para esta guía, el builder terminó y lo dice en una línea de `runs.jsonl`. Esto describe el resultado del trabajo; no garantiza que el sistema haya registrado universalmente esa línea. El contrato define un retorno `DONE` de una línea y la escritura de `terminacion` en el intento final, pero la captura puede depender del lanzador y no todo modo de ejecución verifica que el registro se haya escrito.
- **PAUSED**: el builder no puede continuar sin una decisión, una corrección de diseño, acceso o una verificación resuelta; devuelve el motivo, el trabajo completado y el siguiente paso para reanudar. No significa que el plan esté cerrado.
- **Puerta 1**: aprobación de la persona usuaria para iniciar la ejecución; solo después de su sí el plan pasa a `approved`.
- **Puerta 2**: revisión de la evidencia por la persona usuaria y su decisión sobre el cierre/commit; el agente no hace el commit.
- **Tramo**: segmento aprobado y acotado de un plan; agrupa una historia y sus pasos, criterios y comprobación. Se cierra para revisión cuando su comprobación pasa; no equivale a cerrar el plan completo.
- **Ruta corta**: vía para un cambio pequeño que no requiere plan; se ejecuta y se realiza solo su comprobación pertinente. No sustituye el plan cuando la tarea excede ese límite.
- **Ruta completa**: vía para un cambio que requiere plan, con criterios de aceptación y las dos puertas: aprobación antes de ejecutar (Puerta 1) y revisión de evidencia antes del cierre (Puerta 2). Véase [cómo funciona](como-funciona.md).
- **Mover con envoltorio**: trasladar la implementación a una ruta nueva, pero mantener la ruta anterior como adaptador que delega en la nueva y conserva la salida y los códigos de salida esperados. No se debe confundir el envoltorio con una segunda implementación.
- **Request**: la lista numerada de lo que pidió la persona usuaria, en sus palabras, un ítem por línea. En un plan con `cobertura: 1` es lo que `Coverage` debe cubrir completo (`core/skills/plan-change/references/cobertura.md`).
- **Coverage**: la tabla que enlaza cada ítem de Request con su estado (`in segment`, `done`, `pending` o `dropped`) y con el segmento o tramo donde se construye. La mantiene solo el planner, en su revisión; `kit-close` no cierra mientras haya filas `pending`.
