# Historial de la primera construcción

## Evidence
- 1.1: `node --test tests/permissions-contract/hook-decision.test.mjs` → exit 1 (se esperaba distinto de 0): 26 tests, 6 fallos (tabla A3 con C3 en normal; aliviados P1–P9 C3; A1 lectura de Git; A1 escrituras y opciones; A2 cd deploy/find; A3 secreto tras `:`).
- 1.2: `node --test tests/permissions-contract/hook-decision.test.mjs` → TAP `✔ A1: la lectura de Git con palabras sueltas da normal` y `✔ A1: las escrituras y opciones que escriben de Git siguen en deny`; el exit total era 1 por A3 (todavía no corregido, paso 1.4).
- 1.3: mismo comando → `✔ A2: cd deploy y find sin acciones dan normal`.
- 1.4: `node --test tests/permissions-contract/hook-decision.test.mjs` → exit 0, 26 pass, 0 fail.
- Segment verification: `node --test tests/permissions-contract/hook-decision.test.mjs tests/permissions-contract/hook-shell.test.mjs tests/permissions-contract/hook.test.mjs` → exit 0, 61 pass, 0 fail (cubre A1, A2, A3).
- `./verify --cambios` → VERIFY OK (`Fingerprint: 14505172588c`); no es la *Verification* final, que corre al cerrar el segmento 3.
- Devuelto D-08 (segmento 1, tras corregir): `node --test tests/permissions-contract/hook-decision.test.mjs` → exit 0, 29 pass, 0 fail (incluye: lectura sin palabra protegida con expansión, glob u opción que escribe da normal; `git log --grep merge "$X"` y `git log --grep merge src/*.js` dan deny; `mytool cd deploy` da deny).
- Segment verification tras el devuelto: `node --test tests/permissions-contract/hook-decision.test.mjs tests/permissions-contract/hook-shell.test.mjs tests/permissions-contract/hook.test.mjs` → exit 0, 64 pass, 0 fail (cubre A1, A2, A3).
- `./verify --cambios` tras el devuelto → VERIFY OK (`Fingerprint: 6daacde0e0de`).
- 2.2: `node --test tests/permissions-v2.test.mjs` → A4 en verde (43 reglas; sin coincidencia para `git grep push src` ni `git log --grep commit x`).
- 2.3: `node --test tests/permissions-v2.test.mjs` → exit 0, 14 pass, 0 fail (A5: reinstalar retira las dos antiguas registradas y conserva las de la persona).
- 2.4: `node --test tests/verify-niveles/reglas-deny.test.mjs` → exit 0; `bash -n adapters/claude-code/install-rules.sh` → OK.
- 2.5: `node --test tests/context-size/sizes.test.mjs` → exit 0, 9 pass, 0 fail.
- Segment verification: `node --test tests/permissions-v2.test.mjs tests/verify-niveles/reglas-deny.test.mjs` → exit 0, 15 pass, 0 fail (cubre A4, A5).
- Tras corregir el paso 24 (ver Notes): `node --test tests/temporales/estatico.test.mjs tests/permissions-v2.test.mjs tests/verify-niveles/reglas-deny.test.mjs` → exit 0, 29 pass, 0 fail.
- `./verify --cambios` tras el segmento 2 → VERIFY OK (`Fingerprint: 075b2dea0984`); no es la *Verification* final, que corre al cerrar el segmento 3.
- 3.1: `node --test tests/contracts/coherence.test.mjs` (tras cambiar la cita en el test, antes de cambiar `builder.md`) → exit 1 (se esperaba distinto de 0): `core/contracts/scope.md is missing mapped quote` con la cita nueva.
- 3.2: `node --test tests/contracts/coherence.test.mjs` → exit 0, 1 pass, 0 fail (A6).
- `./verify --cambios` tras el segmento 3 → VERIFY OK (`Fingerprint: 602754fbbfd8`); no es la *Verification* final, que corre al cerrar el segmento 3.
- *Verification* final (`./verify`, segmento 3) → `VERIFY OK`, `Fingerprint: 602754fbbfd8`; salida real: «verify: 40 pasos; detalle en pruebas/.temporales/verify.log; 17 s; corrieron 3, reutilizados 37, no afectados 0; los más lentos: 3f (7 s), 8r (5 s), 7 (3 s)». Los 37 pasos reutilizados son de la ejecución `--cambios` previa sobre el mismo contenido.
- Segment verification: `node --test tests/contracts/coherence.test.mjs tests/context-size/sizes.test.mjs` → exit 0, 10 pass, 0 fail (cubre A6). Tamaño: `builder.md` 2583 + `execute-plan/SKILL.md` 2518 = 5101 bytes ≤ 5120.

