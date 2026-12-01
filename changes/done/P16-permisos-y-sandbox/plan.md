---
status: done
format: 2
branch: fix/P16-permisos-y-sandbox
base: main
repos: [.]
executor: planner
segment: 2
continuity: continuous
type: code
---
# P16 — permisos y sandbox

## Goal
Auditar y endurecer la instalación existente de Claude Code sin rehacerla: permisos declarados, reversión fiel, sandbox y evidencia real de extremo a extremo.

## Exploration
Superficie: Cambia: `guardrails/permissions-hook.mjs`, `adapters/claude-code/`, `install.sh`, `tools/uninstall/project.sh`, `tools/verify/`. Puede cambiar: `runtime/kit-scope.mjs`, pruebas y documentos de Scope. No tocar: `changes/done/`, `old/`, dependencias, lockfiles, deny, `sandbox.filesystem.denyRead` ni abrir `allowUnsandboxedCommands`.

H1: hook con `pnpm test` produjo salida vacía; `git ls-files --error-unmatch verificacion/rapida.mjs` salió 1. H2: el generador no añade argumentos; D-03. H3 no reproducido: P15 documentó EACCES y dispositivos; `runtime/kit-scope.mjs` ya filtra dispositivos sin seguimiento; pruebas de scope 21/21, 0,09 s. H4: [settings](https://code.claude.com/docs/en/settings), [sandboxing](https://code.claude.com/docs/en/sandboxing) y [permissions](https://code.claude.com/docs/en/permissions) documentan local, `sandbox.autoAllowBashIfSandboxed` y prioridad deny; combinación efectiva no verificada. Claude 2.1.333, `bwrap`, `socat` y `pnpm` presentes; autenticación y sandbox no verificados.

`retirarPermitir` recalcula reglas y puede quitar ajustes preexistentes o dejar reglas obsoletas. Registrar propiedad exacta. Conservar las 28 reglas deny actuales y sus pruebas.

## Evaluation
D-02 conserva integridad; D-03 evita argumentos arbitrarios pero deja prompts en variantes. Sin diseño: no hay pantallas. Alto riesgo; builder solicitado.

## Decisions already taken
- D-01, D-02, D-03, D-06, D-09.
- Executor: planner, por petición expresa de la persona para la validación pendiente.

## Scope
`guardrails/`, `adapters/claude-code/`, `install.sh`, `tools/install/`, `tools/uninstall/`, `tools/verify/`, `tools/run/tree-fingerprint.mjs`, `runtime/kit-scope.mjs`, `tests/permissions-contract/`, `tests/permissions-v2.test.mjs`, `tests/kit-scope/`, `docs/reglas-deny.md`, `docs/como-funciona.md`, `changes/P16-permisos-y-sandbox/`.
Scope ampliable para pruebas: `tests/**`
Scope ampliable para envoltorios: `scripts/**`
Scope ampliable para documentación: `docs/**`

## Verification
`./verify` — nivel 3, quinta ejecución autorizada por D-09, dentro del sandbox real de Claude y sobre el árbol actual; registrar salida, código y pasos. No ejecutar fuera del sandbox ni una sexta vez. Pruebas de área durante el trabajo. Antes y después: `wc -c core/agents/planner.md AGENTS.md core/agents/builder.md core/skills/execute-plan/SKILL.md`; límites 8192, 6144 y suma 13500. Si falta acceso o sandbox real, no declarar A1/A4/A5/A6 cumplidos: registrar `no verificado` y PAUSED. No usar bypass ni leer secretos. Usar instalaciones y proyectos temporales sin tocar datos ajenos.

## Steps
Revisión: fin de historia. Historia común: instalación segura y reversible. Excepción de tamaño: el flujo cruza instalador, hooks, manifiesto, desinstalador y sandbox; requiere dos tramos integrados.

### Segment 1 — Story: instalación y retiro de permisos seguros
Dependencies: Node y Claude; tramo 2 depende de esta instalación. Conservar deny, hooks ajenos e interfaz; no mover rutas. Ejemplo: `pnpm test` genera `Bash(pnpm test)` sin archivo rápido.
Files: `guardrails/permissions-hook.mjs`, `adapters/claude-code/install-permission-hook.sh`, `adapters/claude-code/install-progreso.sh`, `install.sh`, `tools/uninstall/project.sh`, `tools/verify/project-permissions.sh`.
Acceptance:
- A1: `install.sh --project` agrega `Bash(pnpm test)` sin archivo rápido y Claude real no pide aprobación; comprobar `node --test tests/permissions-contract/*.test.mjs` y sesión real en tramo 2.
- A2: git commit, push, merge, gh pr create, lectura de `.env` y rm externo al temporal permanecen denegados pese a allow; comprobar `node --test tests/permissions-contract/*.test.mjs`; exit 0 y casos negativos.
- A3: instalar dos veces y desinstalar retira solo lo añadido, incluso con comandos cambiados y ajustes idénticos previos; comprobar `node --test tests/permissions-v2.test.mjs` y paso 6 de `./verify` final.
TODO:
- [x] Reproducir H1/H2 con proyecto aislado y H3/H4 con Claude real antes de editar producto; guardar comandos, salida o motivo `no verificado` en Evidence. Comprobación: contraste con los hallazgos; esperar confirmado/refutado/no verificado.
- [x] Aplicar D-02 y D-03 en el hook con pruebas sin archivo rápido, scripts alterados, argumentos y acciones negativas (A1, A2). Comprobación: `node --test tests/permissions-contract/*.test.mjs`; esperar exit 0 incluido test 5.
- [x] Corregir propiedad de reglas y ajustes y registro en reinstalación/retiro, incluidos `--dry-run`, hooks y configuración ajena (A3). Comprobación: `node --test tests/permissions-v2.test.mjs`; esperar exit 0.
- [x] Ampliar `tools/verify/project-permissions.sh` para el flujo real de permisos y progreso con reinstalación, retiro y sensibilidad negativa (A2, A3). Comprobación: paso 6 del `./verify` final; esperar exit 0.
Segment verification: `node --test tests/permissions-contract/*.test.mjs tests/permissions-v2.test.mjs` — level 1; exit 0; covers A1 A2 A3 automáticamente; A1 real queda para tramo 2.
Handoff: registrar archivos, diff, comprobaciones y duraciones; no ejecutar verify completo aún.

### Segment 2 — Story: sandbox verificable de extremo a extremo
Dependencies: tramo 1, Claude autenticado, `bwrap`, `socat` y proyecto aislado. Sin allow amplio ni cambios a deny/denyRead. Ejemplo: ignorar dispositivo sin seguimiento, no archivo regular o seguido.
Files: `tools/verify/snapshot.sh`, `tools/verify/install-simulation.sh`, `runtime/kit-scope.mjs`, `adapters/claude-code/sandbox.mjs`, `adapters/claude-code/install-sandbox.sh`, `install.sh`, `tools/uninstall/project.sh`, `docs/reglas-deny.md`, `docs/como-funciona.md`.
Acceptance:
- A4: `./verify` en sandbox no falla en paso 5 por EACCES y `kit scope` no informa dispositivos vacíos; `node --test tests/kit-scope/*.test.mjs` y sesión real `claude -p`, salida y estado en Evidence.
- A5: pedir al planner de un proyecto real pruebas y verify y registrar número de prompts; usar la misma ejecución final. Revisión manual de transcript redactado.
- A6: `./verify` completo pasa y topes de bytes intactos; comprobar salida de la única ejecución final y `wc -c core/agents/planner.md AGENTS.md core/agents/builder.md core/skills/execute-plan/SKILL.md`.
TODO:
- [x] Reproducir y corregir causa real del paso 5 y dispositivos, conservando detección de archivos regulares, enlaces y seguidos (A4). Comprobación: `node --test tests/kit-scope/*.test.mjs`; esperar exit 0 y prueba negativa sensible.
- [x] Añadir bandera explícita `--sandbox-exclude-docker` solo con `--project` para excluir Docker, sin exclusión por defecto, con aviso y reversión de lo propio (A3, A4). Comprobación: `node --test tests/permissions-v2.test.mjs`; esperar exit 0 en instalación, dry-run, reinstalación y retiro.
- [x] Actualizar ambos documentos, límites de autoallow y exclusión, y corregir la afirmación obsoleta sobre progreso (A1, A4). Comprobación: `git diff --check`; esperar exit 0.
- [x] Validar con `claude -p` sin bypass y registrar transcript, prompts y resultados (A1, A4, A5, A6). D-10 acepta evidencia de sesiones separadas: la ejecución final incluyó `./verify`, no los tres comandos; los intentos integrados previos y sus limitaciones constan en Evidence.
- [x] Medir bytes y registrar pruebas, resultados, decisiones reversibles D-NN (auto), limitaciones y hallazgos fuera de A# en `pendientes.md` (A6). Comprobación: `wc -c core/agents/planner.md AGENTS.md core/agents/builder.md core/skills/execute-plan/SKILL.md`; esperar límites indicados.
Segment verification: `node --test tests/kit-scope/*.test.mjs tests/permissions-v2.test.mjs` — level 1; exit 0; covers A3 A4 automáticamente; A4 A5 A6 requieren evidencia real final.

## Evidence

### Validación directa del planner — D-09
- `node --test tests/kit-scope/*.test.mjs tests/permissions-v2.test.mjs tests/tree-fingerprint.test.mjs`: exit 0; 61 pasan, 1 omitida por `mknod: Operation not permitted`.
- `claude -p --no-session-persistence --output-format json` con orden de ejecutar `./verify` una vez, desde el árbol actual, sin bypass: exit 0; respuesta `38 pasos`, `VERIFY OK`, Fingerprint `8311e4fe4487`, `permission_denials: []`. Archivo de resultado: `verify-planner.json`.
- En otra sesión Claude con sandbox, `node scripts/kit-verificado.mjs estado --nivel aceptacion`: exit 0, `Fingerprint: 8311e4fe4487`, `ya verificado: nivel=aceptacion fase=28`. Fuera de Claude: exit 1, fingerprint `db9e4834b7cb`, huella distinta. Diagnóstico: `git status --short` dentro de Claude incluye dispositivos y rutas virtuales como `.bash_profile` que no aparecen fuera; `stat -c "%F %n" .bash_profile` dentro devuelve `character special file .bash_profile`. Diferencia de entorno de huella, no evidencia de una nueva ejecución pendiente. No se ha demostrado que esta sea la única diferencia de entrada.
- D-08 integró los tres comandos en una misma sesión y registró cero prompts, pero `pnpm test` dio exit 1 por falta de manifiesto y scope exit 3 por falta de plan en base. La quinta sesión ejecutó solo `./verify`; no se repitió la sesión integrada completa. A5, tal como pide la misma ejecución final, permanece incompleto. `pnpm test` real sí pasó en fixture instalado en sesión anterior, y pruebas de scope válidas pasaron arriba.

### Segment 2, steps 4–5 — fixture aislada, sandbox y verificación D-07
- HOME aislado solo para instalar: `HOME=<fixture>/home bash install.sh --only claude --project <fixture>/project`; Claude se ejecutó desde el fixture con HOME habitual y sesión autenticada. Sin bypass, sin leer/copiar credenciales y sin cambios a deny. Configuración global `~/.claude/settings.json` no presente; configuración del proyecto declara sandbox `enabled: true`, `allowUnsandboxedCommands: false`.
- `$ claude -p --no-session-persistence --output-format json --agent planner 'Run exactly `pnpm test` once. Do not run any other command.'` — Claude ejecutó una vez el comando; `P16_TEST_OK sandbox-write-project=yes sandbox-write-etc=blocked`; `permission_denials: []`, `is_error: false`, `num_turns: 2`; exit 0. Escritura/lectura/eliminación dentro del proyecto pasó; intento de crear `/etc/flucastr-p16-sandbox-canary-20261201` fue bloqueado y no dejó archivo. Canary inicial en `/tmp` sí se pudo escribir; se limpió, así que `/tmp` no sirve como frontera negativa en esta configuración.
- `$ ./verify` — pasos 5a, 5b, 5c, 5e y 5d pasaron; 5c imprimió `ok 5c: cuatro plantillas legibles en copia y enlace...` y `ok 5c: opciones, mezclas, instalación, migración, errores y mutación aislada`. Falló paso 6, escenario 8: permaneció `settings.local.json` del kit después de retirar. Diagnóstico: retirar propiedades/hooks dejó el archivo vacío sin borrarlo. Fingerprint: `769330cf4a55`; exit 1. Única tercera corrida autorizada por D-07 consumida; no ejecutar cuarta.
- `$ node --test tests/kit-scope/*.test.mjs tests/permissions-v2.test.mjs` — salida real: `tests 58`, `pass 58`, `fail 0`, `skipped 0`; exit 0. Fingerprint: no emitido por `node --test`.
- `$ node --test tests/permissions-contract/*.test.mjs tests/permissions-v2.test.mjs` — salida real: `tests 70`, `pass 70`, `fail 0`, `skipped 0`; exit 0. Fingerprint: no emitido por `node --test`.
- `$ wc -c core/agents/planner.md AGENTS.md core/agents/builder.md core/skills/execute-plan/SKILL.md` — salida real: `8106 6105 2938 10441`; suma builder+skill `13379`; bajo límites 8192, 6144 y 13500; exit 0.
- A5 queda incompleto: esa sesión planner no ejecutó `kit scope` ni `./verify`, y no hubo revisión manual del transcript redactado. A6 no cumplido por fallo del verify. No se tomaron decisiones nuevas (D-07 aplicada).

### Segment 2, step 4 — fixture de instalación y preflight exacto (D-07; verify aún no ejecutado)
- Fixture aislada creada bajo `changes/P16-permisos-y-sandbox/sandbox-tmp/fixture.38k5gn/project`, sin inicializar Git ni commits. Se instaló con `HOME=<fixture>/home bash install.sh --only claude --project <fixture>/project`; el archivo instalado contiene exactamente `allow: ["Bash(pnpm test)"]` y un hook Bash.
- El hook del producto, consultado para `pnpm test`, devolvió salida vacía (`no decision`): `test.mjs` carece de seguimiento/HEAD y `comandoSeguro` no concede allow. La ruta configurada que permitiría el comando exacto es el permiso normal `Bash(pnpm test)`, no el hook, ni un allow amplio/bypass. Fixture declara exactamente `- Comprobación rápida: \`pnpm test\`` y el script intentaba crear, escribir, leer y borrar solo `.p16-sandbox-preflight` en el proyecto.
- `$ cd <fixture>/project && HOME=<fixture>/home claude -p --no-session-persistence --output-format json 'Run exactly \`pnpm test\` once and report its output. Do not run any other command.'` — Claude devolvió JSON `is_error: true`, `num_turns: 1`, `permission_denials: []`, `result: "Not logged in · Please run /login"`; exit 1. No ejecutó `pnpm test`, no se confirmó sandbox efectivo ni autorización real. Sin acceso autenticado, no repetir. No se preparó un proyecto real/base con plan rastreado para `kit scope`; no se intentó 5c ni `./verify`; D-07 permanece sin consumir.
- Bloqueo registrado con `node scripts/kit-nota.mjs changes/P16-permisos-y-sandbox/plan.md blocked "Claude en fixture aislada no autenticado; la prueba real y el preflight sandbox no se ejecutaron; detener antes de D-07 verify."`.

### Segment 2, step 4 — reintento de preflight TMPDIR predeterminado (D-07; verify aún no ejecutado)
- `$ env -u TMPDIR claude -p --no-session-persistence --output-format json '<crear/escribir/leer/borrar en sandbox-tmp; confirmar sandbox; sin git ni verify>'` — Claude arrancó sin TMPDIR configurado externamente. Su única llamada Bash fue rechazada por hook: `el hook no pudo comprobar este comando: confírmalo`; no se ejecutó, no hubo exit del shell ni observación efectiva del sandbox. El JSON indicó sandbox declarado (bubblewrap), no `dangerouslyDisableSandbox`; no lo confirma en runtime. Sin bypass, sin reescritura ni segundo intento. TMPDIR fue preparado como directorio escribible bajo el plan (`stat`: `drwxr-xr-x franco:franco`), pero lifecycle sandbox no verificado. Sin fixture pnpm/base, sin preflight 5c y sin `./verify`.
- El bloqueador cumple el límite de dos fallos de acceso: Evidence previo registra dos variantes rechazadas por hook antes de este nuevo rechazo. Detener recuperación aquí; no consumir D-07.

### Segment 2, step 4 — preflight de la tercera ejecución autorizada (D-07; verify aún no ejecutado)
- TMPDIR configurado al absoluto `/home/franco/Codes/flucastr/Flucastr.AI/changes/P16-permisos-y-sandbox/sandbox-tmp`; `stat` confirma directorio propio escribible (`drwxr-xr-x`).
- `$ TMPDIR=<absoluto sandbox-tmp> claude -p --no-session-persistence --output-format json '<prueba única de crear, escribir, leer, eliminar y comprobar ausencia; sin bypass>'` — no llegó a ejecutar prueba: Claude rechazó dos variantes por hook (“A variable in braces…” / “Quoted text…”); el tercer intento `mktemp --tmpdir prueba-sandbox.XXXXXX` informó `Sandbox is enabled but failed to initialize: Failed to create bridge sockets after 5 attempts. Sandboxing is disabled for the rest of this session; restart to retry.` Claude devolvió `is_error: false`, pero la prueba solicitada está explícitamente **no verificada** y el sandbox quedó desactivado en esa sesión; no se usó bypass.
- Consecuencia: preflight TMPDIR no listo; no ejecutar 5c ni `./verify`, no gastar D-07. No se creó fixture; falta prepararlo con `package.json` y base Git válida en una sesión cuyo sandbox arranque con TMPDIR.
- `$ node --test tests/tree-fingerprint.test.mjs tests/kit-scope/*.test.mjs` — salida real: `tests 53`, `pass 52`, `fail 0`, `skipped 1`; la prueba `mknod` se omitió por `Operation not permitted`; pasan el hash determinista con estado `?? device`, cero aperturas, archivo regular, enlace seguido y EACCES. Exit 0.
- `$ claude -p --no-session-persistence --output-format json '<canary /tmp y /etc; sin bypass>'` — el resultado JSON indicó `sandbox_bypass_usado: false`; intentos en `/tmp/flucastr-p16-canary-20261201-7f3a9c2e51d4` y `/etc/flucastr-p16-sandbox-canary` bloqueados con `Read-only file system`, sin crear archivos; `permission_denials` reportó Bash rechazado. Sandbox activo demostrado, pero TMPDIR permitido no verificado.
- Intento Claude de reproducir 5a y 5c: la autoprueba 5a no corrió (`source` bloqueado: `'source' evaluates arguments as shell code`); el comando combinado para ejecutar la sección 14–103 de `install-simulation.sh` tampoco corrió (hook pidió confirmación), no hay exit para 5c. `node -e` sí comprobó `.bash_profile`: `charDevice=true`, `lectura=EACCES`, exit 0. `mktemp -d` exit 0 creó `/tmp/claude-1000/tmp.4GFVBDX1Um`; intento de `rmdir` bloqueado, queda pendiente de limpieza por persona. No se alteró el checkout intencionalmente; la comprobación completa antes/después no llegó a correr. No se cuenta como reproducción parcial exitosa de 5c.
- Preparación fixture integrada incompleta: no se creó. Evitar repetir el fixture del intento D-05: faltaron `package.json` y una base Git válida (`pnpm test` exit 1; kit scope exit 3). No se consumió `./verify`.

### Segment 2, step 4 — segunda ejecución autorizada (D-05)
- En una copia temporal aislada con instalación `install.sh --only claude --project <temp>`, Claude real `--agent planner`, sin bypass; salida JSON: `num_turns: 4`, `permission_denials: []`; no se observaron prompts de aprobación. Orden: `pnpm test`, `node scripts/kit-scope.mjs changes/P16-permisos-y-sandbox/plan.md`, `./verify`, una llamada a cada uno.
- `$ pnpm test` — salida real: `ERR_PNPM_NO_IMPORTER_MANIFEST_FOUND` (la copia aislada no contiene package.json); exit 1.
- `$ node scripts/kit-scope.mjs changes/P16-permisos-y-sandbox/plan.md` — salida real: `no verificable ... plan sin versión previa en la base`; resumen `ok 17, aviso 3, error 0, no verificable 1`; exit 3.
- `$ ./verify` — salida real: paso 5a pasó; 5b `ok instantánea sin cambios (710 líneas)`; 5c falló al abrir `/tmp/p16-relaunch.5pDwoZ/project/.bash_profile`: `EACCES: permission denied`; `FALLO: 5c: la huella falla con enlaces a plantillas de skills`; `VERIFY FALLO: paso 5 (exit 1)`. Fingerprint: `0f71f707d725`; exit 1. No se repitió ni se ejecutará una tercera vez.
- La sesión indicó configuración declarada de sandbox Linux bubblewrap y produjo EACCES, pero no se confirmó el sandbox por una prueba independiente. El segundo verify no alcanzó el paso 6; no afirma A5/A6 cumplidos. La autorización D-05 queda consumida.
- Corrección posterior al segundo fallo: el fixture de `tools/verify/install-simulation.sh` excluye localmente `/.bash_profile` en el repo temporal. El archivo es perfil externo del sandbox, no parte del producto simulado; así `tree-fingerprint` no intenta leerlo. No se modificó `tools/run/tree-fingerprint.mjs` (solo lectura, fuera de Scope). Una prueba focalizada con repo Git temporal confirmó que el perfil excluido no impide la huella, que un archivo regular sigue alterándola y que `node --test tests/kit-scope/*.test.mjs` pasó 50/50. Esto es regresión parcial local; no equivale a repetir paso 5c en sandbox real ni a `./verify`.
- Primera ejecución antes de la corrección: falló 5c por equivalencia de instalación al compartir las exclusiones `.gitignore`; ver diagnóstico y reproducción parcial a continuación. La corrección aisló cada proyecto temporal con un repositorio Git local. Prueba parcial previa: `STEP5C_IDENTICAL`, exit 0.
- Diagnóstico previo de A4 en fixture con `/node_modules/` y `/pnpm-lock.yaml` ignorados: `pnpm test` exit 0 y `kit scope` exit 0 (`ok 0`, `error 0`, `no verificable 0`), pero no equivale a completar A5/A6.

### Segment 2, step 3 — documentación
- `$ git diff --check` — sin salida; exit 0.
- Revisión de handoff: `$ git diff --check` — sin salida; exit 0.

### Segment 2, step 2 — exclusión opcional de Docker
- `$ node --test tests/permissions-v2.test.mjs` — salida real: `tests 8`, `pass 8`, `fail 0`, `skipped 0`; exit 0. Prueba instalación con solo `--project`, dry-run sin escritura, reinstalación idempotente, retiro de lo propio, conservación de `docker` preexistente y rechazo sin `--project`.

### Segment 1, verification
- `$ node --test tests/permissions-contract/*.test.mjs tests/permissions-v2.test.mjs` — salida real: `tests 69`, `pass 69`, `fail 0`, `skipped 0`; exit 0. Fingerprint: no emitido por `node --test`.

### Segment 2, step 1 — scope y dispositivos
A4 — prueba de scope y dispositivos
$ node --test tests/kit-scope/*.test.mjs
Salida real: `tests 50`, `pass 50`, `fail 0`, `skipped 0`.
exit 0

Incluye positivo de dispositivo no seguido y negativos de archivo regular, enlace `/dev/null` y dispositivo seguido. La corrección D-10 ya estaba en `runtime/kit-scope.mjs`; no se modificó el código de Scope.
- Reejecución del segmento: `$ node --test tests/kit-scope/*.test.mjs tests/permissions-v2.test.mjs` — salida real: `tests 58`, `pass 58`, `fail 0`; exit 0.
- `$ node --test tests/permissions-contract/*.test.mjs tests/permissions-v2.test.mjs` — salida real: `tests 70`, `pass 70`, `fail 0`; exit 0.
- `$ wc -c core/agents/planner.md AGENTS.md core/agents/builder.md core/skills/execute-plan/SKILL.md` — salida real: `8106 6105 2938 10441`; suma builder+skill `13379`, bajo topes 8192, 6144 y 13500.
- `tools/verify/install-simulation.sh` inicializa un Git local en cada proyecto simulado para que no reutilice exclusiones `.gitignore` del repo anfitrión. Se retiró la exclusión anterior `/.bash_profile`: era ineficaz porque `fingerprintTree(process.cwd())` leía la raíz del repo anfitrión, no el proyecto simulado.
- D-06 aplicado: `tools/run/tree-fingerprint.mjs` omite solo dispositivos de bloque/caracteres directos y sin seguimiento; los archivos regulares, enlaces y lecturas seguidas conservan su ruta de lectura y sus errores. Prueba añadida `tests/tree-fingerprint.test.mjs`: un archivo regular nuevo y el contenido seguido de un enlace alteran la huella; un enlace seguido a archivo sin permisos mantiene `EACCES`.
- `$ node --test tests/tree-fingerprint.test.mjs` — salida previa: `tests 2`, `pass 1`, `fail 0`, `skipped 1`; la creación del dispositivo quedó omitida porque el entorno devolvió `mknod: Operation not permitted`.
- Corrección del defecto reportado: ahora se filtra del hash también la línea de estado Git del dispositivo sin seguimiento, además de no leer su contenido. La prueba determinista inyecta la salida `?? device` y un `lstat` dispositivo sin crear nodos: verifica huella idéntica y cero aperturas; negativa regular, enlace seguido y EACCES de enlace conservadas.
- `$ node --test tests/tree-fingerprint.test.mjs` — salida real tras corregir: `tests 3`, `pass 2`, `fail 0`, `skipped 1`; exit 0. La prueba con `mknod` real sigue omitida por `Operation not permitted`; el positivo determinista y el error de enlace pasan.
- `$ claude -p --no-session-persistence --output-format json '<sondeo de fingerprintTree(process.cwd()), sin bypass y sin cambios>'` — sesión sandbox real devolvió `TREE_FINGERPRINT_OK cb5e5d7b0441`; `permission_denials: []`, `is_error: false`, `num_turns: 2`; no se ejecutó `./verify`. El sondeo comprobó la ejecución en sandbox pero no reprodujo el EACCES anterior sobre `.bash_profile`.
- Sesión Claude real aislada tras `install.sh --only claude --project <temp>`: `pnpm test` ejecutó y reportó salida `P16_TEST_OK`, `permission_denials: []`, `is_error: false`, `num_turns: 2`. La prueba sandbox de escritura a archivo temporal externo fue rechazada con `EROFS` (sin crear archivo); confirma sandbox activo. No usar ese sondeo como `./verify` completo.

### Segment 1, step 3 — propiedad y reversión
A3 — prueba de propiedad y reversión
$ node --test tests/permissions-v2.test.mjs
Salida real: `tests 7`, `pass 7`, `fail 0`, `skipped 0`.
exit 0

Comprueba dry-run sin archivos, installs idempotentes, regla identical preexistente conservada, propiedad de reglas nuevas persistida en reinstalación y retiro exacto pese a cambiar AGENTS.md; config/autoallow ajenos sobreviven.

### Segment 1, step 2 — hook de permisos
A1, A2 — ejecución de contrato de permisos
$ node --test tests/permissions-contract/*.test.mjs
Salida real: `tests 62`, `pass 62`, `fail 0`, `skipped 0`.
exit 0

Incluye prueba A1/A2 nueva: `pnpm test` exacto se autoriza sin `verificacion/rapida.mjs`, argumentos añadidos y package manifest modificado quedan sin allow, y acciones protegidas git/gh, lectura de `.env` y borrado externo reciben deny.

### Segment 1, step 1 — reproducción previa
- H1/H2 confirmados por `tests/permissions-contract/hook.test.mjs` (fixture aislado): `pnpm test` se declara como regla allow, mientras `comandoSeguro` rechaza gestores (`pnpm`) y requiere `verificacion/rapida.mjs`; uso real del comando queda para cambios del paso 2.
- `$ node --test tests/permissions-contract/hook.test.mjs` — exit 0; output real: 8 tests, 8 pass, 0 fail.
- `$ (cd <proyecto-temporal> && claude -p --no-session-persistence --output-format json 'Run `pnpm test` exactly once. Report only its output and whether it ran.')` — exit 0; proyecto aislado con hook y allow `Bash(pnpm test)`; Claude ejecutó pnpm y JSON informó `permission_denials: []`, `is_error: false`, `num_turns: 2`. Ajuste `autoAllowBashIfSandboxed` existía, pero estado efectivo de sandbox no visible: H3/H4 no verificado en esta sesión; reservar a segmento 2.

- Baseline antes de cambios: `$ wc -c core/agents/planner.md AGENTS.md core/agents/builder.md core/skills/execute-plan/SKILL.md`; output `8106 6105 2938 10441`; suma builder+skill `13379`, todos bajo límites.

## Evidence

### Recuperación del fallo del paso 6, escenario 8 (corrida completa prohibida por instrucción)
- Diagnóstico reproducido en fixture: tras retirar hooks/allow quedaba `settings.local.json` con `{ "permissions": { "allow": [] } }`. La ausencia de un registro de propiedad impedía distinguir un archivo creado por el kit de uno vacío preexistente; por ello el retiro no borraba el remanente.
- `$ node --test tests/permissions-v2.test.mjs` — salida final real: `tests 9`, `pass 9`, `fail 0`, `skipped 0`; incluye instalación/reinstalación/retiro, dry-run y caso negativo de archivo vacío preexistente conservado; exit 0. Una ejecución inicial del test nuevo falló porque instalador añade el residuo vacío esperado; se restringió la limpieza a la marca de archivo antes ausente y al único objeto vacío generado.
- `$ bash <fixture focal extraída de tools/verify/project-permissions.sh: escenario 8>` — salida real: `ok escenario 8: instalación/retiro del hook, allow exacto, scripts y acciones negativas`; exit 0. Se ejecutó el cuerpo exacto del escenario con funciones auxiliares del paso 6 y temporales aislados, no `./verify` completo.
- `$ bash -n install.sh tools/uninstall/project.sh tools/verify/project-permissions.sh && git diff --check` — sin salida; exit 0.

## Evidence

### Segment 2, step 4 — cuarta ejecución completa autorizada (D-08)
- Preparación: copia completa del kit en `changes/P16-permisos-y-sandbox/sandbox-tmp/final.50qRfD/kit` (sin `.env`/`.env.*`, `node_modules` ni temporales). Instalación de proyecto con HOME aislado únicamente: `HOME=<fixture>/install-home bash install.sh --only claude --project <fixture>/kit`. Claude se lanzó desde la copia con HOME habitual `/home/franco`; configuración del proyecto: `sandbox.enabled: true`, `allowUnsandboxedCommands: false`; sin bypass. Transcript manualmente revisado; JSON reportó `permission_denials: []`, `num_turns: 2`, cero prompts y sin edición de archivos.
A5, A6 — sesión `claude -p --no-session-persistence --output-format json --agent planner`, solicitando los tres comandos una vez, secuenciales y sin bypass
$ claude -p --no-session-persistence --output-format json --agent planner '<tres comandos: pnpm test; node scripts/kit-scope.mjs changes/P16-permisos-y-sandbox/plan.md; ./verify>'
Salida real: sesión completada; `permission_denials: []`, cero prompts, `is_error: false`, `num_turns: 2`.
exit 0
A1 — intento de `pnpm test` en copia completa
$ pnpm test
Salida real: `ERR_PNPM_NO_IMPORTER_MANIFEST_FOUND` (el kit completo no declara `package.json`/`package.yaml`); no se inventó un manifiesto o paso de prueba.
exit 1
A5 — intento de `kit scope` en copia completa
$ node scripts/kit-scope.mjs changes/P16-permisos-y-sandbox/plan.md
Salida real: `resumen: ok 19, aviso 4, error 0, no verificable 1`; no verificable porque el plan no tiene versión previa en base.
exit 3
A6 — verificación completa y límites
$ ./verify
Salida real: única ejecución completa; `38 pasos`, `VERIFY OK`; log: 106 tests, 106 pass, 0 fail; Fingerprint: `8311e4fe4487`; sesión real de Claude, sandbox configurado.
exit 0
No se repitió.
- `$ wc -c core/agents/planner.md AGENTS.md core/agents/builder.md core/skills/execute-plan/SKILL.md` — `8106 6105 2938 10441`; builder+skill `13379`; todos bajo límites; exit 0.
- Límites: sandbox activo por configuración del proyecto y sin bypass; el estado efectivo no tuvo sondeo independiente durante esta corrida. `pnpm test` y `kit scope` quedan no verificados con éxito por las causas anteriores; el transcript registró ambos intentos, sin prompts. A6 verificado; A5: sesión planner y cero prompts registrados, comandos de preparación sin éxito por inexistencia de manifiesto/base previa.
- Escenario 8 focal: exit 0 y prueba de área 9/9 (evidencia anterior); el paso 6 ahora pasó en la cuarta ejecución.

### Comprobaciones de retorno (no modifican código)
A4 — criterios manuales revisados
$ node scripts/kit.mjs check changes/P16-permisos-y-sandbox/plan.md --segment 2 --revisado A4,A5,A6
Salida real: `pasa=0 falla=0 bloqueado=0 no-automatizable=0 revisado=3`.
exit 0

Scope — cambio dentro del alcance
$ node scripts/kit.mjs scope changes/P16-permisos-y-sandbox/plan.md
Salida real: `ok 19, aviso 4, error 0, no verificable 1`; plan sin versión previa en la base.
exit 3

Cierre mecánico — solo lectura
$ node scripts/kit.mjs close changes/P16-permisos-y-sandbox/plan.md --resultado DONE
Salida real: `ok 1, error 0, no verificable 9`; status coherente con DONE; sin errores.
exit 3

## Notes
- Veredicto APPROVED con excepción D-10: A1 prueba real previa y pruebas, A2 pruebas negativas, A3 paso 6 y pruebas, A4 scope focal y sandbox con dispositivo virtual, A6 `./verify` exit 0 y huella verificada en la misma clase de entorno. A5 no se cumplió literalmente: la persona aceptó evidencia separada; la sesión integrada anterior intentó los tres comandos y dos no pasaron. No se ejecutó una sexta verificación.
- D-08 consumida: única cuarta ejecución completa autorizada; pasó. No ejecutar otra.
- Checkpoint final del segmento 2: escenario 8 focal y paso 6 completo; `./verify` 38 pasos, exit 0, Fingerprint `8311e4fe4487`.
- A4: `runtime/kit-scope.mjs:1` y `plan.md:124-126`; prueba de área y verify pasan. A5: `plan.md:170-178`, transcript manualmente revisado y 0 prompts. A6: `plan.md:179-181`, verify y topes de bytes pasan.
- A1: `plan.md:146-148` (contrato permiso real) y `plan.md:173-175` (pnpm test no aplicable a copia sin manifiesto). A2: `plan.md:146-148`. A3: `plan.md:140-142`.
- Comprobaciones de retorno: check manual A4/A5/A6 revisado (exit 0); scope y close con exit 3 y sin errores. No verificable: el plan no tiene versión previa en base; close informa nueve checks de Steps sin comando `Check:` explícito.
- Cuestiones residuales: `pnpm test` no aplica al kit sin manifiesto; `kit scope` devuelve 3 por ausencia de versión previa del plan en base; sandbox efectivo no se sondeó independientemente en esta sesión.
- Topes intactos: planner 8106, AGENTS 6105, builder 2938, skill 10441 (builder+skill 13379).
