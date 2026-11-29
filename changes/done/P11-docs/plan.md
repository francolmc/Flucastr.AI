---
status: done
format: 2
branch: docs/P11-docs
base: main
repos: [.]
executor: builder
segment: 2
type: docs
---
# P11-docs

## Goal
Documentar las decisiones arquitectónicas, el vocabulario del flujo y las rutas del mapa objetivo sin cambiar comportamiento.

## Exploration
`docs/decisions/` contiene `structure.md`, `estructura-objetivo.md` y `cleanup.md`; el segundo enumera 14 rutas, algunas futuras o anidadas. El README muestra nueve viñetas de estructura. `core/contracts/termination.md` define el retorno y el registro terminal, no asegura que toda ejecución tenga una línea en `runs.jsonl`. La persona confirmó repositorio y mapa (D-01); solicitó plan y builder (D-02). No se inspeccionaron históricos protegidos.

## Evaluation
Una actualización documental con referencias al contrato evita duplicar implementación; cambiar verify añadiría costo y riesgo sin necesidad. Se omiten diseño de pantallas y preparación del proyecto: no hay UI nueva y existen `AGENTS.md` y `verify`.

## Decisions already taken
- D-01, D-02
Executor: builder, porque el usuario lo pidió y el trabajo excede el límite de cambio pequeño; requisitos, fuentes, comprobaciones y límites son accesibles, sin credenciales ni despliegue.

## Scope
`README.md`, `docs/glosario.md` y cuatro archivos nuevos `docs/decisions/terminacion.md`, `docs/decisions/envoltorios.md`, `docs/decisions/idioma.md`, `docs/decisions/puerta-0.md`. También registros de este plan en `changes/P11-docs/`. Fuera de alcance: código, pruebas, `verify`, `old/`, `changes/done/` y edición manual de `pruebas/.temporales/`. No mover ni alterar ADR existentes. No afirmar hechos no comprobados; marcarlos «no verificado».

## Verification
`git diff --check` — salida 0; más las comprobaciones de cada tramo y revisión manual de contenido, referencias y rutas. Es un cambio `type: docs`, de riesgo bajo; no cambia `verify`. Si `./verify` se ejecuta, sus escrituras normales de `verify.log` y `resultado.json` están permitidas.

## Steps
### Segment 1 — Story: mapa y glosario consultables
Files: `README.md`, `docs/glosario.md`, `docs/decisions/terminacion.md`
WHEN se consulta la guía THEN se ven las rutas de destino, los términos y el contrato de término (A1, A3, A4).
Acceptance:
- A1: sección «Mapa de estructura» lista individualmente las 14 rutas de `docs/decisions/estructura-objetivo.md`, distingue destino de existencia actual y conserva referencia al mapa; comprobar con `rg -c '^- \x60' README.md` y revisión manual de la sección: al menos 13 viñetas y 14 rutas correctas. No presentar `harness/` o `runtime/` como existentes sin comprobar.
- A3: glosario define DONE, PAUSED, Puerta 1, Puerta 2, tramo, rutas corta/completa y mover con envoltorio según el pedido; comprobar `test -f docs/glosario.md` y revisión manual. DONE: builder terminó y lo dice en una línea de `runs.jsonl`; distinguir esa definición solicitada del retorno y las limitaciones de registro del contrato real, sin afirmar registro universal.
- A4: ADR nuevo de término explica contexto, decisión, consecuencias, fuentes y límites comprobados; comprobar `test -f docs/decisions/terminacion.md` y revisión manual contra `core/contracts/termination.md`.
TODO:
- [x] Actualizar el archivo README.md (A1). Check: `rg -c '^- \x60' README.md`; salida >= 13 y revisión manual de las 14 rutas.
- [x] Crear `docs/glosario.md` (A3). Check: `test -f docs/glosario.md`; salida 0 y revisión manual de definiciones.
- [x] Crear `docs/decisions/terminacion.md` (A4). Check: `test -f docs/decisions/terminacion.md`; salida 0 y revisión manual del contrato.
Segment verification: `git diff --check` — nivel 1; salida 0; cubre A1, A3 y A4 junto con sus comprobaciones y revisión manual.
Handoff: las rutas son las 14 filas del mapa, incluso `harness/` y las tres rutas anidadas de `core/`; ejemplo: `runtime/` es destino propuesto, no carpeta existente sin comprobar.

