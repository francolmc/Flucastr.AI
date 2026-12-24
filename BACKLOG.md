# Backlog

Reglas: `kit/directives/backlog.md`; mapa: `docs/workflow.md`.

## Must

- [ ] B68 Destino de handoffs e informes interrumpidos (incluye los B61.*) y tras 2 sin validar, replantear
- [ ] B66 Preservar el kit previo si falla la reinstalación (reproducido 23-12: queda un kit parcial)
- [ ] B70 Compatibilizar instalación nueva y consumo sin perder privacidad (`~/.flucastr` queda 755; pendiente confirmar si el consumo importa)

## Should
- [ ] B65 Rutas especiales en instalador y lanzadores (reproducido 23-12: `&` o `|` en la ruta rompen la instalación; hacer con B66)
- [ ] B56 Registrar consumo/costo de sesiones y builders de Claude: datos reales, estimados y ausentes
- [ ] B57 Evaluar consumo y costo disponibles en Codex e incorporar registro equivalente si es posible
- [ ] B58 Atribuir consumo con precisión a tareas y calcular diferencias entre referencias (antes B51.3)

## Could

- [ ] B67 Comandos preexistentes al instalar (reproducido 23-12: `ln -sf` reemplaza en silencio un archivo ajeno; riesgo bajo, los nombres son del kit)
- [ ] B41 Evaluar con un caso real si el diagnóstico y corrección de bugs necesita una adaptación mínima

## Won't

- [ ] B82.2 Triage del planner y búsqueda previa del builder («el código es memoria») — sin evidencia (18 de 18 en un turno, 16 de 16 en cadena); se reabre con un caso real del fallo (handoff, repo y modelo); docs/tasks/B82.md
- [ ] B61 Continuidad planner–builders — interrumpida sin validar; superada por B72–B78; evidencia: docs/tasks/B61.md (subtareas B61.1–B61.9 allí)
- [ ] B64.2–B64.5 Regresión por trazas y mutaciones — sobredimensionada; ver docs/tasks/B64.md
- [ ] B14 Planner: builders en paralelo — sin necesidad concreta; se reactiva si aparece
- [ ] B59 Resumen diario de consumo (antes B51.4) — sin necesidad concreta
- [ ] B9 Reintentos automáticos del builder — contradice builder-blockers
- [ ] B10 Verificación integral y observabilidad: fuera del mínimo por ahora (validación por tarea B18; memoria B19)
- [ ] B31 Resolver el aviso de Codex — cancelada por la persona
  - [x] B31.1 Roles y guard en servidor temporal compartido → comprobado con proveedor y Git simulados
  - [ ] B31.2 Conectar interfaz al servidor compartido → cancelada por la persona
- [ ] B32 Delegación del builder como subagente en Codex — cancelada por la persona
- [ ] B33 Investigar la baja productividad de Codex — cancelada por la persona

## Done

- [x] B84 Reutilización en cadenas de handoffs → 4 cadenas de 4 turnos con Claude+haiku (mudo e interfaces): 16 de 16 reutilizan; verificador con sonda, `chain.mjs` y autoprueba de 84 casos (117 mutaciones, solo equivalentes sobreviven); no se reprodujo el estudio; sin medir Pi y Codex, repos grandes ni más de 4 turnos; docs/tasks/B84.md
- [x] B82 Reglas de reutilización → solo B82.1 (el builder declara en `Deviations` el conflicto diseño↔código; Claude y Codex declaran, Pi 2 de 3); triage y búsqueda previa pasan a B82.2 en Won't; docs/tasks/B82.md
- [x] B81 Medición de reutilización con un turno (T2 a T5) → Claude+haiku, Pi+luna y Codex+luna: 18 de 18 reutilizan; no se reprodujo el fallo; el hallazgo útil fue que Pi y Codex no declaraban el conflicto con el diseño (B82.1); límite: un solo turno, y la literatura ve el fallo en varios (B84); docs/tasks/B81.md
- [x] B83 Chequeo de calidad sin herramientas del stack → `flucastr-quality` (`duplicates`, `mutate`) enganchado como aviso en `flucastr-scope after`; línea `Tests:` en `AGENTS.md`; 54 y 126 mutaciones (solo equivalentes sobreviven), prueba real sobre B79; falta medir su efecto en el builder (T5, B81); límites: docs/tasks/B83.md
- [x] B74 Agente Pi sin sobrescribir ajenos → ya lo hace el instalador (aviso y se deja intacto); cubierto por `install-tmpdir`; comprobado a mano 23-12
- [x] B78 Guard técnico del builder: bloquear escrituras fuera de Areas → `builder-write-guard` para Claude y Pi, registrado solo en su builder, probado sin modelo (29 pruebas, mutaciones) y en sesión real con petición directa; Codex fuera por la confianza de hooks; no cubre el shell; límites: docs/tasks/B78.md
- [x] B69 Comparación entre arneses y modelos → 10 sesiones reales con T1 v2 (Claude+haiku 2/3, Codex+luna 3/4, Pi+luna 3/3 aceptadas); límites y conclusión: docs/tasks/B69.md
- [x] B80 El prompt del builder da la ruta absoluta de `templates/report.md` → `flow-walkthrough` la exige en los 3 arneses; 4 mutaciones lo rompen; sin sesión real; hallazgo de B69
- [x] B79 `flucastr-scope before` no sobrescribe una instantánea; `clear <ID>` la retoma → casos nuevos en `scope-check`, 4 mutaciones lo rompen; un `clear` deliberado sigue sin frenarse (B78); hallazgo de B69 (Pi)
- [x] B75 Recorrido determinista del builder por arnés → `flow-walkthrough`, 6 casos con herramientas falsas; sin sesión real; límites: docs/tasks/B77.md
- [x] B73 Sección Existing obligatoria en el informe; tope 2.500 B → 4 tests; sin sesión real; límites: docs/tasks/B77.md
- [x] B72 Frontera de lectura del builder: lee el repo, escribe solo en Areas → docs/tasks/B77.md
- [x] B77 Alcance con git (`flucastr-scope`) → 4 tests y pruebas propias; límites: docs/tasks/B77.md
- [x] B76 Plantilla y medición de informes → informe <2.000 B con wc -c; 3 tests; sin sesión real
- [x] B64 Aislar pruebas de instalación (incl. B64.1) → 6 tests pasan con destinos ficticios; solo aquí; docs/tasks/B64.md
