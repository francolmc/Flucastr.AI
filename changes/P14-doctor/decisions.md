# Decisions — P14-doctor

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | Solo se modifica el repositorio del kit; proyectos reales quedan para aceptación manual. | Opción recomendada confirmada por la persona. | 2026-12-01 | active |
| D-02 | Se usan dos tramos continuos: diagnóstico y marca; después reparación y documentación. | Opción recomendada confirmada ante instrucciones contradictorias de tamaño. | 2026-12-01 | active |
| D-03 | EDITADO, ausencia de marca y comportamiento no comprobable requieren decisión humana y salida 3; la segunda corrida sale 0 solo si no quedan hallazgos. | Opción recomendada confirmada; evita declarar sana una instalación desconocida. | 2026-12-01 | active |
| D-04 | Una marca inicial registra solo contenido cuya procedencia intacta pueda demostrarse; no convierte archivos desconocidos en confiables. | Evitar autorizar una sobrescritura posterior de ediciones previas. | 2026-12-01 | active |
| D-05 | No ejecutar verify arbitrario con --help ni modo rápido sin evidencia de que es seguro y breve; en otro caso informar no comprobable. | El verify de este kit no procesa --help y ejecutaría la suite completa. | 2026-12-01 | active |