## Notes
- Checkpoint segmento 1: cambios en `guardrails/hook-decidir.mjs` (excepción de lectura de Git D-04, despliegue tras `cd` y `find` sin acciones, `reglaLecturaGit`/`escrituraGit`, `nodoInerte` extraído), `guardrails/permissions-hook.mjs` (`DESPLIEGUE_DATOS` en `accionProtegida`, `esSecreto` acepta `:`), `tests/permissions-contract/hook-decision.test.mjs` (A1–A3 y C3 → normal). Rutas fuera de Scope: ninguna. Decisiones nuevas: D-06, D-07 en `decisions.md`.
- Segment 1, 1.1: tests añadidos y fallo registrado. «Falla antes» se ejecutó tras añadir los casos y antes de cambiar `guardrails/` (un análisis previo no tiene sentido: los casos nuevos aún no existen). Fallo pegado (resumen): `"git log --grep merge" → deny`, `"git grep -n push src" → deny`, `"git log --grep commit | head" → deny`, `"find . -exec ./deploy \\;" → normal` (el plan la lista como deny: ya era normal y se corrige), `"cd deploy" → deny`, `"cd deploy && ls" → deny`, `"find . -name deploy" → deny`, `esSecreto("HEAD:.env") → false`.
- Devuelto: defecto — tramo 1 — `guardrails/hook-decidir.mjs` (`reglaLecturaGit`), A1: regresión (D-08). Hoy `git diff "$BASE"`, `git log --oneline "$BASE..HEAD"` y `git diff --stat -- src/*.js` dan `ask`, y `git diff --output=parche.txt` da `deny`; antes del cambio daban `normal` y así deben seguir. Una expansión, un glob o una opción que escribe solo anulan la excepción (rige la conducta anterior); nunca añaden `ask` ni `deny`. Con palabras protegidas siguen en `deny` (por ejemplo, una lectura con `$X` y `--grep merge`). Añade pruebas de ambos lados.
- Devuelto: defecto — tramo 1 — `guardrails/hook-decidir.mjs` (`despliegueCuenta`) y `guardrails/permissions-hook.mjs` (`DESPLIEGUE_DATOS`), A2: la excepción vale con cualquier palabra anterior `cd`. Solo debe valer cuando `cd` es el comando; `mytool cd deploy` debe seguir en `deny`. Añade la prueba.
- Devuelto, corrección (D-08 y D-09): falla antes (`node --test tests/permissions-contract/hook-decision.test.mjs`, tras añadir las pruebas y antes de cambiar `guardrails/`): `git diff "$BASE"`, `git log --oneline "$BASE..HEAD"` y `git diff --stat -- src/*.js` → `ask`; `git diff --output=parche.txt` → `deny`; `mytool cd deploy` y `echo x && mytool cd deploy` → `normal`. Corrección: `guardrails/hook-decidir.mjs` (`reglaGit` devuelve `normal` para subcomandos de lectura y se borra `reglaLecturaGit`; `nodoLecturaGit` no admite expansión ni glob en ninguna palabra ni escritura tras el subcomando; `despliegueCuenta` exime `cd` solo si es `palabras[0]` y `deploy` es el argumento 1); `guardrails/permissions-hook.mjs` (`DESPLIEGUE_DATOS` exige `cd` al inicio de comando). Pruebas nuevas en `tests/permissions-contract/hook-decision.test.mjs`. Ruta fuera de Scope: ninguna. `-name deploy` no se toca (fuera del devuelto); con `mytool -name deploy`, la capa de nodos sigue en deny. Decisión: D-09.
- Checkpoint segmento 2: cambios en `guardrails/deny-claude.mjs` (`REGLAS_DENY_CLAUDE` de 43 reglas; se quitan `Bash(git * commit *)` y `Bash(git * push *)`), `adapters/claude-code/install-rules.sh` (`REGLAS_DENY_RETIRADAS` y `retirar_deny_claude_antiguas`, llamada antes de `fijar-deny`; solo retira si el manifiesto registra la línea, D-05), `tests/permissions-v2.test.mjs` (A4, A5, `coincideRegla`, helper `reinstalarConReglasAntiguas`, HOME/CODEX_HOME/PI_CODING_AGENT_DIR temporales), `tools/verify/project-permissions.sh` y `tools/verify/migration.sh` (28→43, 21→36), `tests/verify-niveles/reglas-deny.test.mjs` (`'43 36'`), `docs/reglas-deny.md` (excepción de lectura de Git del hook y lista nueva), `AGENTS.md` (6125 bytes). Rutas fuera de Scope: ninguna.
- Pre-cambio (2.1), fallos pegados: A4 «se esperaban 43 reglas deny y hay 28»; A5 «la antigua registrada sigue en settings».
- Observado durante el segmento: el hook del builder rechazó un grep cuyo patrón contenía texto de `git … push`/`commit` (falso positivo de la clase que este cambio corrige). No se reformuló el comando para evadirlo; la lectura de archivos se hizo con la herramienta Read.
- Paso 24 de `./verify` falló en el primer intento (`tests/temporales/estatico.test.mjs`: «adapters/claude-code/install-rules.sh:15 sin trap EXIT con $tmp») por el `mktemp` de `retirar_deny_claude_antiguas`. Corrección: se quitó el temporal (el manifiesto filtrado se guarda en una variable y se escribe de vuelta en `$NUEVO`). Tras la corrección, el paso 24 pasa y `./verify --cambios` da VERIFY OK.
- Decisiones: D-05 aplicada tal como está escrita. No hay decisión nueva para `decisions.md`.
- Segmento 3 pendiente; plan sin cerrar (`status: in progress`); no se hizo commit.
- Checkpoint segmento 3: cambios en `core/agents/builder.md` (regla 3: `log`, `show`), `core/contracts/scope.md` (cita literal de la regla 3), `tests/contracts/coherence.test.mjs` (cita de la regla 3). `builder.md` 2583 bytes y `execute-plan/SKILL.md` 2518 (suma 5101 ≤ 5120). `tools/verify/operating-contract.sh` no se editó (su tramo sigue válido tras `diff`). Rutas fuera de Scope: ninguna. Decisiones nuevas: ninguna.
- Cierre segmento 3: plan a `status: done` (último segmento; el planner cierra). Sin commit. Un retorno `blocked` intermedio (ENV) fue un error del builder y queda sin efecto: no había bloqueo real; `./verify --cambios` y `./verify` pasaron.
- Segmento 3, 3.1: fallo pegado (resumen): `AssertionError: core/contracts/scope.md is missing mapped quote: Git reads: \`status\`, \`diff\`, \`log\`, \`show\`, \`branch --show-current\`, …` (test de coherencia, antes de cambiar `builder.md`).
- Revisión final del planner (misma sesión, no en contexto nuevo): APPROVED. A1–A6 cubiertos; pruebas tocadas dentro de Scope; `./verify --sin-cache` → VERIFY OK, 40 de 40 pasos, `Fingerprint: 602754fbbfd8`. En uso real, `git log --oneline --grep merge -3` ya no se bloquea.
- Hallazgo menor (sin cambio): una lectura de Git con palabra protegida sigue bloqueada si la línea la une a un comando no inerte (`cut`, `sed`, `sort`, `cd`). Visto en la revisión.
- Hallazgo menor (sin cambio): `grep -r` de una frase protegida sigue bloqueado, a propósito (podría leer secretos).
- Ajeno al cambio: el observador agregó líneas INVALIDO a `changes/kit-run/runs.jsonl`; no van en el commit.
- Revisión independiente en contexto nuevo: RETURNED. Reemplaza el APPROVED anterior del planner. Pendiente de decisión de la persona (toca seguridad).
- Devuelto: defecto — tramo 1 — `guardrails/hook-decidir.mjs` (`reglaGit`), A1: los argumentos de una lectura se tratan como datos aunque no se cumplan las condiciones de la excepción; con `/usr/bin/git`, `;` pegado o paréntesis pasan opciones que ejecutan o escriben, y hay formas que terminan en un push real. Origen: D-08, instrucción del planner.
- Devuelto: defecto — tramo 1 — excepción de despliegue (`despliegueCuenta`, `DESPLIEGUE_DATOS`), A2: deja ejecutar un script `deploy` por tubería, casa también `--name` y `--path`, y rechaza usos antes permitidos como `git add ./deploy`.
- Devuelto: omision — tramo 2 — las reglas deny nuevas no cubren varias opciones globales de Git; `AGENTS.md` y `docs/reglas-deny.md` quedan inexactos.

