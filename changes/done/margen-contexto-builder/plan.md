---
status: in progress
format: 2
cobertura: 1
tramo-listo: 1
prueba-primero: 1
branch: chore/margen-contexto-builder
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: cd6402e2343550ea
memoria: 1
---
# Recuperar margen de contexto del builder

## Goal
Recuperar margen sostenible bajo el límite combinado de instrucciones del builder sin cambiar sus garantías, para facilitar después la corrección B14.

## Request
1. Preparar independientemente en la copia limpia el margen de contexto necesario para continuar B14, conservando comportamiento, literales y límites sin tocar el trabajo parcial.
2. Corregir el falso positivo del analizador de temporales sin debilitar la detección ni las pruebas existentes, y repetir la aceptación completa.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: margen comprobable y contratos intactos | done | segment 1 |
| 2 | A2: analizador reconoce plantilla usada por mkdtemp y exige limpiar el resultado | done | segment 1 |

## Exploration
La copia `/tmp/flucastr-builder-base` está limpia en `main` (19152b1), con `AGENTS.md` y `verify`. Doctor informa SIN INICIALIZAR; se continúa sin instalar en esta copia temporal. `tests/context-size/sizes.test.mjs` limita el total combinado a 5120 bytes; `tests/contracts/coherence.test.mjs`, `tests/builder-contract.mjs` y `tools/verify/workflow-contract.sh` protegen literales. El trabajo B14 sigue sin verificar en otra copia; no leer ni editar allí. La solución concreta requiere revisar instrucciones, referencias y llamadas existentes sin asumir que una referencia opcional se carga antes de iniciar.
Superficie: puede cambiar `core/agents/builder.md`, `core/skills/execute-plan/SKILL.md` y `core/skills/execute-plan/references/detalle.md`; afectan contratos y lanzamientos. No tocar preflight, backlog, instalador, scripts verify, pruebas existentes ni el otro checkout.

## Evaluation
Separar esta refactorización permite verificarla desde una base limpia sin reiniciar el historial de B14. Riesgo alto: instrucciones operativas; preservar los literales no acredita por sí solo la semántica. No hay UI ni despliegue.

## Decisions already taken
- D-01
- Executor: builder; no es pequeño y requiere revisar contratos, pruebas y verificación completa; archivos locales disponibles sin credenciales ni producción.

## Scope
`core/agents/builder.md`, `core/skills/execute-plan/SKILL.md`, `core/skills/execute-plan/references/detalle.md`, prueba nueva `tests/context-size/margen-builder.test.mjs`, `tests/temporales/estatico.test.mjs` para corregir el analizador integrado sin eliminar ni debilitar sus pruebas, nueva `tests/temporales/plantilla-mkdtemp.test.mjs` y `changes/margen-contexto-builder/`. No modificar otras pruebas existentes, contratos, preflight, backlog, scripts verify ni el repositorio original.

## Verification
`node tests/builder-contract.mjs && node --test tests/contracts/coherence.test.mjs tests/context-size/*.test.mjs tests/temporales/plantilla-mkdtemp.test.mjs tests/temporales/estatico.test.mjs && ./verify` — exit 0, contratos y aceptación completa.

