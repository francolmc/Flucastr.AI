---
status: done
format: 2
cobertura: 1
tramo-listo: 1
branch: feature/permisos-trabajo-local
base: main
repos: [.]
executor: builder
segment: 2
type: code
approved_hash: 2fd0d0889a343c0f
memoria: 1
---
# Permisos para trabajo local
Excepción de tamaño: conservar el tramo revisado, su evidencia y la cobertura pendiente en un único plan.

## Goal
Reducir restricciones innecesarias al trabajo local sin conceder permisos genéricos ni debilitar protecciones; distinguir las reglas del agente de las de cada herramienta.

## Request
1. Revisar los límites de herramientas y los permisos para trabajar sobre archivos con cuidado, evaluando sus efectos.
2. Revisar el kit y sus adaptadores para Codex, Claude Code y Pi sin autorizar Bash, intérpretes ni scripts de forma genérica.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1, A2: comandos del planner coherentes con escrituras autorizadas | done | segment 1 |
| 2 | A3: corregir guía de permisos según configuración real de las tres herramientas | done | segment 2 |
| 2 | — reducción de avisos efectivos y validación en sesiones reales | dropped | pospuesto por la persona para un futuro fix si aparecen casos |

## Exploration
- Repositorio único confirmado; base `main` en `AGENTS.md`. Cambio de alto riesgo por afectar límites operativos; no es pequeño. Builder: cambio no pequeño.
- Línea base: `node --test tests/permissions-contract/*.test.mjs tests/permissions-v2.test.mjs`: 74 pruebas pasan; no prueban sesiones interactivas reales.
- `core/agents/planner.md` dice `Read-only commands`, aunque permite crear o editar rutas concretas, hacer cambios pequeños y ejecutar verificaciones. Esta contradicción puede inducir fricción; no demuestra un aviso de la plataforma.
- Claude: `guardrails/permissions-hook.mjs` permite ciertos comandos declarados con scripts intactos; en caso contrario devuelve `normal`, no necesariamente una solicitud. `guardrails/hook-decidir.mjs` pide permiso por análisis dinámicos o no reconocidos. Sus pruebas están en `tests/permissions-contract/`.
- Codex: `guardrails/deny-codex.mjs` genera `allow` solo para `ls`, pues las reglas son por prefijo; el lanzador usa `workspace-write` y `on-request`. `TODO.md` deja pendiente la comprobación en sesión real. `docs/guide.md` describe una lista más amplia incompatible con el generador actual: reconciliarla requiere trabajo posterior, no suponer que se aplica.
- Pi: `adapters/pi/install-launcher.sh` inyecta el prompt y no instala permisos equivalentes; no se ha identificado la fuente de avisos en sesiones Pi.
- `doctor` reportó Pi sano y ajustes faltantes de Claude y Codex en este repositorio, sin relación causal demostrada; no se reparó. `changes/auditoria-planner/plan.md` conserva un pedido previo relacionado (ítem 16); no se modifica su cobertura.
- El generador de Codex `guardrails/deny-codex.mjs` solo produce `allow` para `ls`; `tests/permissions-contract/generation.test.mjs` lo comprueba. `docs/guide.md:84` afirma erróneamente que instala permisos amplios y que reinstalar los proporciona. Pi admite extensiones externas que pueden interceptar llamadas; el kit no instala un control de permisos equivalente.
- Superficie: tramo 1: `core/agents/planner.md` y prueba nueva `tests/planner-validation/comandos-autorizados.test.mjs`; consumidores: `adapters/pi/install-launcher.sh`, `adapters/codex/install-launcher.sh` y pruebas de tamaño y doctor. Tramo 2: `docs/guide.md` y prueba nueva `tests/permissions-contract/guide.test.mjs`; fuente contrastada en `guardrails/deny-codex.mjs`, `guardrails/permissions-hook.mjs` y `docs/reglas-deny.md`. No tocar adaptadores, reglas de permisos, sandbox, secretos ni producción.

## Evaluation
D-01. No ampliar `allow` de intérpretes o comandos por prefijo: aceptan argumentos que pueden cambiar efectos. El primer tramo corrige una contradicción comprobada; no promete eliminar avisos de plataforma. La mejora específica de permisos y pruebas reales permanece pendiente.