# Historial de la segunda construcción

### Evidence
- 1.1 y 1.4 (falla antes, exit 1): `node --test tests/permissions-contract/hook-decision.test.mjs` → 25 pasan, 2 fallan (A1 «las escrituras, opciones que escriben, formas dudosas y despliegues de Git siguen en deny»; D-11 «sin cumplir la excepción, la lectura de Git sigue la decisión de HEAD»). `node --test tests/permissions-v2.test.mjs` → `AssertionError: se esperaban 52 reglas deny y hay 43`.
- 1.3 (A1): `node --test tests/permissions-contract/hook-decision.test.mjs` → exit 0, pass 27, fail 0.
- 1.5 y 1.4 (A4): `node --test tests/permissions-v2.test.mjs` → exit 0, pass 14, fail 0.
- 1.6: `node --test tests/verify-niveles/reglas-deny.test.mjs` → exit 0, pass 1, fail 0.
- 1.7: `node --test tests/context-size/sizes.test.mjs` → exit 0, pass 9, fail 0; `AGENTS.md` 6125 bytes (≤ 6144).
- Verificación del tramo: `node --test tests/permissions-contract/hook-decision.test.mjs tests/permissions-contract/hook-shell.test.mjs tests/permissions-contract/hook.test.mjs tests/permissions-v2.test.mjs tests/verify-niveles/reglas-deny.test.mjs` → exit 0, tests 77, pass 77, fail 0.
- `./verify --cambios` → VERIFY OK (40 pasos, ninguno reutilizado); `./verify` → VERIFY OK (exit 0).
- Fingerprint: 00607ea8a445

