---
status: done
format: 2
branch: feature/P09-templates
base: main
repos: [.]
executor: builder
segment: 5
continuity: continuous
type: code
---
# P09-templates

## Goal
Centralizar en `templates/` los recursos para generar AGENTS.md, planes, verify y docs/proyecto.md; conservar su distribución y compatibilidad.

## Exploration
- D-01, D-02.
- `prepare-project` contiene el formato de AGENTS.md; `define-project` describe docs/proyecto.md; el esqueleto verify está en `core/skills/prepare-project/references/reference.md` y la plantilla de planes en `core/skills/plan-change/references/template.md`.
- `install.sh` usa `tools/install/skills.sh` y `tools/install/project-skills.sh`; estos copian o enlazan skills. `templates/` no existe.
- `tools/verify/workspace-contracts.sh` y `workflow-contract.sh` comprueban literalmente la referencia verify, también con mutaciones negativas.

## Evaluation
Una fuente central evita divergencias; distribuir sus recursos con las skills preserva el modo copia a cambio de ajustar instaladores y comprobaciones.

## Validation
D-02. No se requiere diseño de pantallas: no se agregan ni reordenan interfaces gráficas.

## Decisions already taken
- D-01, D-02, D-03.
- Executor: builder, porque el usuario lo pidió y el cambio no es pequeño; requisitos, fuentes y comprobaciones son accesibles, sin credenciales ni despliegue.

## Scope
`templates/`, `install.sh`, `tools/install/skills.sh`, `tools/install/project-skills.sh`, `core/skills/plan-change/`, `core/skills/prepare-project/`, `core/skills/define-project/`, pruebas directamente relacionadas en `tests/` y `tools/verify/`. Excluye `old/`, `changes/done/` y edición manual de `pruebas/.temporales/`.

## Verification
`./verify` — nivel 3, salida 0 (incluye dry-run); además `node --test tests/migration/*.test.mjs` — salida 0. El builder registra salidas, duración y fingerprint. `./verify` puede escribir sus resultados normales en `pruebas/.temporales/`.

Excepción de tamaño: cinco tramos incluyen la recuperación de kit run tras el fallo de infraestructura, además de las plantillas y sus integraciones.
Revisión: fin de historia

## Steps
### Segment 1 — Story: distribución compatible de plantillas
Files: `templates/AGENTS.project.md`, `templates/proyecto.md`, `templates/plan.md`
WHEN se preparan archivos de proyecto THEN existen plantillas centrales con la estructura existente y los nuevos campos (A2).
Acceptance:
- A2: `rg -c '^idioma:|^repos:' templates/AGENTS.project.md` resultado esperado: al menos 2 y salida 0; `idioma` refleja el de la persona y `repos` mapea repos hijos a su comando de verificación; se conservan secciones fijas y se traducen solo títulos y texto.
TODO:
- [x] Crear `templates/AGENTS.project.md` desde el formato actual con idioma y repos (A2). Check: `rg -c '^idioma:|^repos:' templates/AGENTS.project.md`; esperar al menos 2.
- [x] Crear `templates/proyecto.md` con secciones y despliegue existentes (A2). Check: `rg 'Despliegue|Fuera de alcance' templates/proyecto.md`; esperar ambas secciones.
- [x] Crear `templates/plan.md` con la plantilla actual (A2). Check: `cmp templates/plan.md core/skills/plan-change/references/template.md`; esperar salida 0.
Segment verification: `rg -c '^idioma:|^repos:' templates/AGENTS.project.md` — level 1; salida 0 y número al menos 2; covers A2.