## Decisions already taken
- D-01
- Executor: builder, porque el cambio no es pequeño; requisitos de este tramo, contexto y comprobaciones son accesibles, sin credenciales ni despliegue.

## Scope
`core/agents/planner.md`, `tests/planner-validation/comandos-autorizados.test.mjs`, `docs/guide.md`, `tests/permissions-contract/guide.test.mjs`, `changes/permisos-trabajo-local/`.

## Verification
`./verify` — aceptación completa, exit 0; las pruebas de segmento son adicionales.

## Steps
### Segment 1 — Story: comandos coherentes con trabajo autorizado
Context: `core/agents/planner.md:19` contiene `Read-only commands.`; archivo nuevo `tests/planner-validation/comandos-autorizados.test.mjs`; límite 8192 bytes en `tests/context-size/sizes.test.mjs`.
Edge cases: no autorizar escrituras fuera del alcance, efectos destructivos, secretos, acciones Git prohibidas ni evitar un permiso de la herramienta. Salidas temporales de pruebas locales y verificación se permiten solo cuando son necesarias y sus efectos se conocen.
Contracts to keep: reglas de archivos y sus excepciones, Gate 1 y Gate 2, `doctor --init --apply` solo tras sí; sin modificar reglas deny ni controles de plataforma. Mantener frases literales comprobadas por `tests/doctor/skill-inicializar.test.mjs`.
Concrete example of the expected result: ejecutar una prueba local que crea temporales necesarios deja de contradecir `Read-only commands`; editar producto fuera de las excepciones sigue reservado al builder.
Do not touch: `guardrails/`, `adapters/`, `verify`, pruebas existentes.
Files: `core/agents/planner.md`
WHEN el planner necesita ejecutar verificaciones o actuar dentro de una excepción autorizada THEN sus comandos pueden producir los efectos locales necesarios conocidos, sin ampliar sus límites de archivos (A1)
WHEN un comando requiere permiso de plataforma o tiene efectos no autorizados THEN la instrucción no lo habilita ni elimina la necesidad de autorización (A2)
Acceptance:
- A1: regla en inglés permite efectos locales necesarios y preserva límites de edición; check with `node --test tests/planner-validation/comandos-autorizados.test.mjs`; expect exit 0.
- A2: misma prueba comprueba respeto de permisos y prohibiciones; check with `node --test tests/planner-validation/comandos-autorizados.test.mjs`; expect exit 0.
TODO:
- [ ] 1.1 Crea prueba nueva de A1 y A2 leyendo el texto del planner; Check: `node --test tests/planner-validation/comandos-autorizados.test.mjs`; falla antes del cambio.
- [ ] 1.2 Sustituye la prohibición absoluta por una regla concisa en inglés según A1 y A2, sin eliminar excepciones; Check: `node --test tests/planner-validation/comandos-autorizados.test.mjs tests/context-size/sizes.test.mjs tests/doctor/skill-inicializar.test.mjs`; exit 0.
Segment verification: `node --test tests/planner-validation/comandos-autorizados.test.mjs tests/context-size/sizes.test.mjs tests/doctor/skill-inicializar.test.mjs` — level 1; exit 0; covers A1, A2.

