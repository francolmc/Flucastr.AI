---
status: done
format: 2
branch: fix/h00j-casillas
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: bde45d3680648d19
---
# H00j — Continuación: delimitar TODO

## Goal
Corregir los dos defectos encontrados en el árbol actual, sin descartar el trabajo anterior ni ampliar el alcance.

## Exploration
Superficie: Cambia `runtime/kit-close.mjs` y `tools/run/puerta.mjs`; Puede cambiar pruebas y documentación autorizadas en Scope; No tocar contratos, plantilla ni Coverage. El segundo intento dejó cambios en `runtime/kit-close.mjs`, `tools/run/puerta.mjs`, `tests/kit-close/run.mjs`, `tests/kit-run/run.mjs` y las tres descripciones autorizadas. `runtime/kit-close.mjs` solo invoca el marcado con `--segment` y marca todas las casillas dentro del segmento, sin delimitar TODO. La plantilla `templates/plan.md` muestra `TODO:` seguido de pasos, dentro de `## Steps` y del encabezado de tramo cuando existe. Mantener la propagación de `--segment` y las garantías existentes. Un solo repositorio; partir del diff actual.

## Decisions already taken
- D-01, D-02, D-03, D-04
- Executor: builder Pi por solicitud explícita; requisitos, contexto y comprobaciones disponibles; sin secretos ni despliegue.

## Scope
Solo `runtime/kit-close.mjs`, `tools/run/puerta.mjs`, `tests/kit-close/run.mjs`, `tests/kit-run/run.mjs`; y exclusivamente las descripciones autorizadas de kit-close en `README.md`, `docs/como-funciona.md`, y la entrada de `tests/kit-close/run.mjs` en `tests/README.md`. Registros en `changes/h00j-casillas/plan.md`. No tocar `core/contracts/`, `templates/plan.md`, Coverage, agentes ni skills. Conservar pruebas existentes sin debilitar. No introducir un tercer archivo de código; si es necesario devolver blocked reason DESIGN nombrándolo. Si otra frase literal o documento contradice el cambio, detenerse y reportar sin modificarlo.

## Verification
`./verify` completo, sin `--cambios` — termina en VERIFY OK (≈10 min, depende del entorno).

## Steps
### Segment 1 — Story: marcar únicamente pasos TODO
Files: `runtime/kit-close.mjs`, `tools/run/puerta.mjs`, `tests/kit-close/run.mjs`, `tests/kit-run/run.mjs`, `README.md`, `docs/como-funciona.md`, `tests/README.md`.
WHEN close recibe DONE THEN marca únicamente los pasos TODO del alcance correspondiente (A1, A2) y los demás resultados nunca escriben (A3).
Acceptance:
- A1: plan sin tramos, DONE sin `--segment` marca todos sus pasos TODO; plan con tramos sin `--segment` conserva SHA-256 y avisa en una línea; check `node --test --test-name-pattern='A1 continuación' tests/kit-close/run.mjs`; expect exit 0 y pruebas ejecutadas.
- A2: plan con casillas en Acceptance y decisiones y pasos TODO en dos tramos; DONE tramo 1 cambia solo líneas TODO de ese tramo, comparación línea a línea; check `node --test --test-name-pattern='A2 continuación' tests/kit-close/run.mjs`; expect exit 0 y pruebas ejecutadas.
- A3: se conservan pruebas SHA-256 de PAUSED, INVALIDO e INTERRUMPIDO sin escritura; check `node --test tests/kit-close/run.mjs`; expect exit 0.
- A4: verificación completa; check `./verify`; expect VERIFY OK (≈10 min).
TODO:
- [ ] Añadir pruebas A1 y A2 separadas en `tests/kit-close/run.mjs` con fixtures reales `TODO:`; Check: `node --test tests/kit-close/run.mjs`; expect detectar defectos antes de corregir. (A1, A2)
- [ ] Corregir selección y delimitación de TODO en `runtime/kit-close.mjs`: desde `TODO:` hasta el siguiente encabezado del mismo nivel o superior o etiqueta de otra sección; nunca Acceptance, decisiones, Notes u otra sección; Check: `node --test tests/kit-close/run.mjs`; expect exit 0. (A1, A2, A3)
- [ ] Corregir solo las descripciones documentales autorizadas si es necesario para reflejar ambos casos; Check: `git diff -- README.md docs/como-funciona.md tests/README.md`; expect únicamente descripciones autorizadas. (A1, A2)
- [ ] Ejecutar A1 y A2 por separado y registrar comandos, resultado y cantidad de pruebas en Evidence del plan; Check: `node --test --test-name-pattern='A1 continuación' tests/kit-close/run.mjs && node --test --test-name-pattern='A2 continuación' tests/kit-close/run.mjs`; expect exit 0 con pruebas ejecutadas para cada uno. (A1, A2)
- [ ] Verificar `tests/kit-close/run.mjs` y el sistema completo; Check: `node --test tests/kit-close/run.mjs && ./verify`; expect exit 0 y VERIFY OK (≈10 min). (A3, A4)
Segment verification: `node --test tests/kit-close/run.mjs && ./verify` — level 3; exit 0 y VERIFY OK; cubre A1, A2, A3, A4.

## Evidence
- Revisión posterior al parche: `node --test tests/kit-close/run.mjs` — 48 pruebas pasaron, incluidas A1, A2 y protección SHA-256 de resultados no DONE.
- Revisión posterior al commit: `./verify` — VERIFY OK; 2 pasos ejecutados y 38 reutilizados; Fingerprint: e3b0c44298fc.
- A1: `node --test --test-name-pattern='A1 continuación' tests/kit-close/run.mjs` — exit 0; 1 prueba pasada, 0 fallidas.
- A2: `node --test --test-name-pattern='A2 continuación' tests/kit-close/run.mjs` — exit 0; 1 prueba pasada, 0 fallidas.
- A3: `node --test tests/kit-close/run.mjs` — exit 0; 48 pruebas pasadas, 0 fallidas.
- A4: `./verify` (como parte de `node --test tests/kit-close/run.mjs && ./verify`) — VERIFY OK; `Fingerprint: ea14811381cc`.

## Notes
Devuelto: defecto — tramo 1 — `runtime/kit-close.mjs:81-105` no delimita TODO; marca cualquier casilla en Acceptance y Decisions dentro del tramo. A2 usa `- A1: [ ]`, no `- [ ]` en Acceptance, y ubica Decisions fuera del tramo; no detecta el defecto. Clasificación: tarea.
Continuación desde el diff de los dos intentos anteriores; no reiniciar desde cero. Documentos autorizados únicamente: descripciones de kit-close en `README.md`, `docs/como-funciona.md` y la entrada de `tests/kit-close/run.mjs` en `tests/README.md`. Ajuste de prueba existente: conteo de pendientes invoca PAUSED para no activar el nuevo auto-marcado de plan sin tramos. Resultados A1/A2 reportados por separado en Evidence y en el retorno.
