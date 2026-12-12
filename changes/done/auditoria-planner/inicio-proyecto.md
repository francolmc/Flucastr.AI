# Exploración: inicio de proyecto — tramo propuesto

Estado: diagnóstico estático y propuesta; no hay historias ni implementación aprobadas para el siguiente tramo.

## Hallazgos

1. `core/agents/planner.md` manda usar `doctor` primero cuando falta `.flucastr/lock.json`. `runtime/kit-doctor.mjs:766` rechaza con exit 2 una carpeta que no tiene `.git` ni `AGENTS.md`. `tests/doctor/doctor.test.mjs` conserva expresamente ese comportamiento. Por tanto, la ruta de una carpeta completamente vacía **no está resuelta claramente**: el planner espera `SIN INICIALIZAR`, pero `doctor` informa que no hay proyecto que revisar. La lectura estática y la prueba existente muestran el contrato; no se afirma haber ejecutado una sesión real de planner.
2. Tras inicializar, `doctor` crea `.flucastr/` y `changes/`, mientras `define-project` describe un proyecto nuevo como carpeta vacía, README o `.git` solamente. Hay una ambigüedad de instrucciones: los artefactos propios del kit no son código de producto, pero la definición estricta no los contempla. No se debe ignorar cualquier carpeta o código desconocido solo por llamarse `changes/`.
3. `define-project` exige preguntar repo/workspace antes de escribir. `doctor --init --apply` requiere aprobación y puede mover artefactos; `define-project` prohíbe `git init` automático. Esos límites deben mantenerse.
4. Las pruebas de `tests/doctor/inicializar.test.mjs` cubren inicialización aislada en proyectos con Git; `tests/doctor/skill-inicializar.test.mjs` comprueba instrucciones. La presencia de esas pruebas no demuestra la transición completa en una sesión real o en una carpeta sin Git.

## Opciones

- **A. Recomendada: enrutar la carpeta vacía a definición antes del doctor.** Si no hay Git, AGENTS ni código, hacer primero las preguntas de `define-project`, sin escribir antes de las respuestas. Tras generar la definición, volver a diagnóstico e instalación del kit con aprobación; no inventar un repositorio Git ni tratar una falla de entorno distinta como carpeta vacía. Ventaja: conserva el contrato actual de `doctor` y hace explícita la transición. Costo: ajustar instrucciones, pruebas y el orden del flujo; requiere precisar qué sucede en workspace y si ya hubo instalación del kit.
- **B. Ampliar doctor para carpetas vacías.** Añadir comportamiento y pruebas al comando para que identifique una carpeta sin Git ni AGENTS como no inicializada, diferenciándola de un directorio ajeno. Ventaja: preserva el orden actual. Costo y riesgo: cambia el contrato observable del CLI y podría afectar usos existentes; exige pruebas de regresión y revisión de consumidores.

En ambas opciones hay que explicitar que los archivos generados por el kit no constituyen código de producto, sin tratar artefactos de origen desconocido como seguros. Mantener intacta la aprobación previa a instalación/movimientos y la elección explícita repo/workspace. `docs/proyecto.md` debe conservar propósito y decisiones sin inventar requisitos; backlog sigue pendiente para su bloque.

## Estado y evidencia

Este documento no prueba que A sea implementable en todos los estados: antes de redactar la historia hay que inspeccionar el instalador y las pruebas de workspace y definir la reentrada después de `define-project`. No se ejecutaron pruebas ni se tocaron archivos de producto durante esta exploración. La decisión de línea base roja ajena ya fue confirmada: pausar y acordar corrección; no queda abierta.