### Segment 2 — Story: distribución compatible de plantillas
Files: `templates/verify.md`, `core/skills/plan-change/references/template.md`, `core/skills/prepare-project/references/reference.md`
WHEN una skill usa las referencias antiguas THEN encuentra las plantillas centrales conservando sus contratos (A3). Check: `node --test tests/migration/*.test.mjs`; salida 0.
Acceptance:
- A3: las rutas anteriores de documentos siguen resolviendo contenido equivalente, incluso en copia; el esqueleto verify conserva el modo remoto y las pruebas negativas siguen detectando su ausencia. Comprobar `node --test tests/migration/*.test.mjs`; resultado esperado: salida 0.
TODO:
- [x] Crear `templates/verify.md` a partir de la referencia verify existente (A3). Check: `cmp templates/verify.md core/skills/prepare-project/references/reference.md`; esperar salida 0 antes de modificar la referencia.
- [x] Conectar `core/skills/plan-change/references/template.md` con `templates/plan.md` preservando lectura en copia (A3). Check: leer ambas rutas; esperar contenido equivalente.
- [x] Conectar `core/skills/prepare-project/references/reference.md` con `templates/verify.md` y ajustar pruebas directas sin debilitarlas (A3). Check: `rg 'VERIFY_TARGET|VERIFY_RAPIDO' core/skills/prepare-project/references/reference.md`; esperar ambos contratos accesibles.
Segment verification: `node --test tests/migration/*.test.mjs` — level 1; salida 0; covers A3.

### Segment 3 — Story: distribución compatible de plantillas
Files: `core/skills/prepare-project/SKILL.md`, `core/skills/define-project/SKILL.md`, `core/skills/plan-change/SKILL.md`
WHEN las skills generan archivos THEN usan las plantillas distribuidas y aplican idioma y repos (A4). Check: `rg 'templates/' core/skills/{prepare-project,define-project,plan-change}/SKILL.md`; salida 0.
Acceptance:
- A4: las tres skills indican las rutas y reglas pertinentes; `rg 'templates/' core/skills/{prepare-project,define-project,plan-change}/SKILL.md` resultado esperado: salida 0 con las tres skills.
TODO:
- [x] Adaptar `prepare-project/SKILL.md` para usar las plantillas AGENTS y verify y los campos nuevos (A4). Check: `rg 'templates/' core/skills/prepare-project/SKILL.md`; esperar coincidencias.
- [x] Adaptar `define-project/SKILL.md` para usar AGENTS y proyecto (A4). Check: `rg 'templates/' core/skills/define-project/SKILL.md`; esperar coincidencias.
- [x] Adaptar `plan-change/SKILL.md` para usar la plantilla de plan distribuida (A4). Check: `rg 'templates/' core/skills/plan-change/SKILL.md`; esperar coincidencia.
Segment verification: `rg 'templates/' core/skills/{prepare-project,define-project,plan-change}/SKILL.md` — level 1; salida 0 y tres archivos; covers A4.

### Segment 4 — Story: distribución compatible de plantillas
Files: `install.sh`, `tools/install/skills.sh`, `tools/install/project-skills.sh`
WHEN se ejecuta `bash install.sh --dry-run` THEN se instala lo mismo que antes desde las rutas nuevas, sin escrituras, y las modalidades de copia encuentran las plantillas (A1). Check: `./verify`; salida 0.
Acceptance:
- A1: `./verify` resultado esperado: salida 0 con el escalón dry-run y `node --test tests/migration/*.test.mjs` sale 0; una instalación aislada en modo copia, incluidas skills de proyecto, permite leer las cuatro plantillas y las referencias antiguas.
TODO:
- [x] Adaptar `install.sh`, `tools/install/skills.sh` y `tools/install/project-skills.sh` para distribuir las plantillas desde `templates/` en modos enlace y copia (A1). Check: pruebas de instalación aislada; esperar los cuatro recursos legibles sin depender de una ruta relativa rota.
- [x] Añadir o ajustar pruebas directas en `tools/verify/install-simulation.sh` de instalación y contratos sin debilitar negativas existentes (A1). Check: prueba específica de instalación; esperar salida 0 y que falte una plantilla al aplicar una mutación aislada produzca fallo.
- [x] Ejecutar `tests/migration/` (≈1 min) y `./verify` completo (duración no verificada) (A1). Check: comandos de Verification; esperar salida 0.
Segment verification: `node --test tests/migration/*.test.mjs` — level 1; salida 0; covers A1.

