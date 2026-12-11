# Auditoría del planner: resultados entregables

Este mapa reorganiza la solicitud original, sin descartarla ni autorizar cambios adicionales. La fuente íntegra y el estado detallado siguen en `plan.md` y `tramo-1.md` a `tramo-15.md`. Los bloques son resultados para revisar, no una cantidad estimada de tramos.

| Resultado que se pueda evaluar | Solicitudes originales | Estado y evidencia | Qué falta para valorarlo |
|---|---|---|---|
| **1. Empezar un proyecto**: reconocer una carpeta, definir su propósito y preparar el kit sin borrar datos. | 1, 2, 3, 5, 7 | Cambios en tramos 1, 2, 4 y 5; verificaciones automatizadas. | Recorrido real desde una carpeta acordada hasta un proyecto preparado; sin presuponer aprobación para Git o instalación. |
| **2. Entender y acotar un pedido**: usar contexto y backlog, elegir un cambio pequeño o planificar, sin perder requisitos. | 4, 6, 7, 8, 14, 23 | Tramos 1, 3, 6 y 7; pruebas mayormente estáticas. | Probar con un pedido real; quedan pendientes aspectos de exploración y alcance. |
| **3. Ejecutar cambios complejos**: traspasar al builder, revisar lo que hizo y resolver problemas con límites. | 9, 10, 18, 19 | Tramos 4, 7, 8, 11, 12 y 13; se observaron devoluciones y retornos DONE no fiables durante este propio trabajo. | Consolidar lanzamiento, recuperación, claridad de documentos y contratos; demostrar un flujo completo sin asumir que pruebas estáticas equivalen a una sesión. |
| **4. Comprobar y cerrar**: seleccionar pruebas según riesgo, verificar evidencia y conservar decisiones. | 11, 12, 13 | Tramos 9, 10, 11 y 14; la suite del planner entra en verify. | Revisar cobertura restante de selección/globs y cierre/memoria; probar un cierre real con evidencia. |
| **5. Saber cómo va y cuánto cuesta**: mostrar avance, presupuesto y señales útiles sin confundir declaraciones con hechos. | 17, 20; observación nueva en `ritmo-presupuesto.md` | Tramo 15 aclara fuentes de progreso; el presupuesto es una observación nueva, no comportamiento implementado. | Definir y probar reporte de avance y consumo disponible, reserva para pruebas y manejo de datos desconocidos. |
| **6. Saber si el kit funciona mejor**: evaluar skills, herramientas y alternativas con evidencia y límites de privacidad/costo. | 15, 16, 21, 22 | Tramos 13 y 14 cubren partes; existe protocolo de evaluación. | Inventario/contraste de lo restante y pruebas de uso acordadas; no inferir resultados reales de tests estáticos. |

## Forma de continuar propuesta

1. Revisar un bloque a la vez, empezando por el que aporte el primer resultado que la persona quiera probar.
2. Antes de implementar más, mostrar qué ya existe, una prueba concreta y corta, qué resultado esperar y qué aspecto sigue sin estar demostrado.
3. Usar un presupuesto acordado y reservar tiempo para que la persona pruebe; registrar hallazgos menores sin abrir automáticamente nuevos tramos.
4. La persona decide si el resultado sirve o qué ajustar. No marcar pendiente como terminado ni cerrar el plan global sin evidencia y aprobación.

No se calculó costo total ni se propone una duración total: no hay mediciones suficientes. `ritmo-presupuesto.md` conserva la preocupación sobre tiempo, tokens e iteraciones.