## Steps
### Segment 1 — Story: margen sin pérdida de contratos
Context: `tests/context-size/sizes.test.mjs:1`, `tests/contracts/coherence.test.mjs`, `tests/builder-contract.mjs`, `tools/verify/workflow-contract.sh`; leer fuentes de builder y referencia para elegir extracción segura. No asumir lectura de una referencia opcional: si una regla se mueve, garantizar lectura antes del punto donde aplica.
Edge cases: literales exigidos directamente, reglas de seguridad y Git, referencia no leída, límite de tamaño; plantilla usada también como directorio directo, resultado mkdtemp sin limpiar, rutas directas sin limpiar, promesas y Sync. No clasificar automáticamente como inocua una plantilla con usos adicionales.
Contracts to keep: todas las garantías, comportamiento y literales actuales; límites y pruebas existentes; no ampliar tamaño ni debilitar comprobaciones; instrucciones operativas en inglés.
Concrete example of the expected result: sumar las dos instrucciones principales da como máximo 5000 bytes y la verificación de contratos pasa; una regla necesaria antes de iniciar sigue disponible antes de iniciar.
Do not touch: exclusiones en Scope.
Files: `core/agents/builder.md`, `core/skills/execute-plan/SKILL.md`, `core/skills/execute-plan/references/detalle.md`, `tests/context-size/margen-builder.test.mjs`, `tests/temporales/estatico.test.mjs`, `tests/temporales/plantilla-mkdtemp.test.mjs`.
WHEN se cargan las instrucciones del builder THEN conservan sus garantías y dejan al menos 120 bytes de margen (A1).
Acceptance:
- A1: las instrucciones principales suman como máximo 5000 bytes, conservan comportamiento, garantías y literales exigidos y cualquier referencia de reglas movidas se carga antes de necesitarlas; check with `node --test tests/context-size/margen-builder.test.mjs && node tests/builder-contract.mjs && node --test tests/contracts/coherence.test.mjs tests/context-size/*.test.mjs`; expect exit 0. Falla antes: `node --test tests/context-size/margen-builder.test.mjs`; esperado exit distinto de 0 antes de editar instrucciones.
- A2: una plantilla de `join(tmpdir(), ...)` utilizada por `mkdtemp` no se considera directorio creado, pero el resultado de `mkdtemp` sigue requiriendo limpieza; rutas temporales directas y fixtures negativos existentes siguen detectándose. Check with `node --test tests/temporales/plantilla-mkdtemp.test.mjs tests/temporales/estatico.test.mjs`; expect exit 0. Falla antes: `node --test tests/temporales/plantilla-mkdtemp.test.mjs`; esperado exit distinto de 0 tras crear pruebas y antes de corregir analizador.
TODO:
- [ ] 1.1 Crear prueba del margen en `tests/context-size/margen-builder.test.mjs`; Check: `node --test tests/context-size/margen-builder.test.mjs`; expect exit distinto de 0 antes de editar.
- [ ] 1.2 Refactorizar instrucciones preservando garantías y lectura oportuna; Check: `node --test tests/context-size/margen-builder.test.mjs && node tests/builder-contract.mjs && node --test tests/contracts/coherence.test.mjs tests/context-size/*.test.mjs`; expect exit 0.
- [ ] 1.3 Crear regresiones de plantilla segura y directorio sin limpiar en `tests/temporales/plantilla-mkdtemp.test.mjs`; Check: `node --test tests/temporales/plantilla-mkdtemp.test.mjs`; expect exit distinto de 0 antes de corregir el analizador.
- [ ] 1.4 Corregir el analizador en `tests/temporales/estatico.test.mjs` sin debilitar detección ni pruebas; Check: `node --test tests/temporales/plantilla-mkdtemp.test.mjs tests/temporales/estatico.test.mjs`; expect exit 0.
Segment verification: `node --test tests/context-size/margen-builder.test.mjs && node tests/builder-contract.mjs && node --test tests/contracts/coherence.test.mjs tests/context-size/*.test.mjs tests/temporales/plantilla-mkdtemp.test.mjs tests/temporales/estatico.test.mjs` — level 1; exit 0; covers A1, A2.

## Evidence
- 1.2: `node --test tests/context-size/margen-builder.test.mjs && node tests/builder-contract.mjs && node --test tests/contracts/coherence.test.mjs tests/context-size/*.test.mjs` — exit 0; contratos y margen pasan.
- 1.4: `node --test tests/temporales/plantilla-mkdtemp.test.mjs tests/temporales/estatico.test.mjs` — exit 0; nueva regresión, fixtures existentes y escaneo completo pasan.
- Segmento 1: `node --test tests/context-size/margen-builder.test.mjs && node tests/builder-contract.mjs && node --test tests/contracts/coherence.test.mjs tests/context-size/*.test.mjs tests/temporales/plantilla-mkdtemp.test.mjs tests/temporales/estatico.test.mjs` — exit 0; A1, A2 y contratos.
- Verificación de cambios: `./verify --cambios` — VERIFY OK; Fingerprint: bd029b45c49b.
- Verificación completa: `./verify` — VERIFY OK; Fingerprint: bd029b45c49b.

## Notes
- Revisión APPROVED: diff dentro de Scope; descripciones reducidas sin mover reglas; analizador distingue plantilla de resultado y conserva detecciones existentes. `kit-verificado` confirma aceptación fingerprint bd029b45c49b. Fixtures de regresión codificados en base64 son menos legibles, hallazgo menor sin impacto en aceptación.
- Falla antes A2: `node --test tests/temporales/plantilla-mkdtemp.test.mjs` falló antes de corregir el analizador: clasificaba la plantilla como temporal y el escaneo encontraba además el falso positivo previo de `tests/permissions-contract/guide.test.mjs:10`. La regresión también verifica que resultado `mkdtemp` no limpio falla y que usos adicionales de la plantilla no queden ignorados.
- A2 implementado excluyendo como creación solo una plantilla cuyo único uso adicional es como argumento de `mkdtemp`; el resultado asignado sigue requiriendo borrado. Pruebas y verificación completas pasan; no cerrado.
- Falla antes registrada: `node --test tests/context-size/margen-builder.test.mjs` falló antes de crear la prueba porque no existía; después de crearla falló con 5101 bytes, antes de editar las instrucciones.
- `./verify --cambios` — VERIFY OK; Fingerprint previo: c41f8385e6bd.
- Punto de control del segmento 1 previo: prueba de margen añadida; total 4926 bytes; A1 verificada.