### Segment 2 — Story: guía de permisos fiel a las herramientas
Context: `docs/guide.md:84` promete autorizaciones Codex que `guardrails/deny-codex.mjs:52` no genera; archivo nuevo `tests/permissions-contract/guide.test.mjs`.
Edge cases: no afirmar que `ls` nunca pide permiso ni que Pi está aislado; no recomendar allow genérico, bypass ni reinstalación como solución garantizada. Distinguir decisiones del hook de Claude (`normal` no significa `allow`) y límites de sandbox.
Contracts to keep: no cambiar reglas, configuraciones ni comandos de instalación. No leer ni mostrar secretos o configuraciones privadas.
Concrete example of the expected result: al consultar la guía de Codex, se ve que el kit genera `allow` de `ls` por prefijo, no una lista de npm o Docker garantizados; otros permisos dependen de la configuración efectiva.
Do not touch: `guardrails/`, `adapters/`, `verify`, pruebas existentes.
Files: `docs/guide.md`
WHEN una persona consulta permisos del kit THEN la guía describe las reglas y límites reales de Codex, Claude Code y Pi sin prometer autorizaciones inexistentes (A3)
Acceptance:
- A3: guía sin la lista obsoleta y con indicación de las tres capas y límites; check with `node --test tests/permissions-contract/guide.test.mjs`; expect exit 0.
TODO:
- [ ] 2.1 Crea `tests/permissions-contract/guide.test.mjs` para A3, contrastando la guía con las reglas generadas y verificando que no prometa permisos amplios; Check: `node --test tests/permissions-contract/guide.test.mjs`; falla antes de editar la guía.
- [ ] 2.2 Corrige `docs/guide.md` con reglas reales de las tres herramientas, fuentes y límites, sin acceso a ajustes personales; Check: `node --test tests/permissions-contract/guide.test.mjs tests/permissions-contract/generation.test.mjs`; exit 0.
Segment verification: `node --test tests/permissions-contract/guide.test.mjs tests/permissions-contract/generation.test.mjs` — level 1; exit 0; covers A3.

## Evidence
- Cierre: `./verify` — VERIFY OK; Fingerprint: 2716c64d25e1; 19 pasos ejecutados, 21 reutilizados.
- A3: `node --test tests/permissions-contract/guide.test.mjs` — passed (1 test).
- Tramo 2: `./verify --cambios` — VERIFY OK; Fingerprint: a7bdc6f41ad1.
- Tramo 2: `./verify` — VERIFY OK; Fingerprint: a7bdc6f41ad1.
- A3 y coherencia con generación: `node --test tests/permissions-contract/guide.test.mjs tests/permissions-contract/generation.test.mjs` — passed (4 tests).
- A1/A2: `node --test tests/planner-validation/comandos-autorizados.test.mjs` — passed (2 tests).
- A1/A2, límite de tamaño y contrato de doctor: `node --test tests/planner-validation/comandos-autorizados.test.mjs tests/context-size/sizes.test.mjs tests/doctor/skill-inicializar.test.mjs` — passed (22 tests).
- `./verify --cambios` — VERIFY OK; Fingerprint: ff3ceda795b6.
- `./verify` — VERIFY OK; Fingerprint: ff3ceda795b6.

## Notes
Cierre solicitado por la persona: pruebas reales y reducción adicional pospuestas para un futuro fix; no se declaran resueltas (D-03).
APPROVED — tramo 2: A3 revisado y aceptación verificada con fingerprint a7bdc6f41ad1; sesiones reales y reducción de avisos siguen pendientes.
APPROVED — tramo 1: A1 y A2 revisados; `kit-verificado` confirma aceptación con fingerprint ff3ceda795b6. La reducción de avisos efectivos sigue pendiente.
Checkpoint del tramo 1: `core/agents/planner.md` y `tests/planner-validation/comandos-autorizados.test.mjs`; se corrigió el límite a 8192 bytes (resultado: 8191), manteniendo los literales exigidos por las pruebas de doctor y planner. No se debilitaron pruebas. Las pruebas de aceptación de A1/A2 y ambas verificaciones pasaron.
Tramo 2, 2.1: antes de crear la prueba, `node --test tests/permissions-contract/guide.test.mjs` no pudo localizar el archivo (exit 1). Tras crearla, la prueba falla por la promesa obsoleta de permisos Codex amplios; no se registra como evidencia. La primera comprobación conjunta descubrió que el test debía coincidir con el formato `allow` de la guía; corregido el contrato de prueba y validado en los checks posteriores.
Checkpoint del tramo 2: `docs/guide.md` y `tests/permissions-contract/guide.test.mjs`; guía reconciliada con reglas generadas Codex, límites Claude/Pi y fuentes; pruebas del tramo (4), `./verify --cambios` y `./verify` pasaron (fingerprint a7bdc6f41ad1). No se probaron sesiones reales ni se cambió configuración.
