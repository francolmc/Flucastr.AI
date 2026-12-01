## Steps
### Segment 3 — Story: alcance ampliable reconocido
Scope: `tools/check/alcance.mjs`, `runtime/kit-scope.mjs`
Files: `tools/check/alcance.mjs`, `runtime/kit-scope.mjs`
Acceptance:
- A3: ruta autorizada se acepta con aviso en `runtime/kit-scope.mjs`, ruta ajena se rechaza; check `node --test tests/kit-scope/*.test.mjs`; expect exit 0.
Interpretación aprobada D-07: `Scope ampliable:` contiene rutas o globs explícitos aprobados por la persona para cada clase; el parser aplica la misma sintaxis de coincidencia que Scope, conserva prohibiciones y exclusiones, y marca con aviso las coincidencias ampliables. Una clase sin rutas explícitas no autoriza rutas por inferencia. Ejemplo: Scope ampliable para pruebas: `tests/modulo/**` autoriza ese patrón, sujeto a las exclusiones.
TODO:
- [x] Interpretar en `tools/check/alcance.mjs` y `runtime/kit-scope.mjs` clases aprobadas; si la pertenencia no se puede determinar, marcar fuera de alcance, sin adivinar: pruebas relacionadas, inventarios y envoltorios, docs que citan el texto, y registros del cambio; conservar exclusiones y rutas prohibidas (A3). Check: `node --test tests/kit-scope/*.test.mjs`; exit 0 con casos positivos y negativos.
Segment verification: `node --test tests/kit-scope/*.test.mjs` — level 1; exit 0; covers A3.

## Evidence
A3 — alcance ampliable
$ node --test tests/kit-scope/*.test.mjs
✔ tests/kit-scope/alcance.test.mjs (65.52152ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 75.420519
Fingerprint: no emitido por node --test
exit 0

A3 — alcance ampliable
$ node tests/kit-scope/run.mjs
✔ A3: ruta autorizada ampliablemente recibe aviso y una ruta ajena se rechaza (296.078391ms)
✔ A3: exclusiones y archivos prohibidos no se autorizan por Scope ampliable (287.369491ms)
✔ A3: los registros del plan conservan la autorización y otros cambios se rechazan (302.364004ms)
ℹ tests 25
ℹ suites 0
ℹ pass 25
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 6426.266305
Fingerprint: no emitido por node
exit 0

$ node --test tests/kit-scope/*.test.mjs
✔ tests/kit-scope/alcance.test.mjs
ℹ tests 1
ℹ pass 1
ℹ fail 0
Fingerprint: no emitido por node --test
exit 0

$ node tests/kit-scope/run.mjs
ℹ tests 25
ℹ pass 25
ℹ fail 0
Fingerprint: no emitido por node
exit 0

Recuperación del fallo de kit run: `node tests/kit-run/run.mjs` — 52 casos pasaron, incluidos D5 y A6; exit 0. Fingerprint: no emitido por node.

$ node --test tests/escalera/*.test.mjs
✔ tests/escalera/clasificar.test.mjs
✔ tests/escalera/cli.test.mjs
✔ tests/escalera/paso0.test.mjs
✔ tests/escalera/pasos12.test.mjs
✔ tests/escalera/pasos34.test.mjs
✔ tests/escalera/reglas.test.mjs
ℹ tests 6
ℹ pass 6
ℹ fail 0
Fingerprint: no emitido por node --test
exit 0

$ node tests/kit-scope/run.mjs
ℹ tests 25
ℹ pass 25
ℹ fail 0
Fingerprint: no emitido por node
exit 0

Relevo paso 4 (D-08)

Antes del cambio, con la prueba nueva: `node --test tests/kit-scope/*.test.mjs` salió con exit 1; falló «A3: la línea de Scope ampliable de ambas plantillas, rellenada, la reconoce el parser».

A3 — alcance ampliable (relevo)
$ node --test tests/kit-scope/*.test.mjs
ℹ tests 20
ℹ pass 20
ℹ fail 0
Fingerprint: no emitido por node
exit 0

A3 — alcance ampliable (relevo)
$ node tests/kit-scope/run.mjs
ℹ tests 25
ℹ pass 25
ℹ fail 0
Fingerprint: no emitido por node
exit 0

A3 — alcance ampliable (relevo)
$ node --test tests/context-size/*.test.mjs
ℹ tests 10
ℹ pass 10
ℹ fail 0
Fingerprint: no emitido por node
exit 0

A3 — alcance ampliable (relevo)
$ node --test tests/builder-contract.mjs
ℹ tests 1
ℹ pass 1
ℹ fail 0
Fingerprint: no emitido por node
exit 0

A3 — alcance ampliable (relevo)
$ node --test tests/review-plan/*.test.mjs
ℹ tests 48
ℹ pass 48
ℹ fail 0
Fingerprint: no emitido por node
exit 0

A3 — plantillas iguales
$ cmp templates/plan.md core/skills/plan-change/references/template.md
Fingerprint: no emitido por cmp
exit 0

A3 — verificación completa (bloqueada por el sandbox)
$ ./verify
Error: EACCES: permission denied, open '/home/franco/Codes/flucastr/Flucastr.AI/.bash_profile'
FALLO: 5c: la huella falla con enlaces a plantillas de skills
resultado registrado: Fingerprint: 555ad2a1746a
VERIFY FALLO: paso 5 (exit 1); detalle en pruebas/.temporales/verify.log
exit 1

Corrección del planner (D-09)

Antes del cambio, con la prueba nueva: `node --test tests/kit-scope/*.test.mjs` salió con exit 1 (20 de 21); falló «A3: una exclusión escrita en una línea Scope ampliable se conserva» (`ampliable` en vez de `excluida`).

A3 — exclusiones conservadas
$ node --test tests/kit-scope/*.test.mjs
ℹ tests 21
ℹ pass 21
ℹ fail 0
Fingerprint: no emitido por node
exit 0

A3 — exclusiones conservadas
$ node tests/kit-scope/run.mjs
ℹ tests 25
ℹ pass 25
ℹ fail 0
Fingerprint: no emitido por node
exit 0

A3 — consumidores
$ node --test tests/escalera/*.test.mjs
ℹ tests 97
ℹ pass 97
ℹ fail 0
Fingerprint: no emitido por node
exit 0

A3 — consumidores
$ node tests/kit-run/run.mjs
kit-run: 52 casos pasaron
Fingerprint: no emitido por node
exit 0

A3 — consumidores
$ node --test tests/review-plan/*.test.mjs
ℹ tests 48
ℹ pass 48
ℹ fail 0
Fingerprint: no emitido por node
exit 0

## Notes