### Segment 2 — Story: decisiones restantes trazables
Files: `docs/decisions/envoltorios.md`, `docs/decisions/idioma.md`, `docs/decisions/puerta-0.md`
WHEN se buscan las decisiones THEN existen cuatro ADR nuevos, cada uno con fundamentos y consecuencias (A2, A5).
Acceptance:
- A2: al menos cuatro ADR nuevos en `docs/decisions/`, además de los tres existentes; comprobar con `ls docs/decisions | wc -l`; resultado esperado >= 7 y revisión manual de nombres y contenido.
- A5: los tres ADR restantes documentan mover con envoltorio (misma salida y códigos), idioma por usuario y Puerta 0, con contexto, decisión, consecuencias y referencias a fuentes vigentes; comprobar `test -f docs/decisions/envoltorios.md && test -f docs/decisions/idioma.md && test -f docs/decisions/puerta-0.md` y revisión manual.
TODO:
- [x] Crear `docs/decisions/envoltorios.md` (A2, A5). Check: `test -f docs/decisions/envoltorios.md`; salida 0 y revisión manual.
- [x] Crear `docs/decisions/idioma.md` (A2, A5). Check: `test -f docs/decisions/idioma.md`; salida 0 y revisión manual.
- [x] Crear `docs/decisions/puerta-0.md` (A2, A5). Check: `test -f docs/decisions/puerta-0.md`; salida 0 y revisión manual.
- [x] Contar ADR en `docs/decisions/` (A2). Check: `ls docs/decisions | wc -l`; salida >= 7 y cuatro nuevos identificados.
Segment verification: `test -f docs/decisions/envoltorios.md && test -f docs/decisions/idioma.md && test -f docs/decisions/puerta-0.md && test -f docs/decisions/terminacion.md && git diff --check` — nivel 1; salida 0; cubre A2 y A5 junto con revisión manual.
Handoff: depende del tramo 1 para completar los cuatro ADR; ejemplo: el ADR de idioma distingue instrucciones en inglés de respuestas en el idioma del usuario.

## Evidence

- `$ rg -c '^- \x60' README.md`
  `15`
  Revisión manual: la sección incluye individualmente las 14 rutas del mapa objetivo y distingue destino de existencia actual; afirma correctamente que `guardrails/`, `observability/`, `memory/` y `templates/` existen en el checkout; conserva referencia a `docs/decisions/estructura-objetivo.md`.
  `exit 0`
  `Fingerprint: n/a (comando directo, sin CLI)`
- `$ test -f docs/glosario.md`
  `exit 0`
  Revisión manual: están definidos DONE, PAUSED, Puerta 1, Puerta 2, tramo, rutas corta/completa y mover con envoltorio; ruta corta significa cambio pequeño sin plan y solo comprobación; ruta completa, plan con criterios y Puertas 1 y 2. DONE se distingue de la garantía de registro universal.
  `Fingerprint: n/a (comando directo, sin CLI)`
- `$ test -f docs/decisions/terminacion.md`
  `exit 0`
  Revisión manual contra `core/contracts/termination.md`: contexto, decisión, consecuencias, fuentes y límites documentados sin atribuir captura universal.
  `Fingerprint: n/a (comando directo, sin CLI)`
- `$ git diff --check`
  Sin salida.
  `exit 0`
  `Fingerprint: n/a (comando directo, sin CLI)`
