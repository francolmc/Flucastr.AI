# Decisions — R03-estado-en-json

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | Un solo tramo con más de 3 archivos de producto (excepción de tamaño) | Pedido por la persona: «1 tramo» | 2026-12-01 | active |
| D-02 | Esquema de `state.json`: `{version:1, tramos:{"<n>":{estado: pendiente\|en_curso\|hecho\|pausado\|devuelto, intentos, chequeos:{"A#": estado}, ultimo_motivo}}, next}` | Esquema fijo pedido; se deriva solo de `runs.jsonl` | 2026-12-01 | active |
| D-03 | «git diff de plan.md vacío» (A1) se mide entre antes y después del builder; `status:` y *Notes* los sigue escribiendo el harness; las casillas quedan sin marcar | Las casillas pueden quedar en la transición; el harness ya escribe `status` | 2026-12-01 | active |
| D-04 | Ampliar Scope a `tests/builder-contract.mjs`: sus aserciones de casillas y `notes.md` pasan a `state.json`/`handoff.md` | El builder devolvió PAUSED scope; la persona eligió ampliar | 2026-12-01 | active |
| D-05 | `kit-close` (`tools/check/cierre.mjs`) lee `state.json` en vez de contar casillas `[x]`; sin runs, conserva el conteo viejo | La persona eligió leer `state.json` | 2026-12-01 | active |
| D-06 | `revisarCierre` acepta `estado` (state.json o reconstruido); con él cuenta tramos del alcance no `hecho`, sin él cuenta casillas como antes | Cambio menor dentro de D-05; la CLI (`runtime/kit-close.mjs`) queda pendiente por scope | 2026-12-02 | active |
| D-07 | Ampliar Scope a `runtime/kit-close.mjs`: lee `state.json` (o lo reconstruye con `leerRuns` + `reconstruir`) y lo pasa a `revisarCierre` | El builder devolvió PAUSED scope; la persona eligió «solo kit-close» | 2026-12-01 | active |
| D-08 | Con `--resultado DONE`, `kit-close` excluye el último tramo del alcance (el que ese DONE cierra) y exige `hecho` en los anteriores; se ajusta la prueba D-05 «un tramo del alcance sin hecho» | La puerta corre antes de registrar el intento; la persona eligió esta opción | 2026-12-01 | active |
