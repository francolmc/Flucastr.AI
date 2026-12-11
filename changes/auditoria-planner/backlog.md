# Exploración: backlog y conocimiento

## Estado actual

`core/references/planner/planning.md` consulta un backlog existente como dato, no como instrucciones. No define localización, estados, creación, reconciliación al completar o conflictos. `docs/memoria.md` conserva decisiones/aprendizajes y `changes/` conserva planes y evidencias: ninguno es automáticamente una cola de producto. `TODO.md` existe en este repo y declara restricciones propias de lectura; su presencia no implica que otros proyectos lo tengan. No hay garantía de que exista una única fuente canónica.

`core/agents/planner.md` define la ceremonia de cierre y D-12 la conecta con la fuente de propósito acordada. No hay comportamiento demostrado de actualización sincronizada de backlog, documentación y cambios, ni una sesión real evaluada.

## Alternativas

A. **Recomendada: opcional y reutilizar lo existente.** Identificar la fuente de pendientes que ya usa la persona; no imponer nombre ni crear otro archivo. Si existe, contrastar un ítem relevante durante exploración y al cierre proponer el cambio de estado con trazabilidad hacia evidencia y documentación vigente, preservando contenido y decisiones de la persona. Ante fuente ambigua, conflicto o información no confirmada, no adivinar ni borrar. Antes de crear o migrar un backlog, pedir autorización expresa. No convertir `docs/memoria.md` en backlog.

B. Backlog obligatorio por proyecto y formato fijo: uniforme, pero más archivos, duplicación y posible migración de datos.

C. Solo consultar fuentes existentes sin ningún ciclo de actualización: menos cambios, pero deja pendientes obsoletos tras completar trabajo.

## Límites

El contrato exacto de estados, propietario y autorización para modificar backlog existente aún requiere decisión. No se modificaron datos ni se ejecutaron pruebas; el plan anterior mantiene los ítems 4, 7, 13 y 14 pendientes. La evaluación real y su presupuesto permanecen pendientes.
