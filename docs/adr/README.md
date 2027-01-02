# Decisiones de arquitectura (ADR)

Un ADR (*Architecture Decision Record*) documenta una decisión difícil de deshacer: el problema, las opciones valoradas, la elegida y lo que se pierde con ella. Formato basado en [Michael Nygard](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions).

## Registro

| ADR | Decisión | Fase | Estado | En el código |
| --- | --- | --- | --- | --- |
| [0001](0001-licencia.md) | Licencia MIT | 0 | ✅ aceptada | ✅ |
| [0002](0002-una-tienda-por-instalacion.md) | Una tienda por instalación | 1 | ✅ aceptada | ✅ |
| [0003](0003-datos-inmutables.md) | Datos inmutables | 1 | ✅ aceptada | ✅ |
| [0004](0004-nestjs.md) | NestJS para la API | 2 | ✅ aceptada | ✅ |
| [0005](0005-postgresql.md) | PostgreSQL | 3 | ✅ aceptada | ⬜ fase 3 |
| [0006](0006-zod.md) | Validación con Zod | 1 y 2 | ✅ aceptada | ✅ |
| [0007](0007-monorepo.md) | Monorepo con pnpm | 2 | ✅ aceptada | ✅ |
| [0008](0008-monolito-modular.md) | Monolito modular | 2 | ✅ aceptada | ✅ |
| [0009](0009-variantes.md) | Variantes | 2 | ✅ aceptada | ✅ |
| [0010](0010-inventario.md) | Inventario | 2 | ✅ aceptada | 🚧 faltan las reservas (fase 5) |
| [0011](0011-productos-retirados.md) | Productos retirados | 2 | ✅ aceptada | ✅ |

## Pendientes

| Decisión | Fase |
| --- | --- |
| Dónde vive el carrito entre peticiones (reservado el 0012) | 2 |
| ORM | 3 |
| Dónde se guarda el token de sesión | 4 |
| Cómo se evita vender más stock del que hay | 5 |
| Envíos ([propuesta](../propuestas/envios.md)) | 5 y 6 |
| Impuestos: precios con o sin IVA y tipo aplicable | 5 |
| Flujo de pago | 6 |
| Devoluciones | 6 |
| Procesamiento síncrono o con colas | 6 |
| Servicios de AWS | 9 |

## Proceso

1. Se copia [la plantilla](0000-plantilla.md) con el siguiente número libre. Los números no se reutilizan.
2. Se abre como `propuesta` y pasa a `aceptada` cuando se aprueba. Aceptar una decisión no significa que esté programada: eso lo dice la columna «En el código».
3. Una decisión aceptada no se reescribe: si cambia, se crea un ADR nuevo y el anterior pasa a `sustituida por ADR-NNNN`.
4. Cada ADR nuevo se añade a este registro.

> Los ADR se consolidaron el 2026-12-10: los que trataban la misma decisión se unieron y se renumeraron. A partir de esa fecha se aplica el punto 3.
