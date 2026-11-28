---
status: done
format: 2
branch: chore/P04-core-skills
base: main
repos: [.]
executor: builder
segment: 3
continuity: continuous
type: code
---
# P04-core-skills

## Goal
Auditar las siete skills y organizar sus auxiliares dentro de cada carpeta, conservando los flujos de instalación, diagnóstico y verificación.

## Exploration
El repositorio es único. Las siete carpetas tienen `name` coincidente y descripciones que indican uso; sus longitudes observadas son 155–277 caracteres. `tools/verify/skills.sh` ya exige coincidencia de nombres y descripción no vacía. `diagnose` tiene tres módulos en su raíz; `prepare-project` tiene `reference.md` en la raíz. Hay consumidores directos en scripts, pruebas, contratos y documentación. No se requieren carpetas vacías cuando una skill no tiene auxiliares de ese tipo.

## Evaluation
Mover los auxiliares mejora la organización, con coste de actualizar rutas y riesgo de romper consumidores. Conservar rutas actuales evita ese coste pero no alcanza el objetivo. Se recomienda moverlos y probar los flujos afectados.

## Validation
La persona confirmó el alcance, incluidos los consumidores fuera de `core/skills/`. Se omite diseño de pantallas: no hay interfaz.

## Decisions already taken
- D-01, D-02
Executor: builder, porque la persona lo pidió; requisitos, contexto y comprobaciones están disponibles y no se necesitan credenciales ni despliegue.

## Scope
`core/skills/`, `scripts/kit-verificado.mjs`, consumidores directos de las rutas movidas en `tools/verify/`, `tests/`, `core/contracts/` y `docs/`. No crear skills, ni modificar `old/`, `changes/done/` o `pruebas/.temporales/` a mano. Las pruebas existentes solo se ajustan para seguir rutas movidas, sin debilitar su aceptación. Conservar frases literales y sus comprobaciones. Antes de editar archivos con tope medir con `wc -c` los afectados; respetar los límites de AGENTS.md. Cada módulo sigue perteneciendo a su skill; no crear carpetas vacías.

## Verification
`./verify` — verificación completa final (≈10 min; duración real no verificada), salida 0. Registrar huella y resultado. También ejecutar el comando A2 de abajo y revisión manual de uso y pertenencia.

## Steps
Revisión: fin de historia

### Segment 1 — Story: skills autónomas y consumidores funcionales
Files: `core/skills/prepare-project/SKILL.md`, `core/skills/prepare-project/references/reference.md`.
WHEN se consulta la preparación THEN su referencia reside en la skill y las comprobaciones mantienen su contrato (A3).
Acceptance:
- A3: referencia accesible y pruebas de contratos conservadas; check `test -f core/skills/prepare-project/references/reference.md && ! test -f core/skills/prepare-project/reference.md`; expect exit 0.
TODO:
- [x] Mover `reference.md` a `references/` y actualizar su mención en `SKILL.md` (A3). Check: `test -f core/skills/prepare-project/references/reference.md`; expect exit 0.
- [x] Actualizar rutas de referencia en consumidores directos, incluidas las pruebas positivas y negativas de `tools/verify/workspace-contracts.sh` y `tools/verify/workflow-contract.sh` (A3). Check: `rg -n 'prepare-project/reference\.md' core scripts tools tests docs`; sin coincidencias vigentes.
Segment verification: `test -f core/skills/prepare-project/references/reference.md && ! test -f core/skills/prepare-project/reference.md` — level 1; salida 0; covers A3.

### Segment 2 — Story: skills autónomas y consumidores funcionales
Files: `core/skills/diagnose/diagnose.mjs`, `core/skills/diagnose/result.mjs`, `core/skills/diagnose/SKILL.md`.
WHEN se ejecuta el diagnóstico desde su nueva ruta THEN conserva el resultado y sus módulos se resuelven (A4).
Acceptance:
- A4: el diagnóstico funciona desde `scripts/`; check `node core/skills/diagnose/scripts/diagnose.mjs tests/diagnosis-suggests/juguete --json >/dev/null`; expect exit 0.
TODO:
- [x] Mover `diagnose.mjs` y `result.mjs` a `scripts/`; actualizar imports y `SKILL.md` (A4). Dejar `fingerprint.mjs` en la raíz hasta el segmento 3 y reexportar sus funciones desde `result.mjs` para que `diagnose.mjs` las importe por ese módulo. Check: `node core/skills/diagnose/scripts/diagnose.mjs tests/diagnosis-suggests/juguete --json >/dev/null`; expect exit 0.
- [x] Actualizar consumidores directos y pruebas de la ruta del diagnóstico (A4). Check: `node --test tests/diagnosis-suggests/fingerprint.test.mjs`; expect exit 0.
Segment verification: `node core/skills/diagnose/scripts/diagnose.mjs tests/diagnosis-suggests/juguete --json >/dev/null` — level 1; salida 0; covers A4.

