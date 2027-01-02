# Changelog

Cambios relevantes de cada versión. Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/); el proyecto sigue [versionado semántico](https://semver.org/lang/es/).

## [Sin publicar]

### Añadido

- Documentación técnica en `docs/`: arquitectura, hoja de ruta por fases y registro de decisiones (ADR).
- API con NestJS en `apps/api`, que usa el núcleo como paquete.
- API del catálogo: listar, consultar, crear, editar y retirar productos, con un formato de error común.
- Flujo `darDeAltaProducto`, que crea el producto y las existencias de sus variantes a 0.
- Categorías como datos de la tienda, en árbol: crear, renombrar, mover y borrar, y el filtro incluye las subcategorías.
- Cupones como datos de la tienda: se crean, se pausan y pueden tener caducidad e importe mínimo.
- Flujo `retirarProducto`, que conserva el historial del inventario y una referencia de cada variante ([ADR-0011](docs/adr/0011-productos-retirados.md)).

### Cambiado

- El repositorio pasa a ser un monorepo con pnpm workspaces ([ADR-0007](docs/adr/0007-monorepo.md)): el núcleo se mueve a `packages/nucleo` como `@openecommerce/nucleo` y se compila a `dist/`.
- npm se sustituye por pnpm en los scripts y la documentación.
- Los cupones salen de `producto.ts` a su propio módulo, `promociones.ts`.
- `packages/nucleo` se divide en un paquete por módulo (`catalogo`, `inventario`, `carritos`, `pedidos`, `promociones`), más `flujos` y `compartido` ([ADR-0008](docs/adr/0008-monolito-modular.md)). `checkout` pasa de `pedido.ts` a `flujos`.
- Los ADR se consolidan en diez, con una plantilla más sencilla.
- El producto guarda `categoriaId` en vez de una categoría de una lista fija.
- Retirar una variante ya no borra sus existencias ni sus movimientos: un movimiento `retirada` las deja a 0.

## [0.1.0] - 2026-11-17

Núcleo del dominio en TypeScript puro ([fase 1](docs/roadmap/fase-1-nucleo.md)).

### Añadido

- Modelo de producto con precios en céntimos, validado con Zod y con los tipos derivados del esquema.
- Catálogo con búsqueda, filtro por categoría y orden por precio; versión asíncrona con caché.
- Carrito inmutable con comprobaciones de cantidad, existencia y stock.
- Subtotal, descuentos y cupones de porcentaje o importe fijo.
- Pedido con checkout desde el carrito y ciclo de vida `pendiente → pagado → enviado`.
- Repositorio genérico en memoria.
- 97 tests unitarios con Vitest y umbral de cobertura del 80 %.

[Sin publicar]: https://github.com/angelgmx/ecommerce/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/angelgmx/ecommerce/releases/tag/v0.1.0