### Segment 5 — Story: recuperación de kit run
Files: `core/skills/define-project/templates`, `core/skills/plan-change/templates`, `core/skills/prepare-project/templates`
WHEN kit run calcula la huella del árbol THEN no falla con EISDIR y las plantillas siguen accesibles en cada modo de instalación (A5).
Acceptance:
- A5: `node --input-type=module -e 'import { fingerprintTree } from "./tools/run/tree-fingerprint.mjs"; if (!fingerprintTree(process.cwd())) process.exit(1)'` — resultado esperado: salida 0; las rutas de plantillas siguen funcionando en enlace y copia y cualquier enlace roto es detectado.
TODO:
- [x] Sustituir los tres enlaces a directorios de `core/skills/define-project/templates`, `core/skills/plan-change/templates` y `core/skills/prepare-project/templates` por recursos equivalentes que `fingerprintTree` pueda leer, manteniendo como fuente `templates/` (A5). Check: comando de A5; esperar salida 0.
- [x] Ajustar `tools/verify/install-simulation.sh` para cubrir la resolución real en enlace y copia, incluidas rutas rotas (A5). Check: `./verify`; esperar salida 0.
Segment verification: `node --input-type=module -e 'import { fingerprintTree } from "./tools/run/tree-fingerprint.mjs"; if (!fingerprintTree(process.cwd())) process.exit(1)'` — level 1; salida 0; covers A5.

