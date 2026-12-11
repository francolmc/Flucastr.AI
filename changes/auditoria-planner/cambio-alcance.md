# Exploración: cambios de alcance durante ejecución

## Estado actual

`core/references/planner/atascos.md` regla 4 permite incorporar autónomamente archivos necesarios para un A# ya aprobado si no entra en la lista de daño; exige D-NN, estado approved y nuevo sello. La misma regla exige consultar cambios de A# o comportamiento visible y seguridad, datos, contratos, pruebas debilitadas, verify rojo o acciones reservadas a la persona. Regla 2 dice pedir archivos faltantes a mitad del trabajo sin distinguir fases: hay una tensión textual con la regla 4. La cobertura existente conserva Request y filas pendientes; solo la persona puede descartar. El sello de preflight protege el plan aprobado, no reemplaza la validación del cambio ni prueba que la solicitud original se haya conservado.

En esta auditoría ya apareció D-11: archivos de tramos aprobados tuvieron que enumerarse por el comparador de Scope, sin cambiar aceptación. D-10 amplió el trabajo con autorización para investigar un verify rojo y un plan ampliado aprobado. Son ejemplos locales, no pruebas de comportamiento general.

## Recomendación

Explicitar dos rutas coherentes con los controles actuales: (1) archivos adicionales necesarios para el mismo A#, sin riesgos de la lista, se resuelven y registran conforme a regla 4; (2) petición nueva, cambio de aceptación o comportamiento, o daño, vuelve a exploración/validación y Gate 1 antes de implementar. Preservar petición previa, agregar lo nuevo y cobertura pendiente, registrar impacto, decisiones y evidencia sin reescribir la historia; replanificar el segmento y sellar tras aprobación cuando corresponda. No permitir un cambio de resultado por llamarlo «ajuste de archivos». Aclarar la regla 2 para distinguir antes y después de Gate 1; no relajar seguridad, pruebas ni verify.

La persona solicitó completar todos los temas sin preguntas evitables; esto no autoriza cambiar por cuenta propia los límites o aceptar riesgos que requieren autorización. No se ha ejecutado prueba de este bloque ni sesión real de planner.
