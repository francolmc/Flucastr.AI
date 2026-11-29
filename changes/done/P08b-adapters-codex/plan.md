---
status: done
format: 2
branch: feature/P08b-adapters-codex
base: main
repos: [.]
executor: builder
segment: 2
type: code
---
# P08b — Adaptador Codex

## Goal
Confirmar instalación de agentes y skills de Codex, habilitar la espera alternativa de subagentes y comprobar cinco corridas reales.

## Exploration
- Un repositorio, según AGENTS.md. P01 presente: `scripts/kit-await.mjs` y `core/contracts/termination.md` existen.
- `install.sh`: `CODEX_DIR=${CODEX_HOME:-$HOME/.codex}` y `CODEX_SKILLS=$HOME/.agents/skills`; `adapters/codex/install-agent.sh` genera `$CODEX_DIR/agents/<nombre>.toml`. `agent.mjs` genera `name`, `description` y `developer_instructions`.
- [Subagentes de OpenAI](https://learn.chatgpt.com/docs/agent-configuration/subagents): agentes en `~/.codex/agents/` o `.codex/agents/`, tres campos obligatorios, sandbox y aprobación heredados. [Skills de OpenAI](https://developers.openai.com/api/reference/cli): `~/.agents/skills/` o `.agents/skills/`. Rutas personales actuales coinciden; descubrimiento con `CODEX_HOME` alternativo: no verificado oficialmente.
- `kit-await` lee `terminacion` en `runs.jsonl`; `kit run` registra el resultado tras revisión. No se encontró observador de término de subagente Codex. Cinco corridas reales: no verificado. `codex-cli 0.172.0` y Node v24.22.1 disponibles.

## Evaluation
Se conserva lo documentado y se incorpora un registro explícito del retorno observado, con revisión final, usando el contrato existente. Un hook automático sería menos manual, pero no hay uno confirmado que observe este retorno.

## Decisions already taken
- D-01, D-02

## Validation
Persona usuaria validó el registro explícito y revisión final. Se omite diseño de experiencia: no hay pantallas nuevas. Cambio no pequeño y dos tramos solicitados: ejecutor builder.

## Scope
Se autoriza editar `tools/verify/codex-launcher.sh` en el tramo 1; `scripts/kit-termino-codex.mjs` y `core/references/planner/codex-waits.md` en el tramo 2; `tests/kit-await/codex.test.mjs` para pruebas del tramo 2; y archivos de `changes/P08b-adapters-codex/`. Excluidos `old/`, `changes/done/` y manipulación manual de `pruebas/.temporales/`. No cambiar rutas sin respaldo oficial. No modificar pruebas de aceptación existentes fuera de alcance.

## Verification
- `./verify` (nivel 3, estimar duración al ejecutar), incluye instalación simulada y `codex execpolicy` en escalón Codex; confirmar en salida/log que no se omitió execpolicy.
- `node --test tests/kit-await/*.test.mjs tests/kit-run/*.test.mjs` (≈ segundos).
- Cinco corridas reales de subagente builder, con evidencia en `changes/P08b-adapters-codex/evidencia-real.md`; si la superficie no permite lanzarlas, registrar lo observado y PAUSED, nunca simular éxito.
- Antes de editar archivos con tope: `wc -c core/agents/planner.md AGENTS.md core/agents/builder.md core/skills/execute-plan/SKILL.md`; respetar topes de AGENTS.md y mantener pruebas de frases literales al moverlas.

## Steps
### Segment 1 — Story: Instalación Codex comprobable
Files: `tools/verify/codex-launcher.sh`
WHEN se instala en HOME temporal THEN agentes y skills quedan en rutas personales documentadas, con campos obligatorios y reglas comprobadas (A1); check `./verify`, salida 0.
Acceptance:
- A1: instalación real en temporal comprueba rutas, contenido TOML y skills; `./verify` y `codex execpolicy` pasan sin omisión. Check: `./verify` — exit 0.
TODO:
- [x] Ampliar `tools/verify/codex-launcher.sh` para comprobar rutas documentadas y tres campos, sin debilitar pruebas existentes (A1). Check: `./verify`; salida 0.
- [x] Registrar comparación de rutas y fuente oficial en `changes/P08b-adapters-codex/evidencia-real.md` (A1). Check: `rg 'agents|skills|openai' changes/P08b-adapters-codex/evidencia-real.md`; coincidencias presentes.
Segment verification: `bash -n tools/verify/codex-launcher.sh` — level 1; exit 0; covers A1 sintaxis; la instalación se acepta con `./verify`.

Tramo 2: [tramo-2.md](tramo-2.md), aprobado.

## Evidence

### A2

$ node --test tests/kit-await/*.test.mjs tests/kit-run/*.test.mjs
ℹ tests 4
ℹ pass 4
ℹ fail 0
ℹ duration_ms 1148.59438
exit 0

$ ./verify
verify: 37 pasos; detalle en pruebas/.temporales/verify.log
no se registra: motivo=huella_cambio
VERIFY OK
exit 0
$ node scripts/kit-verificado.mjs estado --nivel aceptacion
Fingerprint: f909ed596f1e
ya verificado: nivel=aceptacion fase=27
exit 0

### A1

$ rg 'agents|skills|openai' changes/P08b-adapters-codex/evidencia-real.md
- Agentes Codex personales: el instalador escribe en `$CODEX_DIR/agents/`; con `CODEX_HOME` sin definir, `$CODEX_DIR` es `$HOME/.codex`. La documentación oficial confirma `~/.codex/agents/` como ruta personal y `.codex/agents/` como ruta del proyecto: https://learn.chatgpt.com/docs/agent-configuration/subagents
- Skills personales: el instalador escribe en `$HOME/.agents/skills/`. La documentación oficial confirma `~/.agents/skills/` para todos los proyectos y `.agents/skills/` para el proyecto: https://developers.openai.com/api/reference/cli
exit 0

$ ./verify
verify: 37 pasos; detalle en pruebas/.temporales/verify.log
resultado registrado: Fingerprint: d7bbae876168
VERIFY OK
exit 0

$ bash -n tools/verify/codex-launcher.sh
exit 0

### Corrección de rutas de sesión — A3

$ rg --files /home/franco/.codex/sessions/2026/11/29 -g '*01a22706-bb5d-7d82-851b-9aac8ea75203*' -g '*01a22707-ff44-7a23-8685-b74e9228a91d*' -g '*01a22709-29c0-7cb1-8858-9bc72fce8f55*' -g '*01a2270a-235e-7870-a64d-8e554c873237*' -g '*01a2270b-5144-75f1-abd9-a8634015a766*'
/home/franco/.codex/sessions/2026/11/29/rollout-2026-11-29T08-18-02-01a22706-bb5d-7d82-851b-9aac8ea75203.jsonl
/home/franco/.codex/sessions/2026/11/29/rollout-2026-11-29T08-19-25-01a22707-ff44-7a23-8685-b74e9228a91d.jsonl
/home/franco/.codex/sessions/2026/11/29/rollout-2026-11-29T08-20-41-01a22709-29c0-7cb1-8858-9bc72fce8f55.jsonl
/home/franco/.codex/sessions/2026/11/29/rollout-2026-11-29T08-21-45-01a2270a-235e-7870-a64d-8e554c873237.jsonl
/home/franco/.codex/sessions/2026/11/29/rollout-2026-11-29T08-23-02-01a2270b-5144-75f1-abd9-a8634015a766.jsonl
exit 0

$ rg -l 'agent_type.*builder' /home/franco/.codex/sessions/2026/11/29/rollout-2026-11-29T08-18-02-01a22706-bb5d-7d82-851b-9aac8ea75203.jsonl /home/franco/.codex/sessions/2026/11/29/rollout-2026-11-29T08-19-25-01a22707-ff44-7a23-8685-b74e9228a91d.jsonl /home/franco/.codex/sessions/2026/11/29/rollout-2026-11-29T08-20-41-01a22709-29c0-7cb1-8858-9bc72fce8f55.jsonl /home/franco/.codex/sessions/2026/11/29/rollout-2026-11-29T08-21-45-01a2270a-235e-7870-a64d-8e554c873237.jsonl /home/franco/.codex/sessions/2026/11/29/rollout-2026-11-29T08-23-02-01a2270b-5144-75f1-abd9-a8634015a766.jsonl
/home/franco/.codex/sessions/2026/11/29/rollout-2026-11-29T08-18-02-01a22706-bb5d-7d82-851b-9aac8ea75203.jsonl
/home/franco/.codex/sessions/2026/11/29/rollout-2026-11-29T08-23-02-01a2270b-5144-75f1-abd9-a8634015a766.jsonl
/home/franco/.codex/sessions/2026/11/29/rollout-2026-11-29T08-21-45-01a2270a-235e-7870-a64d-8e554c873237.jsonl
/home/franco/.codex/sessions/2026/11/29/rollout-2026-11-29T08-19-25-01a22707-ff44-7a23-8685-b74e9228a91d.jsonl
/home/franco/.codex/sessions/2026/11/29/rollout-2026-11-29T08-20-41-01a22709-29c0-7cb1-8858-9bc72fce8f55.jsonl
exit 0

$ node scripts/kit-await.mjs changes/P08b-adapters-codex/prueba-real-11/plan.md --desde 1795951076649 --tramo 1 --hasta 1
DONE: plan=changes/P08b-adapters-codex/prueba-real-11/plan.md; segment=1; verify=pasa
exit 0

$ node --test tests/kit-await/*.test.mjs tests/kit-run/*.test.mjs
ℹ tests 4
ℹ pass 4
ℹ fail 0
ℹ duration_ms 1120.801563
exit 0

$ ./verify
verify: 37 pasos; detalle en pruebas/.temporales/verify.log
resultado registrado: Fingerprint: f909ed596f1e
VERIFY OK
exit 0

## Notes

- Checkpoint segmento 1: `tools/verify/codex-launcher.sh` comprueba rutas de instalación personal en HOME temporal, igualdad de las skills instaladas y los tres campos requeridos en los TOML. `./verify` pasó con salida 0 y fingerprint `d7bbae876168`; la salida incluyó `codex execpolicy` sin aviso de omisión. `bash -n` pasó. Evidencia A1 quedó en bloques con encabezado, comando sin sangría y `exit 0`. Pendientes: 4 criterios/casillas de segmentos posteriores según la puerta del kit; no se ejecutaron A2/A3 ni se avanzó al segmento 2.
- kit run: revisión APPROVED tras 3 corrida(s) del builder; verify pasó; revisor=gpt-6.1-terra:low.

- APPROVED tramo 1: A1 pasa según D-02; `bash -n` exit 0 y `kit-verificado estado --nivel aceptacion` exit 0, Fingerprint: d7bbae876168.
- kit run: PAUSED (access): PAUSED: plan=changes/P08b-adapters-codex/plan.md; segment=2; motivo=access; hecho=3/4; siguiente=Documentar en `changes/P08b-adapters-codex/evidencia-real.md` el procedimiento con plan mínimo aislado y realizar cinco corridas reales (A3). Check: revisión manual; cinco registros completos y sin credenciales.; no_intentado=las cinco corridas requieren subagentes builder, y el contrato prohíbe llamar a otros agentes.; revisor=gpt-6.1-terra:low.
- kit run: Diagnóstico: clase=entorno; señal=motivo=access; qué hacer=corregir el entorno (espacio, Docker, permisos, navegador, límite de uso o red) y volver a correr kit run; no se gastó ninguna corrida extra

- PAUSED tramo 2: A3 requiere cinco subagentes reales; el builder de `kit run` no puede lanzar agentes. Git: modificados `tools/verify/codex-launcher.sh`, `core/references/planner/codex-waits.md`; nuevos `scripts/kit-termino-codex.mjs`, `tests/kit-await/codex.test.mjs` y carpeta del cambio. A2 pendiente de revisión final; A3 no verificado.

- Recuperación tramo 2: cinco corridas corregidas y resultados en evidencia-real.md; el plan mínimo anterior `type: docs` provocaba la pausa por el diff de este cambio. Revisar los límites explícitos de esa evidencia y completar A3 si corresponde, sin inventar procedencia del TOML.
- Pausa tramo 2: A2 pasó pruebas y `./verify` (Fingerprint: f909ed596f1e). A3 tiene cinco corridas DONE, pero tres no conservan confirmación verificable de selección efectiva del rol builder; la carga del TOML instalado tampoco queda probada. El contrato del builder prohíbe lanzar otros agentes. Reanudar en el TODO A3 de `tramo-2.md` cuando exista evidencia verificable de esa selección y referencia por corrida.
- kit run: PAUSED (access): PAUSED: plan=changes/P08b-adapters-codex/plan.md; segment=2; motivo=access; hecho=3/4; siguiente=Documentar en `changes/P08b-adapters-codex/evidencia-real.md` el procedimiento con plan mínimo aislado y realizar cinco corridas reales (A3); no_intentado=Verificar la selección efectiva del rol builder en cinco corridas, porque el contrato prohíbe lanzar agentes desde esta sesión.; revisor=gpt-6.1-terra:low.
- kit run: Diagnóstico: clase=entorno; señal=motivo=access; qué hacer=corregir el entorno (espacio, Docker, permisos, navegador, límite de uso o red) y volver a correr kit run; no se gastó ninguna corrida extra

- Recuperación tramo 2: registros JSONL de las cinco sesiones confirman `spawn_agent` con `agent_type=builder`; fechas e identificadores en evidencia-real.md. Procedencia exacta del TOML no verificada y señalada. Revisar A3 contra evidencia y completar el tramo sin relanzar subagentes.
- Checkpoint segmento 2: A2 y A3 completos; evidencia A3 enlaza cinco sesiones independientes, planes, retornos, revisiones y registros `kit-await`, y declara no verificada la ruta exacta del TOML. Diff del segmento: referencia del planner, implementación, pruebas y evidencia; suite del segmento pasó (exit 0). `./verify` pasó (exit 0); su ejecución no emitió fingerprint por `huella_cambio`, y el estado posterior confirmó Fingerprint `f909ed596f1e`, nivel `aceptacion`, fase 27. Pendientes en `tramo-2.md`: 0.
- Corrección de A3: Evidence de `tramo-2.md` ahora registra una consulta reproducible de los cinco resultados DONE existentes, la suite del segmento (4/4) y `./verify` (Fingerprint `f909ed596f1e`, exit 0). `kit-check` pasó con A2 y A3 revisados; `kit-scope` no reportó errores, con el plan sin versión base como no verificable. No se relanzaron subagentes.
- kit run: PAUSED (design): paso 2: escribe «Consejo (tramo 2): …» y vuelve a lanzar. Fallo: revisión devuelta tras 2 corridas: [{"archivo":"changes/P08b-adapters-codex/evidencia-real.md","linea":95,"criterio":"A3","descripcion":"Las cinco rutas de sesión de la tabla no corresponden a los archivos reales: los nombres incluyen una fecha y hora entre `rollout-` y el identificador del hilo. Por ejemplo, la referencia de la corrida 11 no existe con el nombre indicado. Corregir las rutas para que la selección del rol pueda verificarse por corrida."}]; revisor=gpt-6.1-terra:low.

- Consejo (tramo 2): En `evidencia-real.md` tabla A3, rutas de sesión omiten fecha/hora: usar los nombres reales que devuelve `rg --files ~/.codex/sessions/2026/11/29 -g '*<hilo>*'` para los cinco hilos; comprobar existencia y selección `agent_type=builder`. Mantener evidencia y ejecutar las verificaciones exigidas.
- Checkpoint segmento 2: corregidas las cinco rutas de sesión con fecha/hora y comprobadas su existencia y selección `agent_type=builder`; A2 y A3 pasan. `node scripts/kit-await.mjs ...` exit 0; suite del tramo 4/4; `./verify` exit 0, Fingerprint `f909ed596f1e`; pendientes en `tramo-2.md`: 0. Se conserva como no verificada la ruta exacta del TOML cargado.
- kit run: revisión APPROVED tras 3 corrida(s) del builder; verify pasó; revisor=gpt-6.1-terra:low.

- APPROVED revisión final: A1 pasa (D-02); A2 pasa (D-01); A3 pasa para cinco lanzamientos `spawn_agent` y retornos observados (D-01). `kit-verificado estado --nivel aceptacion`: exit 0, Fingerprint: f909ed596f1e. La ruta exacta del TOML cargado sigue no verificada.
