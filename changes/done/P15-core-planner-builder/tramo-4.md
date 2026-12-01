## Steps
### Segment 4 — Story: contrato de alcance del builder
Scope: `core/agents/builder.md`, `core/contracts/scope.md`
Files: `core/agents/builder.md`, `core/contracts/scope.md`
Acceptance:
- A3: el builder registra ruta ampliable y respeta el alcance aprobado; check `node --test tests/contracts/*.test.mjs`; expect exit 0.
TODO:
- [x] Actualizar `core/agents/builder.md` y su cita en `core/contracts/scope.md` sin permitir cambios fuera del alcance (A3). Check: `node --test tests/contracts/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/contracts/*.test.mjs` — level 1; exit 0; covers A3.

## Evidence

A3 — contrato de alcance del builder (segment check)
$ node --test tests/contracts/*.test.mjs
✔ every cited literal copy matches its source and has a correspondence (3.099334ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 55.885007
exit 0
Fingerprint: no emitido por node --test

A3 — soporte: contrato del builder y sus frases literales
$ node tests/builder-contract.mjs
ok A5
ok A4
ok A4: condición 4 literal, 120 diff lines y Gate 2; 2 mutaciones negativas detectadas
ok A3: topes de 3 y 10 minutos sin parada previa; ok A5: Comprobación rápida al cerrar tramo y prepare-project siempre la agrega; mutaciones negativas detectadas
exit 0
Fingerprint: no emitido por node

A3 — soporte: tamaños de contexto y tope combinado del builder
$ node --test tests/context-size/frontmatter.test.mjs tests/context-size/sizes.test.mjs
✔ un total de 13501 bytes no cumple el límite (0.194154ms)
✔ contrato del builder (0.704759ms)
ℹ tests 10
ℹ suites 4
ℹ pass 10
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 137.374064
exit 0
Fingerprint: no emitido por node --test

A3 — soporte: tamaño de builder.md y execute-plan/SKILL.md
$ wc -c core/agents/builder.md core/skills/execute-plan/SKILL.md
2938 core/agents/builder.md
10562 core/skills/execute-plan/SKILL.md
13500 total
exit 0
Fingerprint: no emitido por wc

## Notes
- Punto de control segmento 4: `core/agents/builder.md` agrega la regla «Scope ampliable: edit only listed paths, noting each in *Notes*; others pause (`motivo=scope`).» En la misma línea de contexto reduce «declared in the frontmatter; it is the sole source of procedure» a «from the frontmatter; it is the sole procedure» para no superar el tope; la frase «Read and follow the `execute-plan` skill» se conserva literal (`tools/verify/operating-contract.sh`). `core/contracts/scope.md` cita la regla y `tests/contracts/coherence.test.mjs` añade su correspondencia (test directamente relacionado, autorizado por el Scope del plan; fuera de la lista de archivos del tramo). Diff de los tres archivos: +8/−1. Tamaño combinado builder.md + execute-plan/SKILL.md: 13500 bytes (tope ≤ 13500, sin margen). Verificación del segmento: `node --test tests/contracts/*.test.mjs` exit 0. Pendientes: 0. Siguiente: segmento 5.
