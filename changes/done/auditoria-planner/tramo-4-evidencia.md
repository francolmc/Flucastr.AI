# Tramo 4 — evidencia parcial

El builder implementó A6 y se devolvió porque `find ... -not -path './.git'` excluía la raíz pese a que el texto afirmaba detectarla. Corrigió detección separada y rechazo, pero la revisión detectó que `test -d .git` no reconoce el archivo típico de worktree. A6 sigue pendiente; no debilitar tests.

El test A6 falló antes del primer cambio por las reglas ausentes y pasó después (2/2); regresiones focalizadas 39/39 y `./verify --cambios` pasaron, huella `16d61d5499b6`. `TMPDIR=/tmp ./verify` falló en el paso 13, caso D4; el resultado y la hipótesis comprobable constan en `fallo-d4.md`. El fallo exacto sigue sin causa demostrada. No se repitió `verify` con la misma huella.

Estado al pausar: skills `define-project` y `prepare-project` modificadas; `tests/planner-validation/workspace-definition.test.mjs` nuevo. Son cambios del tramo, no trabajo ajeno. Antes de relanzar, revisar diff y mantener la aprobación, archivos de hijos y contrato de doctor.
