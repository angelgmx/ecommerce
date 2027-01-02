# Documentación

Documentación técnica de **openecommerce**: cómo está construido, hacia dónde va y por qué se tomó cada decisión.

| Documento | Contenido |
| --- | --- |
| [Arquitectura](arquitectura/README.md) | Cómo es el sistema **hoy**: capas, módulos, repositorio y API |
| [Propuestas](propuestas/README.md) | Lo diseñado y **sin construir** |
| [Hoja de ruta](roadmap/README.md) | Las fases del proyecto con su alcance, tareas y criterios de aceptación |
| [Decisiones de arquitectura (ADR)](adr/README.md) | Registro de decisiones: contexto, opciones valoradas y consecuencias |

## De la idea al código

| Paso | Qué se hace | Dónde queda |
| --- | --- | --- |
| 1. Idea | Se anota qué falta y en qué fase encaja | [`funcionalidades.md`](roadmap/funcionalidades.md) |
| 2. Propuesta | Si es grande, se diseña antes de programar | [`propuestas/`](propuestas/README.md) |
| 3. Decisión | Lo difícil de deshacer se decide y se justifica | [`adr/`](adr/README.md) |
| 4. Plan | Se divide en tareas pequeñas con criterios de aceptación | La fase, en [`roadmap/`](roadmap/README.md) |
| 5. Código | Una rama y un pull request por tarea, con sus tests | GitHub |
| 6. Documentación | En ese mismo pull request, lo construido pasa a arquitectura | [`arquitectura/`](arquitectura/README.md) |
| 7. Versión | Se anota qué cambia para quien usa la tienda | [`CHANGELOG.md`](../CHANGELOG.md) |

Un cambio pequeño, como corregir un fallo, va directo al paso 5.

## Convenciones

- **Idioma:** el dominio, el código y la documentación están en español. Los términos técnicos estándar (DTO, endpoint, pipe) se mantienen en inglés.
- **Importes:** siempre en céntimos enteros (`1990` son 19,90 €).
- **Commits:** [Conventional Commits](https://www.conventionalcommits.org/es/) (`feat:`, `fix:`, `test:`, `docs:`, `refactor:`, `chore:`).
- **Ramas:** `main` siempre estable. Cada cambio entra desde una rama propia mediante pull request (a partir de la fase 2).
- **Decisiones:** toda elección difícil de deshacer se documenta como ADR antes de implementarla.
