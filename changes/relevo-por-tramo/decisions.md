# Decisions — relevo-por-tramo

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | Con builder de nivel `low`, cada tramo corre en una sesión nueva. | Pedido y aceptado por Franco; unidades acotadas. | 2026-12-07 | active |
| D-02 | `kit run` encadena los tramos si pasa la comprobación de cada uno; la revisión y el `verify` completo van al final. | Aceptado por Franco; hoy el relevo es manual. | 2026-12-07 | active |
| D-03 | La memoria del relevo es pequeña y la escribe el programa, no el modelo. | Aceptado por Franco; evita depender del modelo. | 2026-12-07 | active |
| D-04 | Una compactación indica que el tramo era grande; no se construye un reinicio de contexto. | Aceptado por Franco; 8 de 145 sesiones desde el 25-nov. | 2026-12-07 | active |
| D-05 | El planner explora hasta dejar claros alcance, tramos y tareas antes de pedir aprobación. | Pedido de Franco. | 2026-12-07 | active |
| D-06 | Orden de entrega: informe y relevo, encadenado, planner. | Franco eligió lo recomendado. | 2026-12-07 | active |
| D-07 | La primera entrega apunta a Codex con `kit run`. | Franco eligió lo recomendado. | 2026-12-07 | active |
| D-08 | El builder mantiene sus cuatro campos de retorno y el programa completa el informe del tramo. | Franco eligió lo recomendado. | 2026-12-07 | active |
| D-09 | Formato del relevo: `Criterios` como `id=estado` desde `puerta_a`; `Archivos` hasta 10 y luego `y N más`; `Siguiente` de una pausa es su motivo. | El plan fija el contenido, no el formato exacto; se elige el más corto que lo cubre. | 2026-12-07 | active |
| D-10 | La puerta de `kit run` evalúa solo hasta el tramo activo; `kit-close` a mano no cambia. | Aprobado por Franco; sin esto un tramo intermedio no puede pasar. | 2026-12-07 | active |
| D-12 | Con `encadenar: si`, un diff del revisor de más de 60000 caracteres lleva una nota de corte con los archivos cambiados; sin encadenar, el corte es el de siempre. | El revisor del tramo final ve el acumulado; sin aviso podría aprobar sin ver los archivos cortados. | 2026-12-07 | active |
| D-11 | Modo puerta tramo (`--modo-puerta-tramo`): el marcado de TODO del tramo N se mantiene; las casillas pendientes de tramos 1..N-1 bloquean aunque state.json los dé por hechos. | Detalle de D-10: el contrato exige que un tramo anterior sin marcar bloquee; kit-close a mano no usa el modo. | 2026-12-07 | active |
| D-13 | Con `encadenar: si`, si el sello cambió antes de lanzar el tramo N+1, la corrida queda `PAUSED` con `segment: N+1`, `status: partial` y sin builder; `--paso 3` no pasa a los tramos siguientes (vuelven a nivel normal y `paso` 0). | Contrato del encadenado (A5 y `--paso 3` por tramo); el tramo N+1 es el que no se lanzó, así que es el punto de reanudación. | 2026-12-07 | active |
| D-14 | `tramo-listo: 1` se lee solo del plan que lo declara en su frontmatter; un `tramo-N.md` no se revisa con la marca del plan vecino. | El contrato habla de «cada tramo» de `## Steps`; los `tramo-N.md` antiguos no tienen esa forma y el aviso sería falso. | 2026-12-07 | active |
| D-15 | `encadenar: si` anula el aviso «sin continuity» con o sin `tramo-listo`. | El encadenado no usa `continuity` (`kit run` lo rechaza combinado); el aviso sería falso también en planes sin la marca. | 2026-12-07 | active |
| D-16 | `Open questions:` cuenta como vacío con «ninguna», «none», «no» o «-». | Sin esa lista, una respuesta escrita como vacía avisaría sin motivo. | 2026-12-07 | active |
| D-17 | La sección `## Format 3` de la plantilla pasa a `references/ticket.md` («Plan side»); la plantilla queda en 3067 bytes con la marca y los campos de tramo. | La plantilla tiene un tope de 3072 bytes y la marca no cabe sin mover la sección. | 2026-12-07 | active |
