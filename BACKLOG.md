# Backlog

Reglas: `kit/directives/backlog.md`; mapa: `docs/workflow.md`.

## Must

- [ ] B68 Cierre y evidencia de handoffs interrumpidos; tras 2 sin validar, replantear
- [ ] B66 Preservar el kit previo si falla la reinstalación
- [ ] B65 Corregir rutas especiales en instalador y lanzadores
- [ ] B67 Definir e implementar el manejo de comandos preexistentes al instalar
- [ ] B74 Gestionar el agente Pi sin sobrescribir ajenos
- [ ] B70 Compatibilizar instalación nueva y consumo sin perder privacidad

## Should
- [ ] B56 Registrar consumo/costo de sesiones y builders de Claude: datos reales, estimados y ausentes
- [ ] B57 Evaluar consumo y costo disponibles en Codex e incorporar registro equivalente si es posible
- [ ] B58 Atribuir consumo con precisión a tareas y calcular diferencias entre referencias (antes B51.3)

## Could

- [ ] B41 Evaluar con un caso real si el diagnóstico y corrección de bugs necesita una adaptación mínima
- [ ] B14 Planner: builders en paralelo; pospuesto hasta identificar una necesidad concreta
- [ ] B59 Evaluar la utilidad de un resumen diario de consumo (antes B51.4)

## Won't

- [ ] B61 Continuidad planner–builders — interrumpida sin validar; evidencia y pendientes en docs/tasks/B61.md
  - [x] B61.1 Flujo y evidencia parcial de Don Financio → ficha
  - [x] B61.2 Controles de contexto → 27 pruebas; real: B61.3
  - [x] B61.6 Prueba autorizada 3.800 B → 27 pruebas; equivalencia corregida
  - [x] B61.5 Validación por escenario y equivalencia → regla restaurada; 27 pruebas
  - [x] B61.4 Regresiones B61.3 → reintentos y límite <2.000 B comprobados
  - [ ] B61.9 Interpretación de evidencia → revisión fallida
  - [ ] B61.8 Validador → bloqueada por B61.9
  - [ ] B61.7 Validador local de handoffs e informes → bloqueada por B61.8
  - [ ] B61.3 Continuidad real → falta planner nuevo

- [ ] B64.2–B64.5 Regresión por trazas y mutaciones — sobredimensionada; ver docs/tasks/B64.md
- [ ] B9 Reintentos automáticos del builder — contradice builder-blockers
- [ ] B10 Verificación integral y observabilidad: fuera del mínimo por ahora (validación por tarea B18; memoria B19)
- [ ] B31 Resolver el aviso de Codex — cancelada por la persona
  - [x] B31.1 Roles y guard en servidor temporal compartido → comprobado con proveedor y Git simulados
  - [ ] B31.2 Conectar interfaz al servidor compartido → cancelada por la persona
- [ ] B32 Delegación del builder como subagente en Codex — cancelada por la persona
- [ ] B33 Investigar la baja productividad de Codex — cancelada por la persona

## Done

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
