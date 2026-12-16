---
status: approved
format: 2
cobertura: 1
branch: fix/verify-aislamiento-5d
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: 835f2b6ad2e24d39
---
# Aislar la prueba 5d de verify

## Goal
Corregir el fallo de equivalencia de desinstalación y evitar que la prueba modifique el repositorio anfitrión.

## Request
1. revisar y corregir ./verify porque esta con errores en 5d: equivalencia simulacion.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1, A2, A3: reproducir, aislar 5d y verificar | in segment | segment 1 |

## Exploration
Un solo repositorio confirmado. `tools/verify/install-simulation.sh` prepara dos instalaciones 5d bajo el mismo temporal, sin inicializar Git; 5c sí inicializa un repo aislado. `tools/install/project-skills.sh` busca el repositorio padre y registra exclusiones solo al agregarlas; `tools/uninstall/global.sh` imprime las exclusiones registradas. Esto explica plausiblemente la salida distinta cuando TMPDIR está dentro de un repositorio. El log aportado no conserva las salidas temporales, por lo que la causa debe reproducirse antes de afirmar que está demostrada.
Superficie: Cambia `tools/verify/install-simulation.sh` (fixture 5d). Puede cambiar `tests/verify/aislamiento-5d.test.mjs` (regresión nueva aislada). No tocar `install.sh`, `uninstall.sh`, `tools/install/project-skills.sh`, `tools/uninstall/global.sh`, `verify`, `docs/como-funciona.md` ni otras pruebas: son consumidores, comportamiento o documentación existente; sin límites de bytes aplicables. Preservar los cambios preparados previamente en `AGENTS.md` y `changes/`, y el contenido existente de `.git/info/exclude`.

## Decisions already taken
- D-01
- Executor: builder, porque verify está excluido de los cambios pequeños; test de ejecutabilidad: requisitos cubiertos, contexto accesible, comprobaciones previstas y sin credenciales ni despliegue.

## Scope
`tools/verify/install-simulation.sh`, `tests/verify/aislamiento-5d.test.mjs` y registros de este cambio. No modificar pruebas existentes ni relajar comparaciones, aserciones o mutaciones; no tocar exclusiones Git del repositorio real. Si la hipótesis falla o se necesita otro archivo, detenerse y aportar evidencia.

## Verification
`./verify --sin-cache` — nivel 3; exit 0 (≈10 min, estimación). Ejecutar con `TMPDIR` dentro de un repositorio Git temporal aislado, no el real, para cubrir el escenario; comparar el archivo `info/exclude` de ese repositorio antes y después y exigir igualdad. El temporal debe limpiarse incluso al fallar.

## Steps
### Segment 1 — Story: verify funciona con temporales bajo Git
Files: `tools/verify/install-simulation.sh`, `tests/verify/aislamiento-5d.test.mjs`
WHEN el temporal 5d está dentro de un repo Git con exclude inicial limpio THEN ambas preparaciones son equivalentes y no alteran el exclude anfitrión.
Dependencies: Bash, Git, Node y utilidades de `./verify`; no red ni credenciales. Contracts to keep: comparaciones de salida, estado y efectos, simulación sin escritura y prueba de mutación 5d. Paths likely to change: no mover ni archivar rutas existentes. Concrete example: un repo temporal padre con `.git/info/exclude` inicial intacto pasa 5d dos veces.
Acceptance:
- A1: una regresión aislada reproduce la diferencia de 5d con un repo padre limpio antes del arreglo; check `node --test tests/verify/aislamiento-5d.test.mjs`; esperado: antes exit distinto de 0 por el defecto, después exit 0.
- A2: 5d parte de repositorios Git propios frescos en ambas preparaciones y mantiene íntegros sus controles, sin modificar el exclude padre; check `node --test tests/verify/aislamiento-5d.test.mjs`; esperado exit 0.
- A3: verify completo sin caché pasa bajo Git temporal y no altera su exclude; check `./verify --sin-cache` bajo el entorno indicado en Verification; esperado exit 0 y archivos exclude idénticos.
TODO:
- [ ] Crear regresión de integración con repo padre temporal y exclude limpio, limpiando temporales aun al fallar (A1). Check: `node --test tests/verify/aislamiento-5d.test.mjs`; esperado fallo atribuible a diferencias o alteración del exclude; registrar salida.
- [ ] Aislar Git en cada preparación 5d sin debilitar sus controles (A2). Check: `node --test tests/verify/aislamiento-5d.test.mjs`; exit 0 y exclude padre sin cambios.
- [ ] Ejecutar verify completo en el entorno descrito y comparar exclude antes/después (A3). Check: `./verify --sin-cache`; exit 0 y comparación idéntica; registrar evidencia (≈10 min).
Segment verification: `node --test tests/verify/aislamiento-5d.test.mjs` — nivel 1; exit 0; cubre A1, A2 y A3 (A3 además exige verify completo arriba).

## Evidence

## Notes