### Segment 3 — Story: skills autónomas y consumidores funcionales
Files: `core/skills/diagnose/fingerprint.mjs`, `core/skills/diagnose/scripts/result.mjs`, `scripts/kit-verificado.mjs`.
WHEN se verifica el kit THEN las siete skills conservan sus metadatos y auxiliares utilizables (A1, A2, A5).
Acceptance:
- A1: cada `name` coincide con su carpeta; check `./verify`; expect exit 0.
- A2: cada descripción indica cuándo usar la skill y mide ≤1024 caracteres; revisión manual y comando: `node -e 'const fs=require("fs");let bad=false;for(const d of fs.readdirSync("core/skills",{withFileTypes:true}).filter(x=>x.isDirectory())){const s=fs.readFileSync(`core/skills/${d.name}/SKILL.md`,"utf8"),m=s.match(/^description: "(.*)"$/m),n=m?[...m[1]].length:0;console.log(d.name,n);if(!n||n>1024)bad=true}if(bad)process.exit(1)'`; siete líneas, valores entre 1 y 1024, salida 0.
- A5: la huella y diagnóstico funcionan con módulos en `scripts/`; check `node --test tools/verify/fingerprint-module.test.mjs tests/ya-verificado/ya-verificado.test.mjs`; expect exit 0.
TODO:
- [x] Mover `fingerprint.mjs` a `scripts/` y actualizar `result.mjs`, `scripts/kit-verificado.mjs` y consumidores directos, incluidas pruebas y documentación (A5). Check: `node --test tools/verify/fingerprint-module.test.mjs tests/ya-verificado/ya-verificado.test.mjs`; expect exit 0.
- [x] Auditar las siete skills, incluida `core/skills/diagnose/SKILL.md` y sus archivos, sus referencias y descripciones; eliminar únicamente auxiliares sin uso demostrado y corregir rutas activas (A2, A5). Check: `rg -n 'core/skills/diagnose/(diagnose|fingerprint|result)\.mjs|prepare-project/reference\.md' core scripts tools tests docs`; sin rutas activas obsoletas; documentar excepciones históricas.
- [x] Ejecutar el comando de A2 y revisar manualmente cuándo se usa cada descripción (A2). Check: ejecutar el comando de A2 y revisión manual; esperar siete longitudes válidas y siete usos explícitos; registrar resultados en `changes/P04-core-skills/plan.md`.
- [x] Ejecutar `./verify` completo para `core/skills/` (≈10 min; duración no verificada) y registrar evidencia y huella (A1, A5). Check: `./verify`; esperar salida 0.
Segment verification: `node --test tools/verify/fingerprint-module.test.mjs tests/ya-verificado/ya-verificado.test.mjs` — level 1; salida 0; covers A5; A1 y A2 se comprueban con sus comandos de aceptación.

## Evidence

- Paso 1 (A3):
$ test -f core/skills/prepare-project/references/reference.md
  sin salida
exit 0

- Paso 2 (A3):
$ rg -n 'prepare-project/reference\.md' core scripts tools tests docs
  sin coincidencias vigentes; `rg` devuelve 1 cuando no encuentra coincidencias
exit 1

