# Decisión: conservar rutas públicas con envoltorios

## Contexto

El kit reorganiza módulos y entradas sin poder migrar a la vez a todos sus consumidores. Algunas rutas antiguas siguen siendo puntos de entrada usados por instrucciones, instalaciones o proyectos existentes. Duplicar la implementación en ambas ubicaciones haría posible que diverjan; quitar de inmediato la ruta anterior rompería a sus consumidores.

## Decisión

Al trasladar una entrada o módulo, la ruta anterior se conserva temporalmente como envoltorio de compatibilidad que delega en la implementación nueva. El envoltorio no mantiene una segunda lógica de producto: conserva la interfaz observable de la ruta pública, incluida la salida y los códigos de salida que espera el consumidor. Se retira solo cuando la migración de consumidores está implementada y verificada.

La compatibilidad debe comprobarse en el cambio que hace el traslado; no se da por demostrada por el mero hecho de que exista un envoltorio. Si la equivalencia de salida o códigos no se ha comprobado, se debe indicar «no verificado».

## Consecuencias

- Los consumidores existentes pueden seguir usando la ruta anterior durante la migración.
- Cada cambio de ubicación mantiene una sola implementación efectiva y debe actualizar consumidores y pruebas en el mismo cambio cuando corresponda.
- El envoltorio añade mantenimiento temporal y debe tener un criterio de retirada verificable; no autoriza a conservar rutas obsoletas indefinidamente.
- Las pruebas deben cubrir la interfaz que cruza la ruta pública, incluida la salida y el código de salida pertinentes.

## Fuentes

- [Decisión de estructura del repositorio](structure.md), sección «Evolución»: conservar rutas públicas hasta que la migración esté implementada y verificada.
- [Glosario](../glosario.md): definición de «mover con envoltorio».
- `docs/como-funciona.md`, sección «Hook tras compactar»: ejemplo documentado de ruta instalada que actúa como envoltorio de compatibilidad.
