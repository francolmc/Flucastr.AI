---
status: done
format: 2
cobertura: 1
branch: fix/verify-aislamiento-5d
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: ddc309ed3a82c657
---
# Aislar la prueba 5d de verify

## Goal
Corregir el fallo de equivalencia de desinstalación y evitar que la prueba modifique el repositorio anfitrión.

## Request
1. revisar y corregir ./verify porque esta con errores en 5d: equivalencia simulacion.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1, A2, A3: reproducir, aislar 5d y verificar | done | tramo-1.md |

## Exploration
Un solo repositorio confirmado. `tools/verify/install-simulation.sh` prepara dos instalaciones 5d bajo el mismo temporal, sin inicializar Git; 5c sí inicializa un repo aislado. `tools/install/project-skills.sh` busca el repositorio padre y registra exclusiones solo al agregarlas; `tools/uninstall/global.sh` imprime las exclusiones registradas. Esto explica plausiblemente la salida distinta cuando TMPDIR está dentro de un repositorio. El log aportado no conserva las salidas temporales, por lo que la causa debe reproducirse antes de afirmar que está demostrada.
Superficie: Cambia `tools/verify/install-simulation.sh` (fixture 5d). Puede cambiar `tests/verify/aislamiento-5d.test.mjs` (regresión nueva aislada). No tocar `install.sh`, `uninstall.sh`, `tools/install/project-skills.sh`, `tools/uninstall/global.sh`, `verify`, `docs/como-funciona.md` ni otras pruebas: son consumidores, comportamiento o documentación existente; sin límites de bytes aplicables. Preservar los cambios preparados previamente en `AGENTS.md` y `changes/`, y el contenido existente de `.git/info/exclude`.

## Decisions already taken
- D-01, D-02
- Executor: builder, porque verify está excluido de los cambios pequeños; test de ejecutabilidad: requisitos cubiertos, contexto accesible, comprobaciones previstas y sin credenciales ni despliegue.

## Scope
`tools/verify/install-simulation.sh`, `tests/verify/aislamiento-5d.test.mjs` y registros de este cambio. No modificar pruebas existentes ni relajar comparaciones, aserciones o mutaciones; no tocar exclusiones Git del repositorio real. Si la hipótesis falla o se necesita otro archivo, detenerse y aportar evidencia.

## Verification
`./verify --sin-cache` — nivel 3; exit 0 (≈10 min, estimación), con TMPDIR fuera de todo repositorio Git. La regresión focalizada ejecuta el 5d real bajo un repo Git temporal aislado, compara el `info/exclude` padre antes y después y limpia temporales aun al fallar. Dos corridas completas previas con TMPDIR dentro de Git fallaron en paso 13; no repetir esa configuración.

## Steps
### Segment 1 — Story: verify funciona con temporales bajo Git
Files: `tools/verify/install-simulation.sh`, `tests/verify/aislamiento-5d.test.mjs`
WHEN el temporal 5d está dentro de un repo Git con exclude inicial limpio THEN ambas preparaciones son equivalentes y no alteran el exclude anfitrión.
Dependencies: Bash, Git, Node y utilidades de `./verify`; no red ni credenciales. Contracts to keep: comparaciones de salida, estado y efectos, simulación sin escritura y prueba de mutación 5d. Paths likely to change: no mover ni archivar rutas existentes. Concrete example: un repo temporal padre con `.git/info/exclude` inicial intacto pasa 5d dos veces.
Acceptance:
- A1: la regresión ejecuta el bloque 5d real, reproduce el defecto con un repo padre limpio al quitar solo el aislamiento 5d en una copia temporal del script, y pasa con el script real; check `node --test tests/verify/aislamiento-5d.test.mjs`; esperado exit 0 con ambas comprobaciones.
- A2: 5d parte de repositorios Git propios frescos en ambas preparaciones y mantiene íntegros sus controles, sin modificar el exclude padre; check `node --test tests/verify/aislamiento-5d.test.mjs`; esperado exit 0.
- A3: verify completo sin caché pasa con TMPDIR fuera de Git; check `./verify --sin-cache` bajo el entorno indicado en Verification; esperado exit 0.
TODO:
- [ ] Sustituir la regresión nueva por una que ejecute el bloque 5d real y su copia temporal sin aislamiento (A1). Check: `node --test tests/verify/aislamiento-5d.test.mjs`; exit 0 con fallo anterior demostrado y sin modificar el script real.
- [ ] Comprobar el aislamiento Git de cada preparación 5d, sin debilitar sus controles (A2). Check: `node --test tests/verify/aislamiento-5d.test.mjs`; exit 0 y exclude padre sin cambios con el script real.
- [ ] Ejecutar verify completo con TMPDIR fuera de Git (A3). Check: `./verify --sin-cache`; exit 0; registrar evidencia (≈10 min).
Segment verification: `node --test tests/verify/aislamiento-5d.test.mjs` — nivel 1; exit 0; cubre A1, A2 y A3 (A3 además exige verify completo arriba).

## Evidence
- A1 y A2: `node --test tests/verify/aislamiento-5d.test.mjs` pasó (1 prueba, 0 fallos, 14.6 s); el bloque 5d real pasó dentro del Git padre, la copia sin la línea de aislamiento falló y el exclude padre quedó intacto. Esto prueba las dos preparaciones reales y sus controles.
- A3: `TMPDIR=/tmp ./verify --sin-cache` pasó (40 pasos, 250 s; 40 corridos, 0 reutilizados, 0 no afectados); `Fingerprint: 5380bf65c22f`.

## Notes
- `./verify --sin-cache` ejecutado dos veces con `TMPDIR` dentro de un repo Git temporal; ambas corridas bloquearon en paso 13 con `EISDIR` y R5. Conforme D-02, no se repitió esa configuración; `TMPDIR=/tmp` permitió el verify completo.
- Segmento 1, checkpoint: regresión nueva prueba el bloque 5d real, su copia temporal sin aislamiento reproduce el fallo y la corrida real pasa sin alterar el exclude padre. Check focalizado y verificación completa aprobados.
- Revisión: la regresión focalizada no está integrada en `./verify`; ejecutarla por separado. `TMPDIR` dentro de Git sigue fallando en paso 13, fuera de D-02.