### Notes
- Segunda construcción (rescate único, aprobado por la persona tras la revisión independiente). Si no pasa, el plan queda `partial`.
- Tramo 1 terminado. Pasos 1.1 a 1.7 hechos. Sin commit; `changes/kit-run/runs.jsonl` no se tocó. Segmentos 2 y 3 sin cambios.
- Deny: 52 reglas en `guardrails/deny-claude.mjs` y 45 nuevas en los conteos de `tools/verify/`.
- Excepción de Git: solo si la línea entera cumple (D-11); el despliegue vuelve a `HEAD` (D-10). Formas solo del hook local documentadas en `docs/reglas-deny.md` (D-12 para las reglas).
- Sin pruebas de A2: quedó fuera por D-10 aprobado por la persona.
- Segunda revisión independiente: RETURNED. Rescate agotado; no se lanza otro builder. Pendiente de decisión de la persona.
- Devuelto: defecto — tramo 1 — `guardrails/hook-decidir.mjs` (`nodoLecturaGit`), A1: un glob entre corchetes con un espacio citado no se marca (`guardrails/hook-shell.mjs`), y la excepción deja pasar una opción de `git grep` que ejecuta un archivo.
- Devuelto: defecto — tramo 1 — `guardrails/hook-decidir.mjs` (`llaveProtegida`): tiempo exponencial con muchas llaves; el hook deja de responder.
- Devuelto: omision — tramo 1 — `docs/reglas-deny.md` y `AGENTS.md`: sin las reglas amplias, más opciones globales de Git dependen solo del hook local de las que se nombran.
- Recomendación: reducir el cambio a A3 y A6 y dejar el resto como en `main`.