- A3, verificación del segmento 1:
$ test -f core/skills/prepare-project/references/reference.md && ! test -f core/skills/prepare-project/reference.md
  sin salida; Fingerprint: `02cbee6cb36e
exit 0

- Paso 1 del segmento 2 (A4):
$ node core/skills/diagnose/scripts/diagnose.mjs tests/diagnosis-suggests/juguete --json >/dev/null
  sin salida
exit 0

- Paso 2 del segmento 2 (A4):
$ node --test tests/diagnosis-suggests/fingerprint.test.mjs
  1 test, 1 pass, 0 fail
exit 0

- A4, verificación del segmento 2:
$ node core/skills/diagnose/scripts/diagnose.mjs tests/diagnosis-suggests/juguete --json >/dev/null
  sin salida
exit 0

- Paso 1 del segmento 3 (A5):
$ node --test tools/verify/fingerprint-module.test.mjs tests/ya-verificado/ya-verificado.test.mjs
  2 tests, 2 pass, 0 fail
exit 0

- Paso 2 del segmento 3 (A5):
$ rg -n 'core/skills/diagnose/(diagnose|fingerprint|result)\.mjs|prepare-project/reference\.md' core scripts tools tests docs
  solo `docs/decisions/cleanup.md:15` y `:16`, referencias históricas; no hay rutas activas obsoletas
exit 0

- A2, descripciones de las siete skills:
$ node -e 'const fs=require("fs");let bad=false;for(const d of fs.readdirSync("core/skills",{withFileTypes:true}).filter(x=>x.isDirectory())){const s=fs.readFileSync(`core/skills/${d.name}/SKILL.md`,"utf8"),m=s.match(/^description: "(.*)"$/m),n=m?[...m[1]].length:0;console.log(d.name,n);if(!n||n>1024)bad=true}if(bad)process.exit(1)'
  define-project 236; design-experience 277; diagnose 179; execute-plan 155; migrate-project 221; plan-change 161; prepare-project 212. Revisión manual: 7/7 explicitan cuándo usar la skill.
exit 0

- A5, verificación del segmento 3:
$ node --test tools/verify/fingerprint-module.test.mjs tests/ya-verificado/ya-verificado.test.mjs
  2 tests, 2 pass, 0 fail; duración 6986.629943 ms
exit 0

- Corrida previa de diagnóstico completo tras A3:
$ ./verify
  paso 8 falló porque el fixture negativo no creaba `references/`; Fingerprint: `02cbee6cb36e`. Se corrigió el directorio del fixture antes de la corrida completa exitosa.
exit 1

- A1 y A5, verificación completa:
$ ./verify
  `verify: 37 pasos; detalle en pruebas/.temporales/verify.log`; `resultado registrado: Fingerprint: 6891acaf376e`; `VERIFY OK`; duración 165.7 s
exit 0

- Comprobación relacionada:
$ node --test tests/permissions-v2.test.mjs tests/diagnosis-suggests/fingerprint.test.mjs
  2 archivos de test, 2 pass, 0 fail
exit 0

- Paso 3 (A2):
$ rg -n 'A2|7/7|define-project' changes/P04-core-skills/plan.md
Se registraron los siete conteos y la revisión manual de uso (7/7).
exit 0
## Notes

- Segment 1 checkpoint: movida la referencia y actualizadas `core/skills/prepare-project/SKILL.md`, `tools/verify/workspace-contracts.sh`, `tools/verify/workflow-contract.sh` y `docs/practicas-por-tecnologia.md`. Diff: ruta de referencia centralizada en `references/`; checks positivos y negativos conservados. Segment verification pasó. El verify completo detectó que el fixture negativo de `workflow-contract.sh` no creaba `references/`; corregido con `mkdir -p` incluyendo esa carpeta. `kit-verificado estado --nivel aceptacion`: exit 1, huella distinta tras la corrección. Pendientes en el plan: 6.
- Segment 2 checkpoint: movidos `diagnose.mjs` y `result.mjs` a `core/skills/diagnose/scripts/`; `result.mjs` reexporta `recorrer` y `fingerprintCurrent` desde `../fingerprint.mjs` hasta el segmento 3. Consumidores y descripciones de ruta actualizados. Checks de A4 y consumidores pasaron.
- Segment 3 auditoría: huella movida a `scripts/`, consumidores activos actualizados. `rg` encontró únicamente las dos rutas históricas de `docs/decisions/cleanup.md` (tabla de rutas antes del cambio); no requieren cambio. Las siete skills tienen módulos/referencias usados; no se encontraron auxiliares sin uso demostrado. Descripciones: 7/7 dentro del límite y 7/7 indican el caso de uso.
- Segment 3 checkpoint: migrados los tres auxiliares de diagnose a `scripts/`; consumidores activos, documentación y pruebas apuntan a las rutas nuevas. `./verify` pasó en 165.7 s con huella `6891acaf376e`; pendientes: 0. Historia lista para revisión del planner.
- Reanudación del segmento 3: el estado `kit-verificado` conservó la huella `6891acaf376e`; A2 y A5 repetidos dieron exit 0. Se normalizó Evidence con comandos, salidas y `exit N`; `kit-close --resultado DONE` dio exit 0. Cambios de código del segmento: auxiliares movidos y consumidores actualizados.
- kit run: PAUSED (verify): paso 2: escribe «Consejo (tramo 1): …» y vuelve a lanzar. Fallo: la puerta mecánica no pasó tras 2 corridas del builder: paso: Mover `reference.md` a `references/` y actualizar : paso marcado sin evidencia: `test -f core/skills/prepare-project/references/reference.md`; paso: Actualizar rutas de referencia en consumidores dir: paso marcado sin evidencia: `rg -n 'prepare-project/reference\.md' core scripts tools tests docs`; paso: Mover `diagnose.mjs` y `result.mjs` a `scripts/`; : paso marcado sin evidencia: `node core/skills/diagnose/scripts/diagnose.mjs tests/diagnosis-suggests/juguete --json; revisor=gpt-6.1-terra:low.

- Estado antes del relanzamiento: `git diff --stat` muestra 19 archivos rastreados, 22 inserciones y 563 bajas, principalmente por movimientos; destinos nuevos sin seguimiento en `core/skills/diagnose/scripts/` y `core/skills/prepare-project/references/`. `./verify` pasó con huella 6891acaf376e; puerta mecánica pendiente.
- Consejo (tramo 3): Revisar `tools/check/cierre.mjs` y `node scripts/kit-close.mjs` para corregir el formato de Evidence de todos los pasos y A#, con comandos y exit reales; la evidencia existente está entre acentos graves y la puerta no la reconoce. No inventar resultados; volver a ejecutar solo comprobaciones necesarias y preservar el verify exitoso si su huella coincide.
- kit run: revisión APPROVED tras 1 corrida(s) del builder; verify pasó; revisor=gpt-6.1-terra:low.
- Revisión final del planner: APPROVED. A1 y A2 cumplen según `./verify` y longitudes 155–277; A3, A4 y A5 cumplen según las comprobaciones registradas. Alcance y decisiones D-01 y D-02 respetados; huella de aceptación coincidente `6891acaf376e`. Observación menor: `diagnose/SKILL.md` dice «next to this skill» para un archivo en su subcarpeta `scripts/`; el comando mostrado es correcto.
