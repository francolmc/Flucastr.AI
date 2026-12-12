# Exploración: planificación y verificación multirrepo

La persona eligió un solo repositorio para esta auditoría; aquí se mejora la guía para futuros workspaces, sin operar ningún repo externo. El tramo 4 ya distinguió workspace declarado de Git raíz, pero dejó pendiente el trabajo entre repos.

`core/agents/planner.md` exige vía completa y un plan en la raíz cuando se cambian varios repos; el atajo en un hijo exige las seis condiciones. `core/skills/plan-change/references/rules.md` define `repos:` solo para carpetas tocadas y acepta bases por carpeta; `prepare-project` ubica `changes/` y `verify` en raíz y preserva las instrucciones hijas. El contrato de verificación describe huellas por repo, pero no se ha demostrado aquí que todas las combinaciones de root sin Git y repos hijos tengan soporte efectivo en cada ejecutor. `kit-preflight` itera repos y comprueba cada uno; no se atribuye una cobertura mayor a esa comprobación.

Falta orientación explícita para identificar dependientes no modificados, indicar orden e interfaces y separar verificación local de integración, o declarar la evidencia que no existe. Un repo solo verificado no debe añadirse automáticamente a `repos:` como si recibiera cambios o rama. La guía no debe prometer que un `verify` raíz realmente recorre hijos sin contrastarlo.

Opciones: A recomendada, guía de exploración y planificación que documente repos tocados, bases, dependencias y orden, checks reales por repo y recorrido transversal, y reporte de resultados/fallos por separado; raíz sin Git no implica crearla. B mantener la guía actual, menos coste pero omite esta coordinación. C automatizar descubrimiento o modificar runtime y contrato, mayor riesgo fuera de este bloque. No crear repos, ramas ni editar instrucciones hijas. Sin evidencia o entorno, registrar pendiente, nunca afirmar que pasó; mantener los criterios de aceptación y puertas actuales.

Línea base: `node --test tests/planner-validation/workspace-definition.test.mjs tests/planner-validation/exploration.test.mjs tests/kit-run/preflight.test.mjs tests/kit-scope/alcance.test.mjs`, 67/67. Pruebas existentes no acreditan sesión real ni cobertura integral multirrepo.