- `$ test -f docs/decisions/envoltorios.md`
  `exit 0`
  Revisión manual: documenta contexto, decisión de conservar ruta pública como envoltorio, consecuencias, mantenimiento temporal y exigencia de verificar equivalencia de salida/códigos; referencia `structure.md`, glosario y el ejemplo documentado de `docs/como-funciona.md`. No afirma equivalencia universal; señala «no verificado» si falta prueba.
  `Fingerprint: n/a (comando directo, sin CLI)`
- `$ test -f docs/decisions/idioma.md`
  `exit 0`
  Revisión manual: describe inglés para instrucciones operativas, español para documentación y mensajes de comandos, idioma de conversación para respuestas, y preserva identificadores y sintaxis; fuentes vigentes citadas.
  `Fingerprint: n/a (comando directo, sin CLI)`
- `$ test -f docs/decisions/puerta-0.md`
  `exit 0`
  Revisión manual: explica comprensión, riesgo y retoma antes de escoger ruta; no confunde Puerta 0 con aprobación de ejecución; incluye contexto, decisión, consecuencias y referencias al planner, skill de planificación y guía.
  `Fingerprint: n/a (comando directo, sin CLI)`
- `$ ls docs/decisions | wc -l`
  `7`
  Cuatro ADR nuevos identificados: `terminacion.md`, `envoltorios.md`, `idioma.md`, `puerta-0.md`; además de los tres existentes.
  `exit 0`
  `Fingerprint: n/a (comando directo, sin CLI)`
- `$ test -f docs/decisions/envoltorios.md && test -f docs/decisions/idioma.md && test -f docs/decisions/puerta-0.md && test -f docs/decisions/terminacion.md && git diff --check`
  Sin salida.
  Revisión manual A2/A5: se conservan los cuatro ADR nuevos, con nombres correctos y contexto, decisión, consecuencias y referencias vigentes; el ADR de envoltorios trata la salida/códigos como interfaz que debe preservarse y comprobarse, no como garantía no verificada.
  `exit 0`
  `Fingerprint: n/a (comando directo, sin CLI)`

- Revisión final (D-01, D-02): A1 pasa (14 rutas en sección; 15 viñetas en README); A2 pasa (7 archivos, 4 ADR nuevos); A3, A4 y A5 pasan por revisión manual de contenido y fuentes.
- `./verify` — exit 0, VERIFY OK; Fingerprint: 90ba1fb74ed2.

## Notes
- `kit-await` devolvió INVALIDO en los tres lanzamientos pese a que la notificación de Pi mostró retornos DONE válidos; integración de captura no verificada. No se infiere interrupción.
- Mejora sugerida: `docs/decisions/estructura-objetivo.md` conserva un inventario histórico de carpetas desactualizado, fuera de Scope; README refleja el estado comprobado.

Devuelto: defecto — tramo 1 — docs/glosario.md:11, A3: rutas corta/completa describen registros, no los flujos solicitados; README.md:24, A1: guardrails/, observability/, memory/ y templates/ existen pero se indican ausentes.

Checkpoint tramo 1 tras relanzamiento por revisión: corregido README para reflejar que las cuatro carpetas existen y glosario para definir las dos rutas como flujos solicitados. Revisión manual A1 comprobó las 14 rutas y el mapa referido; A3 verificó ambas rutas y las dos puertas; A4 se conserva. `rg -c '^- \x60' README.md` dio 15; las tres pruebas `test -f` y `git diff --check` pasaron. Pendientes totales del plan: 4 pasos, todos del tramo 2 no solicitado.

Checkpoint tramo 2: creados `docs/decisions/envoltorios.md`, `docs/decisions/idioma.md` y `docs/decisions/puerta-0.md`. Los tres checks `test -f` pasaron; recuento `ls docs/decisions | wc -l` dio 7 (cuatro ADR nuevos incluyendo `terminacion.md`); revisión manual confirmó fundamentos, consecuencias y referencias. La verificación del tramo (`test -f ... && git diff --check`) pasó. Diferencia de producto: tres ADR añadidos; solo Markdown dentro del alcance. Pendientes totales del plan: 0 pasos.