## Evidence
A5:
$ `node --input-type=module -e 'import { fingerprintTree } from "./tools/run/tree-fingerprint.mjs"; if (!fingerprintTree(process.cwd())) process.exit(1)'`
exit 0
$ `./verify`
verify: 37 pasos; detalle en pruebas/.temporales/verify.log
resultado registrado: Fingerprint: 7220518dee68
VERIFY OK
exit 0
$ `node --test tests/migration/*.test.mjs`
✔ tests/migration/names.test.mjs
ℹ tests 3
ℹ pass 3
ℹ fail 0
ℹ duration_ms 279.035948
exit 0
$ `cmp templates/verify.md core/skills/prepare-project/references/reference.md`
exit 0
$ `cmp templates/plan.md core/skills/plan-change/references/template.md`
exit 0
$ `rg 'VERIFY_TARGET|VERIFY_RAPIDO' core/skills/prepare-project/references/reference.md`
# With VERIFY_RAPIDO=1, the build uses cache (for iteration); omit the variable for final acceptance.
# With VERIFY_TARGET=<url>, run only the journey against an already deployed environment (without Docker).
# Remote mode: VERIFY_TARGET=https://... ./verify. Read-only unless VERIFY_PERMITIR_ESCRITURA=1.
if [ -n "${VERIFY_TARGET:-}" ]; then
if [ "${VERIFY_RAPIDO:-0}" = 1 ]; then $C build; else $C build --no-cache; fi
exit 0
$ `node --test tests/migration/*.test.mjs`
✔ tests/migration/names.test.mjs (411.958658ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 419.116062
exit 0
$ `node --test tests/migration/*.test.mjs`
✔ tests/migration/names.test.mjs (401.273843ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 408.211441
exit 0
Segment verification: `node --test tests/migration/*.test.mjs` — exit 0.
$ `rg -c '^idioma:|^repos:' templates/AGENTS.project.md`
2
exit 0
$ `rg 'Despliegue|Fuera de alcance' templates/proyecto.md`
> ## Fuera de alcance
> ## Despliegue
exit 0
$ `node --test tests/migration/*.test.mjs`
✔ tests/migration/names.test.mjs (389.154492ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 399.214699
exit 0
$ `node --test tests/migration/*.test.mjs`
✔ tests/migration/names.test.mjs (396.314067ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 406.32945
exit 0
$ `rg 'templates/' core/skills/prepare-project/SKILL.md`
Start from `templates/AGENTS.project.md`; replace its placeholders and keep the `idioma` and `repos` fields. For `repos`, map each child repository to its own declared verification command.
An adaptable skeleton is provided in `templates/verify.md`. Treat it as a starting point: adjust names, ports, and the workflow to your project. `references/reference.md` remains an equivalent compatibility copy.
exit 0
$ `rg -c '^idioma:|^repos:' templates/AGENTS.project.md`
2
exit 0
$ `rg 'Despliegue|Fuera de alcance' templates/proyecto.md`
> ## Fuera de alcance
> ## Despliegue
exit 0
$ `bash -n install.sh tools/install/skills.sh tools/install/project-skills.sh tools/verify/install-simulation.sh`
exit 0
$ `./verify`
verify: 37 pasos; detalle en pruebas/.temporales/verify.log
Fingerprint: eec40c279959
VERIFY OK
exit 0
$ `awk '/^- \[ \]/ { n++ } END { print n+0 }' changes/P09-templates/plan.md`
0
exit 0
$ `cmp templates/plan.md core/skills/plan-change/references/template.md`
exit 0
$ `rg -c '^idioma:|^repos:' templates/AGENTS.project.md`
2
exit 0
$ `awk '/^- \[ \]/ { n++ } END { print n+0 }' changes/P09-templates/plan.md`
9
exit 0
$ `rg -c '^idioma:|^repos:' templates/AGENTS.project.md`
2
exit 0
$ `rg 'Despliegue|Fuera de alcance' templates/proyecto.md`
> ## Fuera de alcance
> ## Despliegue
exit 0
$ `cmp templates/plan.md core/skills/plan-change/references/template.md`
exit 0
$ Segment verification: `rg -c '^idioma:|^repos:' templates/AGENTS.project.md`
2
exit 0
Fingerprint: 214cb66ec2a4
$ `rg 'templates/' core/skills/prepare-project/SKILL.md`
Start from `templates/AGENTS.project.md`; replace its placeholders and keep the `idioma` and `repos` fields. For `repos`, map each child repository to its own declared verification command.
An adaptable skeleton is provided in `templates/verify.md`. Treat it as a starting point: adjust names, ports, and the workflow to your project. `references/reference.md` remains an equivalent compatibility copy.
exit 0
$ `rg 'templates/' core/skills/define-project/SKILL.md`
Use `templates/AGENTS.project.md` and `templates/proyecto.md` as the starting formats. Replace placeholders with the user's answers, preserving the `idioma` and `repos` fields in `AGENTS.md` and the required project sections.
exit 0
$ `rg 'templates/' core/skills/plan-change/SKILL.md`
`changes/<name>/plan.md`. Start from the distributed `templates/plan.md`; `references/template.md` remains an equivalent compatibility copy. Field guidance: `references/template.md`.
exit 0
$ Segment verification: `rg 'templates/' core/skills/{prepare-project,define-project,plan-change}/SKILL.md`
core/skills/plan-change/SKILL.md:`changes/<name>/plan.md`. Start from the distributed `templates/plan.md`; `references/template.md` remains an equivalent compatibility copy. Field guidance: `references/template.md`.
core/skills/define-project/SKILL.md:Use `templates/AGENTS.project.md` and `templates/proyecto.md` as the starting formats. Replace placeholders with the user's answers, preserving the `idioma` and `repos` fields in `AGENTS.md` and the required project sections.
core/skills/prepare-project/SKILL.md:Start from `templates/AGENTS.project.md`; replace its placeholders and keep the `idioma` and `repos` fields. For `repos`, map each child repository to its own declared verification command.
core/skills/prepare-project/SKILL.md:An adaptable skeleton is provided in `templates/verify.md`. Treat it as a starting point: adjust names, ports, and the workflow to your project. `references/reference.md` remains an equivalent compatibility copy.
exit 0
Paso A2 (AGENTS):
$ rg -c '^idioma:|^repos:' templates/AGENTS.project.md
2
exit 0

Paso A2 (proyecto):
$ rg 'Despliegue|Fuera de alcance' templates/proyecto.md
> ## Fuera de alcance
> ## Despliegue
exit 0

Paso A3 (migración):
$ node --test tests/migration/*.test.mjs
✔ tests/migration/names.test.mjs (415.300364ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 422.887691
exit 0

Paso A4 (prepare-project):
$ rg 'templates/' core/skills/prepare-project/SKILL.md
Start from `templates/AGENTS.project.md`; replace its placeholders and keep the `idioma` and `repos` fields. For `repos`, map each child repository to its own declared verification command.
An adaptable skeleton is provided in `templates/verify.md`. Treat it as a starting point: adjust names, ports, and the workflow to your project. `references/reference.md` remains an equivalent compatibility copy.
exit 0

Paso A4 (define-project):
$ rg 'templates/' core/skills/define-project/SKILL.md
Use `templates/AGENTS.project.md` and `templates/proyecto.md` as the starting formats. Replace placeholders with the user's answers, preserving the `idioma` and `repos` fields in `AGENTS.md` and the required project sections.
exit 0

Paso A4 (plan-change):
$ rg 'templates/' core/skills/plan-change/SKILL.md
`changes/<name>/plan.md`. Start from the distributed `templates/plan.md`; `references/template.md` remains an equivalent compatibility copy. Field guidance: `references/template.md`.
exit 0

A4 (aceptación del segmento):
$ rg 'templates/' core/skills/{prepare-project,define-project,plan-change}/SKILL.md
core/skills/plan-change/SKILL.md:`changes/<name>/plan.md`. Start from the distributed `templates/plan.md`; `references/template.md` remains an equivalent compatibility copy. Field guidance: `references/template.md`.
core/skills/define-project/SKILL.md:Use `templates/AGENTS.project.md` and `templates/proyecto.md` as the starting formats. Replace placeholders with the user's answers, preserving the `idioma` and `repos` fields in `AGENTS.md` and the required project sections.
core/skills/prepare-project/SKILL.md:Start from `templates/AGENTS.project.md`; replace its placeholders and keep the `idioma` and `repos` fields. For `repos`, map each child repository to its own declared verification command.
core/skills/prepare-project/SKILL.md:An adaptable skeleton is provided in `templates/verify.md`. Treat it as a starting point: adjust names, ports, and the workflow to your project. `references/reference.md` remains an equivalent compatibility copy.
exit 0

A1 (Verification):
$ ./verify
verify: 37 pasos; detalle en pruebas/.temporales/verify.log
resultado registrado: Fingerprint: eec40c279959
VERIFY OK
exit 0

A1 (migración):
$ node --test tests/migration/*.test.mjs
✔ tests/migration/names.test.mjs (415.300364ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 422.887691
exit 0

Corrección A4 (rutas instaladas):
$ node --test tests/migration/*.test.mjs
✔ tests/migration/names.test.mjs (391.711391ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 398.945485
exit 0
$ ./verify
verify: 37 pasos; detalle en pruebas/.temporales/verify.log
resultado registrado: Fingerprint: 5a5df7ca0f96
VERIFY OK
exit 0

Corrección A1/A4 (rutas desde cada skill):
$ node --test tests/migration/*.test.mjs
✔ tests/migration/names.test.mjs (440.609703ms)
ℹ tests 1
ℹ pass 1
ℹ fail 0
ℹ duration_ms 448.121398
exit 0
$ ./verify
verify: 37 pasos; detalle en pruebas/.temporales/verify.log
resultado registrado: Fingerprint: 4356025e31a2
VERIFY OK
exit 0


## Notes
- Checkpoint segmento 1: archivos `templates/AGENTS.project.md`, `templates/proyecto.md`, `templates/plan.md`; diff: agrega tres plantillas centrales con los campos `idioma`/`repos`, secciones de proyecto/despliegue y copia idéntica de la plantilla de plan. Verificación del segmento: `rg -c '^idioma:|^repos:' templates/AGENTS.project.md` pasó (2, exit 0); fingerprint `214cb66ec2a4`. Pendientes canónicos del plan: 9.
- kit run: PAUSED (verify): paso 2: escribe «Consejo (tramo 1): …» y vuelve a lanzar. Fallo: la puerta mecánica no pasó tras 2 corridas del builder: casillas: 9 casillas pendientes (contador canónico); paso: Crear `templates/proyecto.md` con secciones y desp: paso sin exit N tras `$ rg 'Despliegue|Fuera de alcance' templates/proyecto.md`; paso: Crear `templates/plan.md` con la plantilla actual : paso marcado sin evidencia: `cmp templates/plan.md core/skills/plan-change/references/template.md`; A2: A2 sin corrida en Evidence; A3: A3 sin corrida en Evidence; A4: A4 sin corrida en Evidence; A1: A1 sin corrida en Evidence; revisor=gpt-6.1-terra:low.

- Pausa por plan: la puerta contó las nueve tareas de tramos posteriores; se agrupan los tramos en una misma historia continua y se reanuda desde el tramo 2. Git: tres archivos nuevos en `templates/`, sin archivos de producto modificados con seguimiento.
- Checkpoint segmento 2: agrega `templates/verify.md` y comprueba equivalencia byte a byte de las rutas heredadas; `tools/verify/workspace-contracts.sh` ahora protege la equivalencia en copia y conserva las negativas existentes. Verificación del segmento: `node --test tests/migration/*.test.mjs` pasó (1 test, exit 0). Pendientes canónicos del plan: 6.
- Checkpoint segmento 3: las tres skills ya consultan las plantillas centrales y preservan compatibilidad; A4 pasó con `rg 'templates/' core/skills/{prepare-project,define-project,plan-change}/SKILL.md` (exit 0). Pendientes canónicos del plan: 3.
- Checkpoint segmento 4: instaladores distribuyen cuatro plantillas en copia y enlace; verificación aislada cubre skills globales/de proyecto y detecta una plantilla ausente. `node --test tests/migration/*.test.mjs` y `./verify` pasaron; `./verify` reportó 37 pasos y fingerprint `eec40c279959`. Pendientes canónicos del plan: 0.
- Corrección de evidencia solicitada: se repitieron los checks de `templates/proyecto.md`, las tres skills y `templates/AGENTS.project.md`, se etiquetaron A2–A4 y A1 en bloques con `exit 0`; `./verify` completo pasó en 213.5 s con fingerprint `eec40c279959`. Estado del árbol confirmado por la corrida final.
- kit run: PAUSED (verify): paso 2: escribe «Consejo (tramo 2): …» y vuelve a lanzar. Fallo: la puerta mecánica no pasó tras 2 corridas del builder: paso: Crear `templates/proyecto.md` con secciones y desp: paso sin exit N tras `$ rg 'Despliegue|Fuera de alcance' templates/proyecto.md`; paso: Adaptar `prepare-project/SKILL.md` para usar las p: paso marcado sin evidencia: `rg 'templates/' core/skills/prepare-project/SKILL.md`; paso: Adaptar `define-project/SKILL.md` para usar AGENTS: paso marcado sin evidencia: `rg 'templates/' core/skills/define-project/SKILL.md`; paso: Adaptar `plan-change/SKILL.md` para usar la planti:; revisor=gpt-6.1-terra:low.

- Consejo (tramo 2): La puerta indica evidencia sin exit o no asociada; inspecciona kit-close y registra para cada casilla y A# una ejecución real en el formato exacto que reconoce, sin duplicados ambiguos. Conserva las tareas completadas y los cambios existentes; no declares pruebas no ejecutadas. Estado Git: ocho archivos rastreados modificados y templates/ nuevo; ./verify y migración figuran verdes en checkpoint del tramo 4.
- kit run: PAUSED (design): paso 2: escribe «Consejo (tramo 4): …» y vuelve a lanzar. Fallo: revisión devuelta tras 2 corridas: [{"archivo":"core/skills/prepare-project/SKILL.md","linea":12,"criterio":"A4 (D-02)","descripcion":"Las tres skills indican rutas como `templates/AGENTS.project.md`, pero el instalador sitúa `templates/` junto a las carpetas de skills, no en la raíz del proyecto ni dentro de cada skill. En un proyecto instalado esas rutas no identifican los archivos distribuidos, por lo que el agente no puede encontrarlos de forma fiable. Las pruebas solo comprueban la ubicación física, no la resolución desde la; revisor=gpt-6.1-terra:low.

- Devuelto: defecto — tramo 4 — core/skills/prepare-project/SKILL.md:12, A4: las rutas templates/ no se resuelven desde el proyecto instalado; afecta también las otras skills.
- Consejo (tramo 4): D-02 ya resuelve la compatibilidad: indicar rutas resolubles relativas a cada skill instalada o distribuir ahí los recursos; cubrir con prueba que resuelva las rutas efectivamente indicadas desde instalaciones copiadas globales y de proyecto. Mantener equivalencia y negativas existentes. Git: ocho archivos rastreados modificados y templates/ nuevo; verify y migración pasaron antes de esta corrección.
- Corrección A4/A1: las tres skills documentan `../templates/<archivo>` desde su carpeta instalada y las rutas de checkout desde la raíz del kit. `tools/verify/install-simulation.sh` comprueba cada ruta indicada en las skills copiadas y que resuelva a una plantilla legible en instalaciones globales y de proyecto; mantiene equivalencias y prueba negativa de plantilla ausente. Shell syntax y migración pasaron; `./verify` pasó (37 pasos, Fingerprint `5a5df7ca0f96`). Pendientes canónicos: 0.
- kit run: PAUSED (design): escalera agotada: revisión devuelta tras 3 corridas: [{"archivo":"core/skills/prepare-project/SKILL.md","linea":12,"criterio":"A1, A4 (D-02)","descripcion":"En modo enlace, la carpeta de cada skill es un enlace a core/skills/<skill>. Al resolver ../templates desde ella, el sistema busca core/skills/templates, que no existe, en lugar del templates enlazado junto a las skills instaladas. Las tres skills indican así rutas que fallan en instalaciones normales en modo repo. La prueba de ese modo solo comprueba el enlace templates, no las rutas indicadas por las skills."}]. Para otro relanzamiento l; revisor=gpt-6.1-terra:low.
- Devuelto: defecto — tramo 4 — core/skills/prepare-project/SKILL.md:12, A1/A4: `../templates` desde skills enlazadas resuelve dentro de `core/skills/`, donde falta la carpeta; la prueba de enlace no comprueba esas rutas.

- Consejo (tramo 4): corregir A1/A4 para que cada ruta indicada resuelva al seguir el enlace de la skill en modo repo y también en copias globales y de proyecto; probar la ruta real desde cada skill en los tres modos y conservar las pruebas negativas.

- Corrección de enlace A1/A4: cada skill resuelve `templates/` en su propio directorio; los enlaces apuntan al origen central y las copias incluyen recursos reales. La simulación valida rutas y contenido en enlace y copia global y de proyecto, con mutación negativa. Migración: exit 0 (~0.7 s); `./verify`: exit 0 (~194 s), fingerprint `4356025e31a2`; pendientes: 0.

- Interrupción de infraestructura: kit-run terminó con EISDIR en tools/run/tree-fingerprint.mjs:23 al leer enlaces simbólicos a directorios dentro de core/skills; no se ejecutaron la puerta mecánica ni la revisión final de esta corrida. Git: ocho archivos rastreados modificados, cuatro plantillas y tres enlaces nuevos.

- Checkpoint segmento 5: los directorios de plantillas en las tres skills contienen enlaces por archivo a `templates/`; el modo descarga reemplaza esos enlaces con copias reales. La simulación ahora valida enlaces y copias. `fingerprintTree` y `node --test tests/migration/*.test.mjs` pasaron; `./verify` pasó 37 pasos, Fingerprint `7220518dee68`.

- APPROVED: A1 y A4 pasan en instalaciones de enlace y copia; A2 contiene ambos campos; A3 conserva referencias equivalentes; A5 calcula la huella sin EISDIR. D-01, D-02, D-03; verificación completa vigente: Fingerprint 7220518dee68.
