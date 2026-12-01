## Steps
### Segment 2 — Story: advertencias del plan
Scope: `scripts/review-plan.mjs`
Files: `scripts/review-plan.mjs`
Acceptance:
- A1: avisos de superficie ausente y archivo A# fuera del alcance; check `node --test tests/review-plan/*.test.mjs`; expect exit 0.
TODO:
- [x] Detectar planes de código sin `Superficie:` en Exploration y rutas explícitas de A# fuera de Files/Scope/Scope ampliable (A1). Check: `node --test tests/review-plan/*.test.mjs`; exit 0, positivos y negativos.
Segment verification: `node --test tests/review-plan/*.test.mjs` — level 1; exit 0; covers A1.

## Evidence

A1 — relevo, rutas de raíz y continuaciones:
$ node --test tests/review-plan/*.test.mjs
ℹ tests 48
ℹ pass 48
ℹ fail 0
exit 0
Fingerprint: no emitido por node --test

A1 — verificación completa:
$ ./verify
verify: 38 pasos; detalle en pruebas/.temporales/verify.log
resultado registrado: Fingerprint: bf369a00591c
VERIFY OK
exit 0

A1 — comentario de plantilla
$ node --test tests/review-plan/*.test.mjs
✔ tests/review-plan/decisiones.test.mjs (1657.313534ms)
✔ tests/review-plan/review-plan.test.mjs (4554.592511ms)
ℹ tests 2
ℹ pass 2
ℹ fail 0
ℹ duration_ms 4567.113058
exit 0
Fingerprint: no emitido por node --test

A1
$ node --test tests/review-plan/*.test.mjs
✔ tests/review-plan/decisiones.test.mjs
✔ tests/review-plan/review-plan.test.mjs
ℹ tests 2
ℹ pass 2
ℹ fail 0
exit 0
Fingerprint: no emitido por node --test

A1 — corrección de revisión
$ node --test tests/review-plan/*.test.mjs
✔ tests/review-plan/decisiones.test.mjs
✔ tests/review-plan/review-plan.test.mjs
ℹ tests 2
ℹ pass 2
ℹ fail 0
exit 0
Fingerprint: no emitido por node --test

A1 — verificación de reanudación
$ node --test tests/review-plan/*.test.mjs
✔ tests/review-plan/decisiones.test.mjs
✔ tests/review-plan/review-plan.test.mjs
ℹ tests 2
ℹ suites 0
ℹ pass 2
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
exit 0
Fingerprint: no emitido por node --test

## Notes
Reanudación: el frontmatter admite el comentario de la plantilla al detectar `type: code`; la prueba comprueba ambas advertencias en el plan y en el tramo heredado. Verificación del segmento: exit 0, 4,49 s.
Punto de control segmento 2: `scripts/review-plan.mjs` valida `Superficie:` dentro de `Exploration` para planes `type: code`; rutas asociadas a A# pueden quedar autorizadas por carpetas en `Scope`, y los tramos heredan ese alcance del plan vecino sin repetir la ruta en `Files`. Prueba positiva y negativa de ambos casos: `node --test tests/review-plan/*.test.mjs`, exit 0. `node scripts/kit.mjs close changes/P15-core-planner-builder/plan.md --resultado DONE --json`: exit 0, 4 ok, 0 avisos/errores/no verificables; status done coherente. No código conserva comportamiento previo. Segment verification: exit 0. Pendientes canónicos del índice: 0.

Relevo paso 4: se reconocen archivos de raíz y continuaciones sangradas de criterios; prueba con rutas permitidas y fuera de alcance. D-01, D-06.
